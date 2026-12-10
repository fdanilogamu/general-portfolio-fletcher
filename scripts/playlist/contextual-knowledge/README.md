# Supplementary contextual knowledge

This internal layer records validated findings by batch and stable playlist ID. The files live under the excluded playlist scripts directory. The Word Web payload, scoring, and explanation renderer continue to use their current evidence inputs. Batch order preserves the review history when a later batch revisits a playlist.

## Representation and calibration

- `associations` separates reaffirmed terms, additionally validated terms, proposals that were not accepted, and explicit editorial negatives carried forward. Validation establishes positive relevance. Numeric strengths remain unset in this layer. Reaffirmations preserve existing affinities and provenance. A future experimental adapter can compare calibrated priors for validated claims, distinguish scope and evidence, and retain the current editorial precedence. The same claim in two layers supplies corroboration without adding weights together.
- `coverage` and relationship `scope` distinguish collection-defining characteristics, recurring patterns, and representative examples. Unlisted coverage is unspecified. Collection scope describes the curatorial through line. Coverage does not assert that every track shares the quality.
- `relationships` records manifestations, coexistence, contrast, mechanisms and comparisons. Each entry names relevant vocabulary terms, can refer to internal descriptors and example groups, and carries a scoped explanation. Descriptors stay internal. Relationships are qualitative and remain usable by different retrieval architectures.
- `trackEvidence` records track titles as supplied and groups them by the particular claim they support. Sources default to George 82's screenshot-based interpretation as validated in the review. Explicitly supplied Fletcher examples have their own source. Track groups are representative observations and carry no invented Spotify IDs or audio-analysis claims.
- `observations` distinguishes current screenshot evidence from historical records such as archived duration. The Jack jams count of 48 is an internal current observation. Its 148-minute duration is historical. Batch 001 specifically reconciles Stifled Hype's count through the workbook, from 14 to 15, with Atlas by Battles identified in the handoff as the newly observed addition.
- `basis` stores a fingerprint of title, canonical description and artist roster, and the imported track count at validation. Run `node scripts/playlist/check-contextual-knowledge.mjs` after refresh. A changed basis reports the record for recheck and leaves the historical evidence intact. For an initial reviewed record, `--seal-new` fills a missing basis. Count equality alone cannot detect track substitutions. Check membership against a track snapshot when available. Previously sealed evidence requires explicit re-review before its basis is updated.

An unaccepted proposal is different from an editorial contradiction. This batch leaves Groovy for Stifled Hype, Gentle and Eerie for Rush Jams for Bois, and Bubbly for Camilo Yearn in the review trail. The existing negative Explosive association for Stifled Hype remains in the editorial artifact.

## Methodological findings from Batch 001

- The collection reflects Fletcher's curation and can support other listeners' recognizable musical interpretations. Gale's contribution to Rush Jams for Bois is evaluation context for future enrichment. It stays outside playlist metadata and visitor explanations.
- Familiarity can arise from a recording, a melody or device, a musical era, a theme, or a relatable experience. Record the observed manifestation and how it interacts with the other qualities.
- A reasonable recommendation need not match every facet. Fletcher expected Rush Jams for Bois as a plausible result for Eerie + Gentle + Masculine + Reflective and subsequently judged Gentle and Eerie insufficiently representative. Preserve both observations in future evaluations.
- Distinguish masculinity through brooding and defiance from masculinity through earnestness and emotional expressiveness. Likewise, distinguish intensity through withheld release from overwhelming emotional response, and euphoria through musical uplift, romantic anticipation or catharsis.

The corrected XLSX is an external source copy kept out of the repository. It changes Sheet1 G14 only. For future imports from the editable master, carry that correction into the master before exporting. The existing enrichment generators reissue the catalogue fingerprint and the two Stifled Hype snapshots for this metadata change. Imported descriptions, productive associations and scoring values remain identical.

## Batch 002 comparisons and roadmap

`comparisons` is an optional batch-level array. Each entry names a validated vocabulary term and maps stable playlist IDs to their manifestations. It can refer to earlier batches. Validation checks every referenced ID and its positive term. These observations supply context for future experiments and carry no weights.

The primary round covers the 19 candidates and controls in the prioritized inventory. Ten are integrated after Batch 002. Prepare the next five dossiers with `node scripts/playlist/audit-word-web-richness.mjs --batch-003`. After the primary round is complete, Fletcher will separately authorize a second catalogue-wide vulnerability audit. That audit will incorporate the validated context and identify the secondary review set. After that review and integration, conclude systematic enrichment and return to comparative retrieval development.

The Garrett Kamps discussion moved to Wednesday, December 16, 2026. Word Web depth and recommendation quality remain the immediate priorities.

## Batch 003 additions and remaining primary review

Comparisons can now use an `aspect` for a broader musical dimension when the same approved term has not been validated for every participant. Each comparison still uses stable playlist IDs. Comparisons with a `term` require that exact validated vocabulary term for every participant. For example, Soda Mono and Soda Monito share comparisons for Bohemian and Sensual, while their energy and instrumentation contrasts are broader aspects. The comparative observations describe tendencies and allow overlap.

The Batch 003 metadata observations preserve screenshot limits. Soda Mono has a partial roster and predominantly Spanish language documented in the handoff, with a track sample reaching position 198. These observations are ready for the established metadata workflow. Its public metadata remains as imported. Electrovegan's screenshots reach position 209, contain some unavailable entries, and do not establish an updated total. Its current exhibition count remains 211. The contextual correction for Rush Jams keeps the original formulation in the review history and records intensity through rhythmic movement as the validated relationship. Angry remains supported.

Fifteen of the 19 primary candidates are now integrated. Generate the remaining four dossiers with `node scripts/playlist/audit-word-web-richness.mjs --batch-004`. Complete their review and integration before the separately authorized secondary vulnerability audit.

### Future investigation: relative association prominence

Fletcher proposed a future way to express how characteristic an already supported quality is within a playlist. This is distinct from support, confidence, retrieval affinity, manifestation, and contextual relationships. His illustrative values are **One tree hill girls / Bouncy = 0.5**, **Electrovegan / Familiar = 1.0**, and **Electrovegan / Tropical = 0.5**. All three remain supported and unscored in the batch records. These are examples for future design, with no calibrated scoring or implementation in this phase.

## Primary completion and secondary review

Batch 004 completes the 19 primary reviews with 538 cumulative additional associations. Its optional `selectionCriteria` records the curator's independent acoustic and guitar-driven routes into acousticky guitarry jams. The remaining supported qualities can describe experiences available within the selection. An aspect comparison can explicitly identify an `externalReferences` playlist outside the reviewed records. Strength potion appears that way in the emotional-purpose comparison and receives no new association. Term comparisons still require a validated term for each participant.

Marshmallow Hype's corrected workbook changes Sheet1 G20 from 18 to 23 and retains the earlier Stifled Hype correction. Carry both corrections into the editable master before the next export. Hype Sad's screenshot availability observation is time-bound.

Run `node scripts/playlist/audit-secondary-context.mjs` to reproduce the secondary screen, candidate rationale, and primary inventory. Run `node scripts/playlist/audit-word-web-richness.mjs --secondary` to prepare the first six dossiers. The shortlist uses two batches of six. The primary context is used as diagnostic evidence, while historical production visibility is retained as a baseline. Comparative retrieval development follows secondary review and integration.

## Secondary Batch 001 and retrieval roadmap

The internal sequence continues at `batch-005.json`, marked secondary round batch 001. The optional `playback` field stores reviewed intent independently of retrieval. An ordered playlist has stage context, optional vocabulary references from the validated set, and numbered tracks with artists. A shuffle-intended playlist records the instruction without imposing stages. Strength potion's five stages run through ten positions and describe movement toward emotional states. The stage cues describe phases rather than making every listed quality simultaneous. Multi-cultural Grunge records shuffle and separately retains evidence-backed, illustrative track pairs. These pairs describe hypothetical mutual-cover compatibility and do not imply actual cover recordings.

Optional `sharedTrackEvidence` on a comparison preserves supplied track examples shared by its playlist IDs. Perreo Violento and Perreo despechoso can use the same recording for different curatorial reasons. `selectionCriteria.descriptors` can name an internal defining quality alongside validated vocabulary, as with Picky's treble-forward character.

Screenshot counts and canonical totals are stored as separate observations where they differ. Picky's 1,111 recorded tracks, Multi-cultural Grunge's 62, Rush Jams for Girls' 22, and Perreo Violento's 64 remain as imported. Representative samples, obscured rows and apparently unavailable entries supply no verified replacement totals.

Generate the final six dossiers with `node scripts/playlist/audit-word-web-richness.mjs --secondary-final`. After that batch is reviewed and integrated, systematic contextual enrichment concludes and comparative retrieval development resumes.

### Future investigation: adaptive recommendation count

Fletcher proposed evaluating whether particularly successful queries can usefully return five recommendations instead of three. Check whether three strong leading matches indicate additional relevant candidates, whether positions four and five hold up individually, whether those candidates add distinct musical interpretations, and whether presenting them improves discovery. No cutoff, count policy or interface change has been established. The existing three-result behavior and complete-selection Road trip exception remain in effect.

## Initial systematic enrichment complete

Internal batch 006 closes the planned secondary round and adds one explicitly marked supplementary review. Across all 32 reviews, the layer holds 1,070 additional validated associations and 166 reaffirmations or retained positives. `associationQualifications` can mark a retained association with a different validation status, attributed evidence and group references. Early 2k Hip Hop and R&B's Rock illustrates this case. The original operational evidence is preserved and the corrected representative tracks are available for later design.

## Catalogue-wide contextual review

Catalogue-wide Batch 006 is stored in [batch-012.json](batch-012.json). Run `node scripts/playlist/report-catalogue-context-batch-006.mjs` to reproduce its reconciliation, current reassessments and next dossiers. The two personal singing playlists are [archived outside the site build](../../../playlist-review/word-web-catalogue-batch-006/excluded-singing-playlists.json) and filtered by the workbook importer. Duets remains eligible. A qualified acceptance records descriptive uncertainty and retrieval usefulness separately from production affinity or prominence.

Catalogue-wide Batch 005 is stored in [batch-011.json](batch-011.json). Reproduce its [integration report](../../../playlist-review/word-web-catalogue-batch-005/integration.md), [eligible completion register](../../../playlist-review/word-web-catalogue-batch-005/register.json), reassessments and [next dossiers](../../../playlist-review/word-web-catalogue-batch-005/next-ten.md) with `node scripts/playlist/report-catalogue-context-batch-005.mjs`. The [calibration record](catalogue-calibration-batch-005.json) preserves glossary source observations separately from any glossary definitions. The [administrative register](administrative-metadata-register.json) retains screenshot counts for a later metadata refresh.

Catalogue-wide Batch 004 is stored in [batch-010.json](batch-010.json). Its [integration report and regression summary](../../../playlist-review/word-web-catalogue-batch-004/integration.md), [eligible completion register](../../../playlist-review/word-web-catalogue-batch-004/register.json), and [next dossiers](../../../playlist-review/word-web-catalogue-batch-004/next-ten.md) are regenerated by `node scripts/playlist/report-catalogue-context-batch-004.mjs`. Use this batch’s eligible screening view and its Tropical and Buoyant reassessments for current reviews. The original expansion screen remains historical. The importer applies the exclusion in [editorial.json](../editorial.json), with the prior Picky Naby record and provenance kept in the excluded review directory. Track-count observations are retained in the [administrative register](administrative-metadata-register.json) for a future refresh.

Catalogue-wide Batch 003 is stored in [batch-009.json](batch-009.json). The [integration report](../../../playlist-review/word-web-catalogue-batch-003/integration.md) and [next dossiers](../../../playlist-review/word-web-catalogue-batch-003/next-ten.md) are regenerated by `node scripts/playlist/report-catalogue-context-batch-003.mjs`. The [Tropical reassessment](../../../playlist-review/word-web-catalogue-batch-003/tropical-reassessment.md) covers all 167 exhibition playlists and links evidence to its originating layer. The separate [calibration record](catalogue-calibration-batch-003.json) preserves Fletcher’s Twenty tens rejection and the prior evidence. This is a contextual review decision with no production override.

Internal batch 007 begins the catalogue-wide reviews and uses the approved offline 107-word specification. Retain existing descriptors even when an approved word now shares a label. A descriptor supplies contextual evidence and carries no automatic association. `confirmedProposals` records approval of an existing unscored proposal separately from a new link or an existing production reaffirmation. `reconciliation` preserves prior evidence and proposal status for resolved or rejected decisions. The approved additional words remain outside the live selector and ranker.

The [completion register](../../../playlist-review/word-web-catalogue-batch-001/register.json) separates the 32 earlier records awaiting their expanded-vocabulary review, the ten completed full reviews, and the 125 pending full reviews. Use existing catalogue order and exclude completed reviews when preparing the next ten. A small final remainder can be absorbed into the preceding batch.

The [development register](catalogue-development-register.json) records calibration contrasts, deferred nominations and relative-prominence illustrations without activating them. Ridiculous requires a separate catalogue sweep after enrichment. The [natural-use observation](../../../playlist-review/word-web-catalogue-batch-001/observation-i.json) supplies a joint-coverage test with no curator-expected ranking.

Corporate Hype's approved description was imported from the corrected workbook copy at Sheet1 D7. Carry this revision into the editable master along with earlier corrections before a subsequent export. The scoped semantic refresh adopted regenerated evidence only for Corporate Hype. The prior profile and description are preserved in the [archive](../../../playlist-review/word-web-catalogue-batch-001/corporate-hype-archived-evidence.json).

### Catalogue-wide Batch 002

Internal batch 008 covers reviews 043–052. The [latest register](../../../playlist-review/word-web-catalogue-batch-002/register.json) has 20 completed full reviews, 32 earlier records awaiting expanded review, and 115 pending full reviews. Numeric scores remain outside the contextual layer. Track examples for The Rave carry provisional, style-informed attribution. Ultra queer and Picky Hype are incomplete screenshot samples.

The [approved v2 specification](../../../playlist-review/word-web-expanded-inventory/vocabulary-107-v2.json) changes only Buoyant. The archived v1 specification and expansion screen retain their original definitions and provenance. The [reassessment inventory](../../../playlist-review/word-web-catalogue-batch-002/buoyant-reassessment.md) separates v1 proposals, v1 validations, unresolved leads, rejections and deliberate non-nominations. Later review should distinguish flotation from rebound. Preserve Angular's definition and refine attribution. The [Batch 002 calibration record](catalogue-calibration-batch-002.json) records the contrasts.

Ultra queer’s description was imported from Sheet1 D22 of the corrected workbook copy. The scoped refresh adopted only its regenerated production profiles. The [archived prior description and evidence](../../../playlist-review/word-web-catalogue-batch-002/ultra-queer-archived-evidence.json) and [regression report](../../../playlist-review/word-web-catalogue-batch-002/regression.json) preserve the baseline. Carry that description into the editable master before another export. Screenshot count discrepancies remain pending reconciliation.

Run `node scripts/playlist/build-word-web-vocabulary-discovery.mjs` to regenerate the full relationship inventory, consolidated descriptors and comparisons, and evidence-backed word proposals. The 13 proposed additions are discovery only. Keep definitions, eventual evidence gathering across the 167 playlists, implementation, and ranking calibration subject to separate review. Preserve the dynamically determined Road trip complete-selection behavior when the vocabulary eventually changes. Relative prominence and adaptive recommendation count remain future retrieval work.
