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

Use stylized, non-photorealistic artwork for playlist heroes. Follow the approved visual reference or medium for each playlist, and favor animation when the brief leaves the medium open.

For each approved production batch, place optimized WebP files under `images/playlist-heroes/` with filenames of the form `<internal-id>.webp`. Use the exact playlist title as the sole image text and keep descriptions and metadata in the workbook. Add only the batch's ID-to-path entries to the existing JSON object. Existing images and mappings can stay in place across batches and workbook refreshes. Use a new filename for a revised image when both versions need to remain available.

`artwork-inventory.json` is the December 8 canonical refresh roster in exhibition order. Each group contains its route and a list of exact titles with stable IDs. `canonical-refresh-delta.json` records changes from the previous exhibition. The live source for future batches remains `_data/playlists.json`.

The branch and group assets are 1600 × 400 WebP files listed in `_data/playlist_headers.json`. The built-in image generator created the illustrations from the approved scene and exact-title brief. Each composition was framed for a centered 4:1 crop with vintage music-poster texture, late-1990s and early-2000s visual references, and title lettering as the only text.

The Spotify profile in `_data/playlist_settings.yml` was verified against Spotify's public owner metadata for Electrovegan and Mornings with María. The playlist module also provides a copyable title for entries without a direct link. Visibility depends on Spotify's public listing.

For browser verification, serve the built site on localhost and run `node scripts/playlist/verify.cjs http://127.0.0.1:4000` in an environment with Playwright and Chromium available. Set `PLAYLIST_CHROME` to use a local Chrome installation. The script saves review screenshots under `playlist-review/`, which is excluded from the site build.

The browser check validates the accessible title of each module, decodes every assigned hero at 1500 × 600, and checks the text panel for every unassigned playlist. Visual review of approved batches also checks title lettering, crop, and readability.
