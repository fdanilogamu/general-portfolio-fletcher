# thestuffihave.online

## Preview only

Use the existing Vercel website project for fdanilogamu/general-portfolio-fletcher. Preview the new revision containing the UTF-8 fix. Leave porpoise-api, GitHub Pages, CNAME and DNS untouched.

Use root ./, production branch main, preset Jekyll and root vercel.json.
- Install `bundle install`
- Build `RUBYOPT=-EUTF-8 JEKYLL_ENV=production bundle exec jekyll build`
- Output `_site` from a fresh build
- No dashboard variables. Keep baseurl empty.

Preview the reviewed branch. Check mobile navigation, assets, PDFs and the external Porpoise link. Confirm the old product routes return 404. Avoid counted API downloads. Test /0-about/intro with and without .html and the /show-and-tell/ slash redirect. Check preview noindex, production canonicals, robots.txt and sitemap.xml.

Report the commit, preview URL and failures. Stop before attaching domains.

## Later, only with cutover approval

Save DNS records and TTLs. Add thestuffihave.online to Vercel Production and redirect www to the apex. Verify TLS for both before switching. In Namecheap Advanced DNS replace only the apex A records and www CNAME with Vercel's exact targets. Keep registration, nameservers and mail unchanged.

Verify HTTPS, redirects, navigation and downloads. Confirm public pages have no preview noindex header. For rollback, confirm Pages still works and restore saved web records and TTLs.

After acceptance and the rollback window, retain CI checks, retire the Pages deploy job and unpublish Pages. Keep CNAME for SEO tests.
