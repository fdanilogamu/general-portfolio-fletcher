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

Artwork assignments live in `_data/playlist_artwork.json` independently of imports. When Phase 2 artwork is approved, add a mapping from the playlist's internal ID to a root-relative 1500 × 600 image path. The existing playlist module will render it in the title panel. Existing Spotify screenshot paths remain in the legacy inventory.

The branch and group assets are 1600 × 400 WebP files listed in `_data/playlist_headers.json`. The built-in image generator created the illustrations from the approved scene and exact-title brief. Each composition was framed for a centered 4:1 crop with vintage music-poster texture, late-1990s and early-2000s visual references, and title lettering as the only text.

The Spotify profile in `_data/playlist_settings.yml` was verified against Spotify's public owner metadata for Electrovegan and Mornings with María. The playlist module also provides a copyable title for entries without a direct link. Visibility depends on Spotify's public listing.

For browser verification, serve the built site on localhost and run `node scripts/playlist/verify.cjs http://127.0.0.1:4000` in an environment with Playwright and Chromium available. Set `PLAYLIST_CHROME` to use a local Chrome installation. The script saves review screenshots under `playlist-review/`, which is excluded from the site build.
