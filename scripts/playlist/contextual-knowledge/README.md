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
