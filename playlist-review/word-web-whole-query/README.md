# Word Web whole-query experiments

Run from the repository root with the Python environment and local quantized MiniLM files documented in the playlist scripts README.

```powershell
node scripts/playlist/investigate-word-web-joint.mjs <python-executable> <model-directory>
```

The program verifies the model and tokenizer hashes against the current production semantic artifact. The results record canonical and evidence input hashes, ranker hash, runtime versions, wall-clock diagnostics, the top ten for every method, the rank of each named candidate in the partial judgments, and the existing production explanations for several alternative top threes. Timing fields vary between runs. Scores have meaning within a method and query.

The comparison uses the same 57 ordinary queries as the artist pass, all eight observed cases, and extra contrasting, coherent and near-complete selections. Complete vocabulary selection remains a browser behavior test. Each method evaluates the entire 167-playlist catalogue. No observed-case judgment is passed into inference or scoring.

The playlist embedding starts with the description. The enriched version mixes unit vectors for the description, evidence-bearing documented associations and inferred associations in proportions 65:23:12. Each evidence channel uses affinity-weighted contributions with a fixed channel budget. Absent channels contribute nothing. The production facet path still uses the full current evidence. Neutral model affinities are available there, and are not inserted as asserted characteristics in the enriched text.

Query encodings use a standalone-word centroid, a complete label list, labels with as much definition text as fits uniformly in 256 tokens, and a single generic sentence framing the selected qualities as coexisting in music. Reversing the sentence labels measures order sensitivity. The pair control adds the average cross-family residual between a jointly encoded pair and its two singly encoded terms. The centered control subtracts the enriched catalogue mean before cosine ranking. The hybrid runs mix query-local standardized facet and embedding scores at fixed weights. Explicit selected editorial suppressions and contradictions prevent a positive hybrid adjustment for that candidate. Hybrid policy, weights and evidence budgets are experimental.

The sentence frame and pair form deliberately leave room for any interpretation consistent with the selection. They can reveal effects of contextual encoding but cannot establish the visitor's intended relationship among the words. Existing explanations use selected facets with their actual evidence and do not quote latent similarity.
