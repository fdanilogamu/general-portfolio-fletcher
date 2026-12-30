## What this repository is

This isn't a traditional portfolio with a few polished case studies.

It's closer to a living knowledge base.

Some pages document professional work, while some document original frameworks.
Others are experiments that may eventually become products.

---

## Themes

This repository repeatedly explores:

- operations
- documentation
- knowledge management
- organizational design
- AI collaboration
- language creation
- education
- systems thinking

---

## Why GitHub?

GitHub isn't just hosting this site.

I like writing in plain text, versioning ideas, tracking revisions, and treating knowledge as something that evolves over time.

Many of the frameworks here have changed dozens of times before reaching their current form.

---

## Current Major Projects

- Operational Entropy Index
- Entropy-Compatible Hiring
- What It's Like to Work With Me
- Inglés Rebelde
- Playlist Project
- Morgan's Encyclopedia
- Porpoise

---

## Tech Stack

```
Jekyll
HTML
CSS
GitHub Pages
```
Intentionally lightweight.

Build with `bundle exec jekyll build`. GitHub Pages builds and deploys automatically on a push to `main` through `.github/workflows/pages.yml`.

Resident Inventor histories are rendered from one structured dataset into nine ordinary Jekyll pages; see [RESIDENT-INVENTOR.md](RESIDENT-INVENTOR.md). Rabbit Hole membership is explicitly curated in `_data/rabbit_hole.json`; see [RABBIT-HOLE.md](RABBIT-HOLE.md). Run `node --test tests/rabbit-hole.test.cjs` and, after building, `python tests/verify-resident-inventor.py --site _site`. Both regression and generated-output validation are required before CI deploys.

## Porpoise

The portfolio keeps the [case study](0-porpoise/case-study.html) at `/0-about/porpoise-ai-case-study.html` and the invention history at `/resident-inventor/histories/porpoise/`. The product and its API belong to the separate Porpoise repository. The portfolio provides no product pages or redirects. The historical `Porpoise AI/` authoring folder stays excluded.

`porpoise_url` in `_config.yml` holds the standalone site's HTTPS origin without a trailing slash. Before publishing an origin change, verify the standalone routes, deep links and API configuration in the Porpoise project. Rebuild and rerun the portfolio checks.

Product links use `porpoise_path` in `_data/destinations.yml`. Jekyll combines each path with `site.porpoise_url`. The case study, related links, structured data and Show & Tell feed use the same setting.

## Sitemap and indexing checks

`sitemap.xml` uses Jekyll to list public HTML pages, published collections and PDFs. It omits modification dates because the checkout and build timestamps do not track content edits. Keep development material in the excluded directories listed in `_config.yml`. A page that should stay public but outside search results needs both a `noindex` robots tag and `sitemap: false` in its front matter.

The shared layouts include `_includes/canonical.html`. Include it once in the head of each standalone public page. Use `{{ '/' | relative_url }}` for home links and keep existing permalinks when moving source files.

Run a production build and check its generated output before deploying. The separate destination below preserves the historical tracked `_site` directory.

```sh
JEKYLL_ENV=production bundle exec jekyll build --destination _seo-preview
python3 tests/verify-seo.py --site _seo-preview
```

For a prefixed build, pass the same `--baseurl` to both commands. The Pages workflow runs the SEO check before uploading the artifact. It compares the sitemap with the generated site and checks source routes, canonical URLs, homepage links, robots directives and excluded files.

## Finding page sources

The `0-` prefix intentionally groups visitor-facing page directories at the top of the file explorer. These directories follow the current navigation subjects. Source paths do not define public URLs: pages declare explicit Jekyll permalinks, including legacy `/0-about/` and `/0-things-i-do-for-fun/` routes.

| Page directory | Contents |
| --- | --- |
| `0-about/` | TL;DR, introduction, working style, testimonials, hiring page |
| `0-experience/` | Professional experience, earlier jobs, job-search pages, release notes |
| `0-resident-inventor/` | Introduction, brand guidelines, nine history route pages |
| `0-software-and-ai/` | Custom Software Builder, AI collaboration, LemonlessTMS case study |
| `0-porpoise/` | Porpoise case study |
| `0-teaching-and-learning/` | Inglés Rebelde and its calculator |
| `0-writing-and-publications/` | Technical Writing Samples and Favorite Musings. Append posts to `_data/favorite_musings.yml` in order, oldest first. |
| `0-music-and-mischief/` | Playlist pages and Prison Planet |
| `0-show-and-tell/` | Show & Tell page |

The home and navigation landing pages remain at the root as `index.html` and `site-navigation.html`. The three navigation subpages live in `0-navigation/`. External navigation destinations do not need empty local sections. Rabbit Hole is shared infrastructure spanning these pages.

### Maintaining the homepage workshop

See [the workshop guide](scripts/workshop.md) for the collection, image preparation, positioning and browser checks. The homepage shares Site Navigation’s compact menu. The workshop does not change directory membership.

### Maintaining navigation

Each page in [`0-navigation/`](0-navigation/) supplies its title, permalink, illustration, invitation and order to the landing page and shared switcher. Use the existing public permalinks. The four navigation pages use the native Menu disclosure. Ordinary pages retain their existing sidebar.

- Give each destination a stable key in [`_data/destinations.yml`](_data/destinations.yml). Reference it with `ref` wherever it belongs. Store the public URL once, or use `parent` and `fragment` for a section. A local `title` overrides the default link label.
- [`_includes/navigation/url.html`](_includes/navigation/url.html) resolves `booking` from contact data, `history` from the published history page and `exhibit` from the stable Rabbit Hole record. The latter lookup ignores approval status. Retire exhibits by changing status, keeping their ID and URL. Adding a navigation destination never enrolls it in the tour.
- [`_data/navigation.yml`](_data/navigation.yml) controls category order, directory descriptions, related links and menu membership. Use `sidebar: false` or `directory: false` to omit an item from that view and `sidebar_title` to relabel it. All published histories are included automatically. The optional `histories` mapping supplies short summaries keyed by history ID. The directory search indexes the rendered entries, related links and histories in the browser.
- [`_data/intentions.yml`](_data/intentions.yml) independently selects guided links. [`_data/question_trails.yml`](_data/question_trails.yml) supplies the questions, observations, examples and connecting explanations for both the discovery page and Resident Inventor.
- Keep category, intention, group and question IDs stable. [`bookmarks.html`](_includes/navigation/bookmarks.html) supplies ordinary links for legacy fragments. JavaScript forwards recognized links and reveals their destination. Keep any retired IDs as explicit aliases, including the numbered paths. The oldest and most recent versions used `#path-0` for different topics. It follows the more recent inventions route.

After a Jekyll build, run `python tests/verify-resident-inventor.py --site _site`, `python tests/verify-seo.py --site _site` and `node tests/rabbit-hole-browser.cjs`. The browser suite runs navigation checks and writes the desktop, tablet and phone screenshots to `QA_ARTIFACTS`. The independent pre-redesign URL inventory in `tests/fixtures/navigation-links.json` guards against lost destinations. Review intentional membership or route changes alongside that fixture.

### Intentional asset-location exceptions

Existing static files stay at established source paths so ordinary Jekyll builds publish their original URLs. There is no custom asset-copying step.

- `show-and-tell/`: `updates.js` feed data and `assets/` renderer/styles. Its moved page still publishes at `/show-and-tell/`, so relative references work unchanged.
- `0-about/js/`: AI collaboration and Resident Inventor scripts.
- `0-resources/`: résumé and technical-writing PDFs. This is now an asset-only compatibility directory.
- `images/`, `static/`, root CSS files, and `favicon.ico`: existing public images, shared runtime assets, and styles.

Keep shared structured content in `_data`, reusable fragments in `_includes`, and page shells in `_layouts`. Tests, `.github/workflows`, and other development material remain outside the page grouping. Generated `_site`, `build`, `output`, dependencies, historical authoring material, and existing QA artifacts were not reorganized or cleaned up in the page migration.

### HTML and Markdown companions

Keep HTML wrappers and their Markdown companions together. A clean pre-migration Jekyll build showed 18 pairs competing for the same destination, with Markdown supplying the final HTML in every case. Those Markdown files remain the publishers; retained HTML wrappers declare `published: false`. The Spotify index is the existing exception: its HTML wrapper publishes and `spotify.md` remains unpublished. This preserves rendered content while removing output collisions. Do not switch a pair's publisher without comparing real generated HTML.

The source checks in `tests/rabbit-hole-source.cjs` and `tests/site_sources.py` resolve pages through their declared permalinks. Their route lookup is test infrastructure only; Jekyll remains the sole publisher. Keep public-route assertions unchanged when relocating source files.

---

## Philosophy

Most portfolios are museums.

This one is a workshop.

Some pages document finished work and others capture ideas while they're still evolving.

If something feels unfinished, that's probably because it is.

---

## Living Repository

This repository changes frequently. New essays, frameworks, experiments, and case studies are added as they're developed. Rather than presenting a frozen snapshot of my work, it documents an ongoing process of observation, invention, and refinement.
