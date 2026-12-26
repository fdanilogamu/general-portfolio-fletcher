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

Porpoise starts at `/porpoise/` (`0-porpoise/index.html`). The original collection lives at `/porpoise/stance-library/`. Older section links such as `/porpoise/#demo` open the matching library tab. The case study keeps the default portfolio layout and its existing `/0-about/porpoise-ai-case-study.html` URL. The six YAML downloads, PDF, and browser scripts remain in `porpoise/`. The `Porpoise AI/` authoring folder is excluded from deployment.

To add a Porpoise offering, create a page in `0-porpoise/` with `layout: porpoise`, an explicit permalink, a numeric `porpoise_order`, `title`, `description`, `supporting`, and `cta`. Its body defines the exhibition. The home page and shared navigation discover the page automatically. The optional `icon` can be `books`, `pen`, `network` or `telescope` and defaults to concentric rings.

The Frankenessay uses `0-porpoise/frankenessay.html` with its approved text and process diagram in `_includes/porpoise/frankenessay/`. Its five sections use the shared Porpoise tabs. In `guide.md`, keep only the instructions inside each captured blockquote. The shared `instructions.html` component and `porpoise/frankenessay.js` copy those paragraphs with blank lines between them. The final section, `practice.md`, links to the published essay.

The George Ecosystem lives at `/porpoise/george-ecosystem/`. Its three tabs are defined in `0-porpoise/george-ecosystem.html`. To extend How it works, append the approved heading to `topics` and add its Markdown body to `_includes/porpoise/george-ecosystem/` using the slug of the heading as the filename. For example, George Prime uses `george-prime.md`. The topic list supplies both the subsection headings and their navigation links. For another top-level section, add a tab and a matching panel, then update `supporting`.

The Richard Methodology lives at `/porpoise/richard-methodology/`. The `sections` list in `0-porpoise/richard-methodology.html` supplies the tab labels and reading order. For each approved section, add its title to the list and save the Markdown in `_includes/porpoise/richard-methodology/`. The title's slug identifies the panel and names its file. Give its heading a separate ID, as in `## Meet Richard {#meet-richard-title}`. Keep each set of three questions in one paragraph with two trailing spaces for each hard break.

For an announcement without a destination, add an entry with `forthcoming: true` under `upcoming_offerings` in `0-porpoise/index.html`. Remove that entry when adding the offering page. On an existing offering, `forthcoming: true` displays a non-linked card, omits the route from navigation and the sitemap, and marks it noindex.

Build with `bundle exec jekyll build`. Check the product site's anchors, stance versions, and HTTP downloads with `python verify-site.py` from `porpoise/`. GitHub Pages builds and deploys automatically on a push to `main` through `.github/workflows/pages.yml`. The product page uses external Google Fonts; it has system-font fallbacks.

Resident Inventor histories are rendered from one structured dataset into nine ordinary Jekyll pages; see [RESIDENT-INVENTOR.md](RESIDENT-INVENTOR.md). Rabbit Hole membership is explicitly curated in `_data/rabbit_hole.json`; see [RABBIT-HOLE.md](RABBIT-HOLE.md). Run `node --test tests/rabbit-hole.test.cjs` and, after building, `python tests/verify-resident-inventor.py --site _site`. Both regression and generated-output validation are required before CI deploys.

Run `python porpoise/verify-integration.py` to check source routes, or add `--site _site` to verify built output. Source checks resolve explicit permalinks; generated-output checks use the actual published files. The deployment workflow runs this check after Jekyll builds and before uploading the site. It verifies product links, anchors, HTTP downloads, and asset bytes; templated source HTML is not compared directly to generated HTML.

Run `node tests/porpoise-browser.cjs` against the built site for responsive layout, keyboard, history, disclosure, deep link and download checks. As with the Rabbit Hole browser test, `SITE_DIR`, `PLAYWRIGHT_MODULE` and `BROWSER_EXECUTABLE` can point to existing local tools and output. The test intercepts API requests to avoid recording test downloads.

The independent download-counting API lives in `porpoise-api/`, excluded from Jekyll. Deploy it as a separate Vercel project with **Root Directory `porpoise-api`**; see [API setup instructions](porpoise-api/README.md). The frontend configuration in `porpoise/api-config.js` enables the verified production API. Original static YAML URLs remain available, with fallback on normal download clicks if the API fails. Aggregate statistics are available at `/porpoise/statistics.html` without a navigation link.

## Sitemap and indexing checks

`sitemap.xml` uses Jekyll to list public HTML pages, published collections and PDFs. It omits modification dates because the checkout and build timestamps do not track content edits. Keep development material in the excluded directories listed in `_config.yml`. A page that should stay public but outside search results needs both a `noindex` robots tag and `sitemap: false` in its front matter, as in `0-porpoise/statistics.html`.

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
| `0-porpoise/` | Porpoise home, offerings, case study, statistics page |
| `0-teaching-and-learning/` | Inglés Rebelde and its calculator |
| `0-writing-and-publications/` | Technical Writing Samples and Favorite Musings. Append posts to `_data/favorite_musings.yml` in order, oldest first. |
| `0-music-and-mischief/` | Playlist pages and Prison Planet |
| `0-show-and-tell/` | Show & Tell page |

The home and navigation landing pages remain at the root as `index.html` and `site-navigation.html`. The three navigation subpages live in `0-navigation/`. External navigation destinations do not need empty local sections. Rabbit Hole is shared infrastructure spanning these pages.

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

- `porpoise/`: authoritative `stances/*.yaml`, supporting PDF, browser scripts, verification scripts. The API still reads this stance directory.
- `show-and-tell/`: `updates.js` feed data and `assets/` renderer/styles. Its moved page still publishes at `/show-and-tell/`, so relative references work unchanged.
- `0-about/js/`: AI collaboration and Resident Inventor scripts.
- `0-resources/`: résumé and technical-writing PDFs. This is now an asset-only compatibility directory.
- `images/`, `static/`, root CSS files, and `favicon.ico`: existing public images, shared runtime assets, and styles.

Keep shared structured content in `_data`, reusable fragments in `_includes`, and page shells in `_layouts`. The API, tests, `.github/workflows`, and other development material remain outside the page grouping. Generated `_site`, `build`, `output`, dependencies, historical authoring material, and existing QA artifacts were not reorganized or cleaned up in the page migration.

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
