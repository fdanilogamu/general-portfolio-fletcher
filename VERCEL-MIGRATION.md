# thestuffihave.online

## Preview only

Once the reviewed files are on GitHub, import fdanilogamu/general-portfolio-fletcher into a new Vercel website project. Leave porpoise-api, GitHub Pages, CNAME and DNS untouched.

Use root ./, production branch main, preset Jekyll and root vercel.json.
- Install `bundle install`
- Build `JEKYLL_ENV=production bundle exec jekyll build`
- Output `_site` from a fresh build
- No dashboard variables. Keep baseurl empty.

Preview the reviewed branch. Check mobile navigation, assets, PDFs and static YAML. Avoid counted API downloads. Test /0-about/intro with and without .html and the /show-and-tell/ slash redirect. Check preview noindex, production canonicals, robots.txt and sitemap.xml.

Report the commit, preview URL and failures. Stop before attaching domains.

## Later, only with cutover approval

Save DNS records and TTLs. Add thestuffihave.online to Vercel Production and redirect www to the apex. Verify TLS for both before switching. In Namecheap Advanced DNS replace only the apex A records and www CNAME with Vercel's exact targets. Keep registration, nameservers and mail unchanged.

Verify HTTPS, redirects, navigation and downloads. Confirm public pages have no preview noindex header. For rollback, confirm Pages still works and restore saved web records and TTLs.

After acceptance and the rollback window, retain CI checks, retire the Pages deploy job and unpublish Pages. Keep CNAME for SEO tests.
