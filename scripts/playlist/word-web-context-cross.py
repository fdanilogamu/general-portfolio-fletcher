"""Run the offline paired-input ONNX ranker over every query and candidate."""
import argparse
import hashlib
import json
from pathlib import Path
import re
from statistics import median
import sys
from time import perf_counter

import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer


def clean(text):
    return re.sub(r"\s+", " ", text).strip()


def document(row, variant):
    canonical = clean(row["vibe"])
    if variant == "canonical":
        return canonical
    notes = []
    for name, title in (("documented", "Documented"), ("inferred", "Inferred context")):
        if name == "inferred" and variant == "editorial":
            continue
        items = row[name]
        if variant == "short":
            items = items[:2]
        if variant == "reverseEvidence":
            items = items[::-1]
        notes.extend(f"{title}: {item['terms']}." + (f" {clean(item['text'])}" if name == "inferred" else "")
                     for item in items)
    return " ".join([canonical, *notes])


def query_text(labels, definitions, tokenizer, form):
    if form in ("labels", "reverseLabels"):
        return ", ".join(labels)
    if form == "sentence":
        return "Music combining these qualities: " + ", ".join(labels) + "."
    # The label list remains intact even when there is no room for definitions.
    for width in range(max(len(definitions[label].split()) for label in labels), -1, -1):
        text = ", ".join(f"{label}: {' '.join(definitions[label].split()[:width])}" if width else label
                         for label in labels)
        if len(tokenizer.encode(text, add_special_tokens=False).ids) <= 240:
            return text
    raise ValueError("The label list exceeds the query token budget")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model_dir", type=Path)
    parser.add_argument("request", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--threads", type=int, default=4)
    parser.add_argument("--model", default="model_int8.onnx")
    parser.add_argument("--benchmark", action="store_true")
    args = parser.parse_args()
    request = json.loads(args.request.read_text(encoding="utf-8"))
    if args.benchmark:
        sample = [item for item in request["queries"] if item.get("case") in {"A", "G"}]
        for length in (1, 7, 12):
            sample.append(next(item for item in request["queries"] if item.get("heldOut") and len(item["query"]) == length))
        request["queries"] = sample
    model = args.model_dir / args.model
    tokens = args.model_dir / "tokenizer.json"
    start = perf_counter()
    tokenizer = Tokenizer.from_file(str(tokens))
    tokenizer.no_padding()
    tokenizer.no_truncation()
    options = ort.SessionOptions()
    options.intra_op_num_threads = args.threads
    session = ort.InferenceSession(str(model), sess_options=options, providers=["CPUExecutionProvider"])
    startup = perf_counter() - start
    columns = {item.name for item in session.get_inputs()}
    docs = {variant: [document(row, variant) for row in request["records"]]
            for variant in ("canonical", "editorial", "enriched", "short", "reverseEvidence")}
    doc_lengths = {name: [len(x.ids) for x in tokenizer.encode_batch(texts, add_special_tokens=False)]
                   for name, texts in docs.items()}
    forms = [
        ("labelsCanonical", "labels", "canonical"), ("labelsEditorial", "labels", "editorial"),
        ("labelsEnriched", "labels", "enriched"), ("definitionsEnriched", "definitions", "enriched"),
        ("sentenceEnriched", "sentence", "enriched"), ("reverseLabels", "reverseLabels", "enriched"),
    ]
    results = []
    latencies = {}
    max_batch_tensor_bytes = 0
    started = perf_counter()
    for item in request["queries"]:
        labels = item["query"]
        variants = list(forms)
        if item.get("case") or item.get("heldOut"):
            variants.extend([("shortEvidence", "labels", "short"), ("reverseEvidence", "labels", "reverseEvidence")])
        if args.benchmark:
            variants = [form for form in variants if form[0] == "labelsEnriched"]
        by_form = {}
        for variant, form, evidence in variants:
            tokenizer.no_padding()
            tokenizer.no_truncation()
            query = query_text(labels[::-1] if form == "reverseLabels" else labels, request["definitions"], tokenizer, form)
            query_length = len(tokenizer.encode(query, add_special_tokens=False).ids)
            assert query_length <= 240
            max_length = 256 if query_length < 128 else 384
            tokenizer.enable_truncation(max_length=max_length, strategy="only_second")
            tokenizer.enable_padding(pad_id=tokenizer.token_to_id("[PAD]"))
            start = perf_counter()
            pairs = sorted(enumerate(docs[evidence]), key=lambda pair: doc_lengths[evidence][pair[0]])
            scores = [None] * len(pairs)
            for offset in range(0, len(pairs), 24):
                batch = pairs[offset:offset + 24]
                encoded = tokenizer.encode_batch([(query, text) for _, text in batch])
                arrays = {name: np.asarray([getattr(x, attr) for x in encoded], dtype=np.int64)
                          for name, attr in (("input_ids", "ids"), ("attention_mask", "attention_mask"),
                                             ("token_type_ids", "type_ids")) if name in columns}
                max_batch_tensor_bytes = max(max_batch_tensor_bytes, sum(x.nbytes for x in arrays.values()))
                logits = session.run(None, arrays)[0].reshape(-1)
                assert np.all(np.isfinite(logits)) and len(logits) == len(batch)
                for (index, _), score in zip(batch, logits):
                    scores[index] = round(float(score), 6)
            elapsed = (perf_counter() - start) * 1000
            latencies.setdefault(variant, []).append(elapsed)
            by_form[variant] = {"scores": scores, "ms": elapsed, "queryTokens": query_length,
                                "truncatedCandidates": sum(query_length + n + 3 > max_length for n in doc_lengths[evidence])}
        results.append(by_form)
        if len(results) % 10 == 0:
            print(f"Cross-encoder {len(results)}/{len(request['queries'])}", file=sys.stderr, flush=True)
    memory = None
    if sys.platform == "win32":
        import ctypes
        import ctypes.wintypes as win

        class Counters(ctypes.Structure):
            _fields_ = [("cb", win.DWORD), ("faults", win.DWORD)] + [
                (name, ctypes.c_size_t) for name in
                ("peak", "working", "peak_paged", "paged", "peak_nonpaged", "nonpaged", "pagefile", "peak_pagefile")
            ]

        counters = Counters()
        counters.cb = ctypes.sizeof(counters)
        ctypes.windll.kernel32.GetCurrentProcess.restype = win.HANDLE
        if ctypes.windll.psapi.GetProcessMemoryInfo(
            win.HANDLE(ctypes.windll.kernel32.GetCurrentProcess()), ctypes.byref(counters), counters.cb
        ):
            memory = int(counters.peak)
    payload = {
        "records": [row["id"] for row in request["records"]],
        "queries": [item["query"] for item in request["queries"]],
        "requestSha256": hashlib.sha256(args.request.read_bytes()).hexdigest(),
        "modelSha256": hashlib.sha256(model.read_bytes()).hexdigest(),
        "tokenizerSha256": hashlib.sha256(tokens.read_bytes()).hexdigest(),
        "modelBytes": model.stat().st_size,
        "tokenizerBytes": tokens.stat().st_size,
        "onnxruntime": ort.__version__,
        "threads": args.threads,
        "coldSessionMs": startup * 1000,
        "totalSeconds": perf_counter() - started,
        "peakWorkingSetBytes": memory,
        "maxBatchInputBytes": max_batch_tensor_bytes,
        "documentTokens": {name: {"median": median(values), "max": max(values)} for name, values in doc_lengths.items()},
        "timing": {name: {"firstMs": values[0], "medianMs": median(values), "maxMs": max(values)}
                   for name, values in latencies.items()},
        "results": results,
    }
    args.output.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


if __name__ == "__main__":
    main()
