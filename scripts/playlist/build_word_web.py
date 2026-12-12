"""Build the Word Web's static semantic data from local MiniLM ONNX files."""

import argparse
import hashlib
import json
from pathlib import Path
import re

import numpy as np
import onnxruntime
from tokenizers import Tokenizer

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / "_data"


def read(name):
    return json.loads((DATA / name).read_text(encoding="utf-8-sig"))


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def encode(texts, tokenizer, session):
    batches = []
    for start in range(0, len(texts), 32):
        encodings = tokenizer.encode_batch(texts[start : start + 32])
        inputs = {
            name: np.asarray([getattr(item, attribute) for item in encodings], dtype=np.int64)
            for name, attribute in (
                ("input_ids", "ids"), ("attention_mask", "attention_mask"), ("token_type_ids", "type_ids")
            )
            if name in {input.name for input in session.get_inputs()}
        }
        mask = inputs["attention_mask"][..., None]
        hidden = session.run(None, inputs)[0]
        pooled = (hidden * mask).sum(axis=1) / mask.sum(axis=1)
        batches.append(pooled / np.linalg.norm(pooled, axis=1, keepdims=True))
    return np.concatenate(batches)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model_directory", type=Path)
    parser.add_argument("--terms", default="word_web_terms.json")
    parser.add_argument("--output", default="word_web_semantic.json")
    parser.add_argument("--preserve-prefix", type=Path)
    args = parser.parse_args()
    directory = args.model_directory
    tokenizer_file = directory / "tokenizer.json"
    model_file = directory / "model_quantized.onnx"
    tokenizer = Tokenizer.from_file(str(tokenizer_file))
    tokenizer.enable_truncation(max_length=256)
    tokenizer.enable_padding(pad_id=tokenizer.token_to_id("[PAD]"))
    options = onnxruntime.SessionOptions()
    options.intra_op_num_threads = 1
    session = onnxruntime.InferenceSession(str(model_file), sess_options=options, providers=["CPUExecutionProvider"])
    terms = read(args.terms)
    records = read("playlists.json")
    term_vectors = encode([f"{term['label']}: {term['meaning']}" for term in terms], tokenizer, session)
    whole_vectors = encode([record["vibe"] for record in records], tokenizer, session)
    passages = [re.split(r"(?<=[.!?])\s+(?=[A-Z¿¡])", record["vibe"].strip()) for record in records]
    passage_vectors = encode([text for group in passages for text in group], tokenizer, session)
    whole_affinity = whole_vectors @ term_vectors.T
    local_affinity = passage_vectors @ term_vectors.T
    output = {
        "version": 1,
        "model": "Xenova/all-MiniLM-L6-v2 quantized ONNX",
        "modelSha256": digest(model_file),
        "tokenizerSha256": digest(tokenizer_file),
        "inputSha256": {
            file: hashlib.sha256((DATA / file).read_text(encoding="utf-8-sig").encode("utf-8")).hexdigest()
            for file in ("playlists.json", args.terms)
        },
        "labels": [term["label"] for term in terms],
        "profiles": {},
    }
    offset = 0
    for index, (record, excerpts) in enumerate(zip(records, passages)):
        local = local_affinity[offset : offset + len(excerpts)]
        best = local.argmax(axis=0)
        scores = 0.60 * whole_affinity[index] + 0.40 * local.max(axis=0)
        output["profiles"][record["id"]] = {
            "affinity": np.rint(scores * 1000).astype(int).tolist(),
            "passage": best.tolist(),
            "excerpts": excerpts,
        }
        offset += len(excerpts)
    if args.preserve_prefix:
        prior = json.loads(args.preserve_prefix.read_text(encoding="utf-8-sig"))
        width = len(prior["labels"])
        assert output["labels"][:width] == prior["labels"]
        assert output["inputSha256"]["playlists.json"] == prior["inputSha256"]["playlists.json"]
        assert output["modelSha256"] == prior["modelSha256"]
        assert output["tokenizerSha256"] == prior["tokenizerSha256"]
        for identity, profile in output["profiles"].items():
            previous = prior["profiles"][identity]
            assert profile["excerpts"] == previous["excerpts"]
            for field in ("affinity", "passage"):
                profile[field][:width] = previous[field]
    path = DATA / args.output
    path.write_text(json.dumps(output, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Wrote {len(records)} profiles × {len(terms)} terms")


if __name__ == "__main__":
    main()
