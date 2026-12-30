# Maintaining the homepage workshop

The homepage uses the default layout with the compact menu. The starting wall is the first entry in `_data/workshop.yml`. A URL such as `/?wall=library#workshop` selects another wall. Query changes stay on the same history entry. Only the portfolio’s existing theme and shared navigation use browser storage.

## Add, move or retire a toy

1. Check for a **public** portfolio page, project site, release note or dated development story that supports the description. A public concept can link to its history. Label demos and prototypes plainly. Keep private work and unverified links out. Never copy a private tracker into the site or use it in the build.
2. Reuse a key in `_data/destinations.yml`. The existing navigation resolver also understands histories, exhibits, parent fragments and Porpoise paths. For a new destination, add a key there. This does not enroll it in the sidebar or Rabbit Hole.
3. Put the transparent, trimmed WebP in `images/workshop/objects/<id>.webp`. Add a record under `objects`. Keep the lowercase hyphenated ID stable. By default it doubles as the destination key. Supply `ref` to use a different key, `title` for a display-name override and `variant` for an alternate image basename. The name appears on hover, keyboard focus, the button’s accessible name, the list and the dialog.
4. Provide `view`, a short physical description in `object`, the project’s `question`, `description` and an `action` that names the destination. Optional fields include `status`, `related` and `related_label`. Follow the LemonlessTMS example. The list supplies the panel content, so one edit updates both.
5. To move the piece, change `view`, `x`, `y` and `width`. Reorder its record within the wall for logical keyboard and list order. To retire it, remove the record and any unreferenced generated asset. Keep shared destinations in use elsewhere.

## Placement and art

Coordinates are percentages of the **whole plate**. The origin is the top left. The centre of the bottom of the trimmed image sits at x, y. For a 1672 × 941 plate, a contact point at (836, 565) is x 50 and y 60. Width is a percentage of the plate width. The height follows the image. Keep feet just behind the shelf lip. Check for transparent margins before adjusting coordinates.

- `featured: true` centres the narrow-screen view on that toy. Use at most one per wall. Without one, the scene opens at its midpoint.
- `shadow` sets contact width as a percentage of the toy width. `angle` rotates the image around the foot in degrees. `z` sets layer order, normally 1. `hit` sets a CSS inset for the extra hit area, such as `"-5px -4px"`. Keep targets at least 44 px and avoid intersections.
- Add a wall under `views` with `id`, `label`, `title` and a short `scene` description. Supply `images/workshop/rooms/<id>.webp` and `<id>-960.webp`. The controller uses the array order for circular navigation. Revisit the four-column control grid and mobile wrapping when changing the wall count.

Keep high-resolution masters outside the public tree. Use a consistent 16∶9 room, horizontal shelf edges, warm side light and inked contours. The current originals are 1672 × 941. Match those dimensions for new plates or update the dimensions and responsive image descriptors in `_includes/workshop/gallery.html` and the aspect ratio in `assets/css/workshop.css` together. Generate each toy as its own transparent PNG, ideally at least 1200 px square, and preserve its alpha.

With ImageMagick available, run these examples from the repository root using a new basename. Inspect the edges against light and dark surfaces. Avoid upscaling.

```sh
magick toy.png -trim +repage -resize "540x560>" -strip -quality 90 -define webp:alpha-quality=100 images/workshop/objects/new-toy.webp
magick room.png -strip -quality 90 images/workshop/rooms/new-room.webp
magick room.png -resize 960x -strip -quality 85 images/workshop/rooms/new-room-960.webp
```

## Verify locally

Build to a separate destination, leaving the historical tracked `_site` alone. Use the browser suite’s existing `PLAYWRIGHT_MODULE` and `BROWSER_EXECUTABLE` overrides if needed.

```powershell
$env:JEKYLL_ENV = 'production'
$env:SITE_DIR = Join-Path $env:TEMP 'workshop-site'
$env:QA_ARTIFACTS = Join-Path $env:TEMP 'workshop-review'
bundle exec jekyll build --destination $env:SITE_DIR
python tests/verify-seo.py --site $env:SITE_DIR
python tests/verify-resident-inventor.py --site $env:SITE_DIR
node --test tests/rabbit-hole.test.cjs
node tests/rabbit-hole-browser.cjs
node tests/workshop-browser.cjs
python -m http.server 4079 --bind 127.0.0.1 --directory $env:SITE_DIR
```

Review the screenshots for surface contact, text clipping, contrast and layering. On phones, drag the image to pan, then swipe across the names to turn. On wider screens a horizontal swipe on the full scene also turns. Test the keyboard and every external link directly, including fragment targets. The automated suite checks local files and keeps network access off. Confirm the generated homepage has no private data and no accidental edits to shared routes.
