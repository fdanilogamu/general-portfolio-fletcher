# Candidate-specific retrieval experiments

These scripts and outputs are offline review material. The site continues to use the existing production ranker, evidence adapter and explanation renderer.

## Reproduce

Use the Python packages from the prior MiniLM investigation, plus a directory containing the tokenizer and ONNX files from [Xenova/ms-marco-MiniLM-L-6-v2, revision a091443](https://huggingface.co/Xenova/ms-marco-MiniLM-L-6-v2/tree/a091443). Use the original file names. The experimental outputs record model and tokenizer hashes. The production baseline is compared to the previous experiment's top three for the 69 shared queries.

```powershell
node scripts/playlist/investigate-word-web-context.mjs prepare <request.json>
python -B scripts/playlist/word-web-context-cross.py <model-dir> <request.json> <cross-scores.json>
node scripts/playlist/investigate-word-web-context.mjs report <request.json> <cross-scores.json>
```

For a small diagnostic benchmark, run the Python command with `--benchmark` and optionally `--threads 1` or `--model model.onnx`. It uses the same all-candidate batches on cases A and G and three held-out cardinalities. Use separate output filenames. Run `node scripts/playlist/compare-word-web-cross-benchmarks.mjs <int8-4-threads.json> <int8-1-thread.json> <fp32-4-threads.json>` to produce the quantization comparison. Model files, prepared requests, and raw logits stay outside the public site.

## Configurations

**Evidence compatibility.** The production facet affinities and family weights are reused. For each cross-family selected pair with two qualifying evidence records, compute the smaller affinity times both family weights and an evidence factor. Shared canonical passage uses 1.0, separate canonical support or identical attributed inference uses 0.45, and other documented/inferred combinations use 0.25. Pairs without evidence contribute zero to corroboration. Divide by all cross-family pair weights to avoid a size-dependent reward. Compatible evidence from different passages can contribute without having to appear in one sentence. Co-evidence factors are proxies, so a shared passage alone supplies no claim that the qualities reinforce each other.

The `evidence08` and `evidence16` runs add the corroboration at those maximum weights. `evidenceContrast` uses 0.16 and also discounts the distance of the strongest facet above 0.55, tapered to zero as a second family reaches the production evidence floor. Isolation is a ranking uncertainty adjustment. A missing relation never becomes stored negative evidence. A documented negative or suppression remains in the baseline and blocks any positive experimental delta for that candidate.

**Paired cross-encoder.** Each input is one complete selection and one playlist. Candidate views use canonical copy alone, copy with documented labels, or copy with documented labels plus separately marked contextual and artist inferences. Canonical copy comes first. Evidence is grouped by text, ordered by strength, and capped at six entries per channel. Additional ablations reverse evidence order or cap each channel at two groups. Queries use labels, uniformly budgeted definitions, or a neutral sentence. A reversed-label pass tests order sensitivity. The first sequence is preserved at 256 paired tokens, or 384 for large selections, and the candidate view is truncated when needed.

**Hybrids.** Model logits are ranked within each query, mapped to percentiles in the range −1 to 1, and averaged over forward and reversed label order. This makes the two-order average invariant to swapping the two tested orientations. Other permutations can still give a different answer. Add a bounded cross adjustment of 0.04 or 0.08 to the production score. `combined` uses 0.04 cross influence plus an 0.08 compatibility adjustment with half the isolation discount. The pure diagnostic model rankings expose behavior without editorial gating. Hybrid positive adjustments are gated by explicit editorial suppression and contradiction. Published result scores are analyst output and never presented to visitors.

The 14 held-out queries are declared separately in the driver. They are exploratory controls with no curator labels. The Road trip complete-selection branch is excluded. Explanation samples always reuse the production renderer and evidence. A logit or co-evidence score supplies no musical claim on its own.
