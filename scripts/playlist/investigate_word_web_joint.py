"""Offline whole-query scoring. JSON arrives from the production-baseline driver."""

from collections import defaultdict
from itertools import combinations
import json
from pathlib import Path
import sys
from time import perf_counter

import numpy as np
import onnxruntime as ort
import tokenizers
from tokenizers import Tokenizer

from build_word_web import digest, encode


def unit(vector):
    return vector / max(np.linalg.norm(vector), 1e-12)


def natural(labels):
    return "Music whose combined sound, mood, or listening experience blends " + ", ".join(labels) + "."


def definition_prompt(labels, meanings, tokenizer):
    # Keep every label in one input. Reduce definition detail uniformly for long selections.
    longest = max(len(meanings[label].split()) for label in labels)
    for width in range(longest, -1, -1):
        pieces = [f"{label} ({' '.join(meanings[label].split()[:width])})" if width else label for label in labels]
        prompt = "; ".join(pieces)
        if len(tokenizer.encode(prompt).ids) <= 256:
            return prompt, width
    raise ValueError("Labels do not fit")


def pair_prompt(left, right):
    return f"Music that blends {left.lower()} and {right.lower()} within one listening experience."


def encode_documents(documents, tokenizer, session):
    canonical = encode([doc["vibe"] for doc in documents], tokenizer, session)
    requests = defaultdict(list)
    for index, doc in enumerate(documents):
        for kind in ("documented", "inferred"):
            for item in doc[kind]:
                requests[index, kind].append((f'{item["term"]}: {item["text"]}', item["strength"]))
    texts = list(dict.fromkeys(text for rows in requests.values() for text, _ in rows))
    vectors = dict(zip(texts, encode(texts, tokenizer, session)))
    enriched = []
    for index, base in enumerate(canonical):
        sum_vector = 0.65 * base
        for kind, weight in (("documented", 0.23), ("inferred", 0.12)):
            rows = requests[index, kind]
            if rows:
                sum_vector += weight * unit(sum(strength * vectors[text] for text, strength in rows))
        enriched.append(unit(sum_vector))
    return canonical, np.asarray(enriched)


def main():
    request = json.loads(sys.stdin.buffer.read().decode("utf-8"))
    directory = Path(sys.argv[1])
    model = directory / "model_quantized.onnx"
    vocabulary = directory / "tokenizer.json"
    assert digest(model) == request["hashes"]["model"]
    assert digest(vocabulary) == request["hashes"]["tokenizer"]
    start = perf_counter()
    tokenizer = Tokenizer.from_file(str(vocabulary))
    tokenizer.no_padding()
    tokenizer.no_truncation()
    options = ort.SessionOptions()
    options.intra_op_num_threads = 1
    session = ort.InferenceSession(str(model), sess_options=options, providers=["CPUExecutionProvider"])
    startup = perf_counter() - start
    meanings = {term["label"]: term["meaning"] for term in request["terms"]}
    families = {term["label"]: term.get("family", term["label"]) for term in request["terms"]}
    labels_by_query = [[label for label in meanings if label in query] for query in request["queries"]]
    definitions = [definition_prompt(labels, meanings, tokenizer) for labels in labels_by_query]
    lengths = [{name: len(tokenizer.encode(text).ids) for name, text in
                (("list", ", ".join(labels)), ("sentence", natural(labels)), ("definitions", definitions[i][0]))}
               for i, labels in enumerate(labels_by_query)]
    assert all(max(row.values()) <= 256 for row in lengths)
    tokenizer.enable_truncation(max_length=256)
    tokenizer.enable_padding(pad_id=tokenizer.token_to_id("[PAD]"))
    start = perf_counter()
    canonical, enriched = encode_documents(request["documents"], tokenizer, session)
    catalogue_mean = enriched.mean(axis=0)
    centered_documents = np.asarray([unit(row - catalogue_mean) for row in enriched])
    document_time = perf_counter() - start
    solo_texts = [f"Music with a {label.lower()} quality." for label in meanings]
    solo = dict(zip(meanings, encode(solo_texts, tokenizer, session)))
    pairs = [(a, b) for a, b in combinations(meanings, 2) if families[a] != families[b]]
    start = perf_counter()
    pairs_encoded = encode([pair_prompt(a, b) for a, b in pairs], tokenizer, session)
    residuals = {pair: embedding - (solo[pair[0]] + solo[pair[1]]) / 2
                 for pair, embedding in zip(pairs, pairs_encoded)}
    pair_time = perf_counter() - start
    results = []
    for index, labels in enumerate(labels_by_query):
        start = perf_counter()
        definitions_text, width = definitions[index]
        prompts = [", ".join(labels), definitions_text, natural(labels), natural(labels[::-1])]
        plain, defined, sentence, reverse = encode(prompts, tokenizer, session)
        inference_ms = (perf_counter() - start) * 1000
        groups = defaultdict(list)
        for label in labels:
            groups[families[label]].append(label)
        centroid = unit(sum(np.mean([solo[label] for label in group], axis=0) for group in groups.values()))
        interactions = [residuals[a, b] / (len(groups[families[a]]) * len(groups[families[b]]))
                        for a, b in combinations(labels, 2) if (a, b) in residuals]
        family_pairs = len(groups) * (len(groups) - 1) / 2
        pair = unit(centroid + sum(interactions) / family_pairs) if family_pairs else centroid
        scores = {}
        for name, query in (("centroid", centroid), ("list", plain), ("definitions", defined),
                            ("sentence", sentence), ("reversedSentence", reverse), ("pair", pair)):
            scores[name + "Canonical"] = (canonical @ query).tolist()
            scores[name + "Enriched"] = (enriched @ query).tolist()
        scores["centeredSentenceEnriched"] = (centered_documents @ unit(sentence - catalogue_mean)).tolist()
        results.append({
            "scores": scores, "jointBatchMs": inference_ms, "tokens": lengths[index], "definitionWordLimit": width,
            "sentenceCentroidCosine": float(sentence @ centroid),
            "sentenceReverseCosine": float(sentence @ reverse),
            "pairCentroidCosine": float(pair @ centroid),
        })
    print(json.dumps({
        "rankerSha256": digest(Path(__file__).resolve().parents[2] / "assets/js/word-web-ranking.mjs"),
        "environment": {
            "python": sys.version.split()[0], "onnxruntime": ort.__version__, "numpy": np.__version__,
            "tokenizers": tokenizers.__version__, "execution": "CPUExecutionProvider with 1 intra-op thread",
            "modelSha256": digest(model), "tokenizerSha256": digest(vocabulary),
        },
        "metrics": {
            "startupMs": startup * 1000, "offlineDocumentSeconds": document_time,
            "offlinePairSeconds": pair_time, "pairCount": len(pairs), "vectorDimensions": canonical.shape[1],
            "modelBytes": model.stat().st_size, "tokenizerBytes": vocabulary.stat().st_size,
        },
        "queries": results,
    }))


if __name__ == "__main__":
    main()
