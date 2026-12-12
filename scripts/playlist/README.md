# Playlist exhibition

The original workbook remains the editable source. Keep it outside the site checkout because it contains personal-use rows. Export the database as an XLSX workbook, then run the import from the repository root.

```sh
python -m pip install openpyxl
python scripts/playlist/import_playlists.py "/path/to/Fletcher G Playlist Database.xlsx" --report scripts/playlist/reconciliation.txt
bundle exec jekyll build --baseurl=
```

Use `--sheet` if the workbook tab has been renamed. The importer regenerates `_data/playlists.json` in workbook row order, maps MID to Medium, and recognizes groups from `_data/playlist_headers.json`. It reads hyperlink targets as well as plain URLs. Review the reconciliation report and the data diff before merging. Keep import tools and reports under this directory, which Jekyll excludes from its output.

The archived site entries in `legacy.json` preserve the old Spotify IDs, names, placements, and screenshot paths. The importer matches by Spotify ID first. When the workbook has no usable link, it recovers a legacy link from an unambiguous, case-insensitive name match. The workbook controls group placement. Unmatched legacy entries retain their old placement. Duplicate Spotify IDs use the first eligible workbook placement and are reported. Unknown or incomplete placements stop regeneration for review.

Personal-use rows are withheld from the generated data. Top Songs has an approved artwork entry but is withheld pending a publication decision. Neither exclusion changes the workbook.

An optional `Internal ID` column can carry a permanent ID from the generated records. Use it when renaming a playlist that has no valid Spotify link, or when otherwise indistinguishable rows need distinct identities. Existing IDs are reused across repeat imports when a Spotify ID or a unique title identifies the record.

`editorial.json` records Fletcher's explicit reconciliation decisions outside the workbook. Its title-to-ID mapping carries the former Baladitas ID forward as Español Yearn. Its retired Spotify IDs prevent Mornings with María from returning through reconciliation. Rap en espaniol is absent from the canonical workbook and was never in the legacy recovery inventory.

Artwork assignments live in `_data/playlist_artwork.json` independently of imports. When Phase 2 artwork is approved, add a mapping from the playlist's internal ID to a root-relative 1500 × 600 image path. The existing playlist module will render it in the title panel. Existing Spotify screenshot paths remain in the legacy inventory.

Use stylized, non-photorealistic artwork for playlist heroes. Follow the approved visual reference or medium for each playlist. When the brief leaves the style open, favor American-style animation with rounded contours and expressive character designs.

For each approved production batch, place optimized WebP files under `images/playlist-heroes/` with filenames of the form `<internal-id>.webp`. Use the exact playlist title as the sole image text and keep descriptions and metadata in the workbook. Add only the batch's ID-to-path entries to the existing JSON object. Existing images and mappings can stay in place across batches and workbook refreshes. Use a new filename for a revised image when both versions need to remain available.

`artwork-inventory.json` is the December 8 canonical refresh roster in exhibition order. Each group contains its route and a list of exact titles with stable IDs. `canonical-refresh-delta.json` records changes from the previous exhibition. The live source for future batches remains `_data/playlists.json`.

The branch and group assets are 1600 × 400 WebP files listed in `_data/playlist_headers.json`. The built-in image generator created the illustrations from the approved scene and exact-title brief. Each composition was framed for a centered 4:1 crop with vintage music-poster texture, late-1990s and early-2000s visual references, and title lettering as the only text.

The Spotify profile in `_data/playlist_settings.yml` was verified against Spotify's public owner metadata for Electrovegan and Mornings with María. The playlist module also provides a copyable title for entries without a direct link. Visibility depends on Spotify's public listing.

For browser verification, serve the built site on localhost and run `node scripts/playlist/verify.cjs http://127.0.0.1:4000` in an environment with Playwright and Chromium available. Set `PLAYLIST_CHROME` to use a local Chrome installation. The script saves review screenshots under `playlist-review/`, which is excluded from the site build.

The browser check validates the accessible title of each module, decodes every assigned hero at 1500 × 600, and checks the text panel for every unassigned playlist. Visual review of approved batches also checks title lettering, crop, and readability.

## Discovery journeys

The existing `spotify.html` permalink is the central entrance. The energy browser lives at `energy.html` and uses the original landing copy and downstream routes. Word Web lives at `word-web.html`. All three live under `/0-things-i-do-for-fun/spotify/`. Set a journey's `path` in `_data/playlist_journeys.json` when its destination is ready. Entries without a path render as Coming Soon.

Word Web submits locally in the browser. Its first nonempty submission loads the Jekyll-generated `word-web-data.json`, with no external model, API, credentials, or browser package. The 87 approved terms and their definitions are in `_data/word_web_terms.json`. The repeatable scatter uses measured button dimensions, seeded positions, and collision checks. It expands vertically as needed, including on narrow screens.

### Recommendation data and maintenance

`_data/word_web_semantic.json` is generated offline from the canonical vibe descriptions and internal term definitions using [Xenova's quantized ONNX conversion of all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2). The generator uses attention-masked mean pooling and L2 normalization. For each term and playlist, it blends whole-description cosine similarity (60%) with the highest passage similarity (40%). The stored integers are similarities scaled by 1000. It also stores the corresponding canonical passage for quotation. The file records its schema version, model and tokenizer hashes, and newline-normalized input hashes.

For regeneration after a vocabulary or canonical data change, install `numpy`, `onnxruntime`, and `tokenizers` into an offline build environment. The initial versions were 2.5.5, 1.32.0, and 0.23.3, respectively. Download the model repository's `tokenizer.json` and `onnx/model_quantized.onnx` into a local directory, retaining those two basenames. Verify their SHA-256 hashes against the committed artifact and use an explicit revision or identical files. Run `python scripts/playlist/build_word_web.py <model-directory>` from the repository root. The generator runs offline. No model or Python runtime is shipped to visitors.

`_data/word_web_editorial.json` is separately editable and keyed by stable playlist ID and exact term. Each entry supplies `strength` from -1 to 1, an exact substring of the canonical vibe as `evidence`, and `review` status. `proposed` marks an implementation-pass editorial interpretation awaiting Fletcher's review. `reviewed` and `corrected` are available for explicit editorial decisions. Model affinities remain in their own generated file. Positive strengths indicate support, zero suppresses an unsupported inference, and negative strengths require documented contradiction. An omitted cell permits model evidence where allowed. It never counts as a contradiction. A documented override replaces the model affinity for that playlist and term.

`_data/word_web_settings.json` controls score calibration. The scorer clips and rescales cosine similarity between the model floor and ceiling, then caps model-only authority with `modelWeight`. Closely related terms share weight through explicit family IDs, while distinctions such as Sad versus Yearning remain independently weighted. Each playlist receives a weighted mean and a continuous shortfall penalty below `evidenceFloor`. This favors broad support without imposing hard exclusions or splitting the request into independent result lists. All eligible IDs are scored before the top three are selected. Feminine, Masculine, and Queer require documented editorial evidence. Explanations quote canonical passages, prioritize evidence-backed overrides, and identify partial matches when evidence is incomplete.

Result cards give supported-word labels only to associations backed by an exact passage from the playlist notes and meeting the evidence floor. `_data/word_web_explanations.json` can supply concise paraphrases keyed by playlist ID and exact evidence text. These are presentation data. A missing paraphrase falls back to an attributed excerpt. Model-only results can show a clearly attributed possible connection, with no support badge. Smaller queries can name specific unestablished terms, while broad queries keep the focus on documented strengths.

Run `node scripts/playlist/investigate-word-web.mjs` for offline ranking comparisons. It calls the unchanged production scorer, verifies the score decomposition, and applies experimental functions to the resulting full candidate set. It writes per-facet forensics, top-three comparisons, and incremental-query traces under `playlist-review/word-web-investigation/`. The site does not load the experimental functions or data.

### Semantic enrichment

Run `node scripts/playlist/build-word-web-enrichment.mjs` from the repository root after refreshing the semantic model and reviewing changed playlist metadata. It evaluates the full canonical catalogue against the approved vocabulary, compares proposed values with existing model and editorial evidence, and writes `_data/word_web_enrichment.json`. The rules recognize explicit phrases in descriptions, use restrained contextual cues, and require a playlist-specific connection to named artists before using the cited artist sources. An artist who happens to appear on a mixed playlist supplies no trait by default. Language, duration, link and track count are recorded for staleness checks and supply no musical traits. The generator does not listen to tracks.

Direct description evidence uses .72, contextual inference .57, and source-backed artist inference .49. The strengths are evidence bands for retrieval, not calibrated probabilities. An addition must improve the existing model affinity by at least .08 and cannot replace an existing editorial cell. Weak artist guesses are listed at .34 for review and are never applied. All generated associations are marked proposed. Unknown cells remain open, including where the description is sparse or a named artist's relevance is ambiguous.

The preview adapter combines fresh additions with the existing lookup passed to the unchanged scorer. The source title, vibe, artists, language, track count, duration, and link form each record's snapshot. Changes suppress stale enrichment until regeneration. To correct a proposed term permanently, add a documented override to `word_web_editorial.json`, including a zero when a plausible inference should be suppressed. To update a reusable inference, change its generator rule and regenerate. Inferred qualities appear as possible connections, with separate wording from direct-description labels.

Run `node scripts/playlist/compare-word-web-enrichment.mjs` for a before-and-after comparison with the same production scorer and historical suite. It excludes complete vocabulary submission from ranking analysis and writes a review artifact with membership, order, scores, evidence and playlist-level limits. The Road trip submission behavior is separately checked in Chrome.

### Artist-informed pass

The artist notes in `word-web-artist-notes.txt` record representative artists, proposed terms, and the musical reasoning that connects each group of terms to a playlist's documented selection. These are proposed musical judgments. This pass used existing musical knowledge and the canonical artist metadata. Run `node scripts/playlist/build-word-web-artist-enrichment.mjs` to resolve the notes into stable-ID records in `_data/word_web_artist_enrichment.json`. Add notes for new playlists after reviewing their roster and description. After a source change, update or remove stale reasoning before regenerating. When an existing note is still applicable after rechecking, pass its stable ID to the generator to acknowledge the refreshed source snapshot. At runtime the snapshot automatically suppresses stale associations.

Medium-confidence contextual artist observations use a floor of 0.46. A narrower set with a particularly clear roster-to-selection connection uses 0.51. These are working affinity values. An editorial entry or first-pass association takes precedence. Otherwise the adapter takes the larger of the model affinity and artist floor. Evidence can therefore remain explainable even when it supplies no numerical increase. Neither independent sources nor related artists add their weights together. Uncertain candidates stay out of ranking, and artist inference cannot qualify for a directly supported badge. To approve, suppress, or correct a proposal, add an evidence-bearing editorial cell with the appropriate review status and strength. Use zero to suppress a term. Changes to generator reasoning propagate separately from those editorial decisions.

Run `node scripts/playlist/compare-word-web-artist-enrichment.mjs` to compare all three data states through the same production scorer. The first two states are checked against the existing comparison results. The review JSON contains coverage by branch, description length, artist roster and scope, along with candidate-specific score changes and explanations. Length bins use up to 90 and over 220 characters. Scope uses documented catch-all, time capsule and similar broad selection cues. It describes the sample and never affects ranking.

After data or scoring changes, run the Jekyll build and serve it locally. Run `node scripts/playlist/verify.cjs http://127.0.0.1:4000` for the landing and energy paths and `node scripts/playlist/verify-word-web.cjs http://127.0.0.1:4000` for Word Web. The latter checks data freshness, evidence, overrides, viewport layouts, and actual browser results. It writes screenshots and a diagnostic JSON report under `playlist-review/word-web-v1/` by default, with an optional output directory as its second argument. Jekyll excludes that review directory tree.
## The Glossary

Add each concept as a document in `_glossary/`. The filename determines its shareable route and the `concept_id` joins it to `_data/glossary_memberships.json`. The relationship list supplies approved copy and family order. The site uses the playlist ID to look up the current title, artwork and exhibition anchor. Related concepts and reciprocal links come from the same relationship list.

Run `node scripts/playlist/verify-glossary-data.mjs` to verify the approved graph and rename regression. On the root-path preview, run `node scripts/playlist/verify-glossary.cjs http://127.0.0.1:8780 <screenshot-directory>` for the browser checks.

The corrected Glossary workbook export changes only Sheet1 C102. Carry that title change into the editable master on its next refresh. The importer maps both the historical and current titles to the existing ID, and the internal reconciliation artifact preserves the prior title and evidence.
## Word Web operational checkpoint

The live selector uses `_data/word_web_active_terms.json` and `_data/word_web_active_semantic.json`. Both are paired with the structured `_data/word_web_contextual.json` profile. The original 87-word files remain available and the exact pre-activation ranker is at commit `cd0bd84d877bfb7252c4e1d17183570839945f06`. The [checkpoint reports](../../playlist-review/word-web-operational-checkpoint) save per-query differences, both pending queues, the approved screening rule, and the reproducibility hashes.

The live selector also includes `_data/word_web_energy_terms.json`. Jekyll emits each playlist's current canonical branch in `energyByPlaylist`. The matching energy term has affinity 1 and the other two have affinity 0. A catalogue reclassification takes effect on the next site build without regenerating semantic or contextual inputs.

Regenerate contextual inputs with `node scripts/playlist/build-word-web-contextual.mjs`. Verify reviewed metadata fingerprints first with `node scripts/playlist/check-contextual-knowledge.mjs`. Rebuild semantic inputs with `python scripts/playlist/build_word_web.py <model-directory> --terms word_web_active_terms.json --output word_web_active_semantic.json --preserve-prefix _data/word_web_semantic.json`. The builder keeps the first 87 columns exactly and uses the same MiniLM model and canonical description passages for the added terms. Run `node scripts/playlist/verify-word-web-checkpoint.mjs` to reproduce the comparisons and dossiers.

The ranker retains the same weighted mean and continuous shortfall penalty. Curator-valid evidence sets an affinity floor by scope: collection .73, recurring .66, unspecified .63, representative examples .50. A reaffirmation with an existing qualifying affinity preserves that affinity. A matching relation across selected validated terms can add .035, or a linked descriptor can add .015. The two adjustments never stack. Positive editorial scores above the derived value are preserved, and reviewed editorial suppressions still apply. These are implementation values. Fletcher's illustrative prominence values have no scoring effect.

Explicit rejections suppress the corresponding positive facet to zero. Existing editorial contradictions retain their established values. Qualified discovery associations use .48 and are labeled separately in explanations. The compiler consumes positive term decisions, eligible structured relation links and a small descriptor-to-term map. It keeps audit prose, comparisons, track examples, historical proposals, administrative observations and negative calibration examples out of positive scoring. Unreviewed playlists continue to score using their semantic and editorial evidence.
