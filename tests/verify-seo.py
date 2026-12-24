"""Check the production Jekyll output before uploading the Pages artifact."""
import argparse
import re
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote, unquote, urljoin, urlsplit
from urllib.robotparser import RobotFileParser

from site_sources import ROOT, page_sources


HOST = (ROOT / 'CNAME').read_text(encoding='utf-8').strip()
NS = '{http://www.sitemaps.org/schemas/sitemap/0.9}'
STATS = '/porpoise/statistics.html'
EXCLUDED_PATHS = (
    'node_modules', 'audit-output', 'output', 'build', 'scripts', 'tests',
    'playlist-review', 'porpoise-api', 'Porpoise AI', 'porpoise/verify-site.py',
    'porpoise/verify-integration.py', 'Gemfile', 'Gemfile.lock', 'package.json',
    'package-lock.json', 'babel.config.js', 'README.md', 'RABBIT-HOLE.md',
    'RESIDENT-INVENTOR.md', 'RABBIT-HOLE.html', 'RESIDENT-INVENTOR.html',
    'vendor', 'api', 'vercel.json', 'VERCEL-MIGRATION.md', 'VERCEL-MIGRATION.html',
)


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.in_head = False
        self.canonicals = []
        self.noindex = set()
        self.links = []
        self.feed(path.read_text(encoding='utf-8'))
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in ('head', 'body'):
            self.in_head = tag == 'head'
        elif tag == 'link' and 'canonical' in (attrs.get('rel') or '').lower().split():
            self.canonicals.append((self.in_head, attrs.get('href')))
        elif tag == 'meta' and self.in_head:
            name = (attrs.get('name') or '').lower()
            if name in ('robots', 'googlebot', 'bingbot'):
                tokens = re.split(r'[\s,]+', (attrs.get('content') or '').lower())
                if 'noindex' in tokens or 'none' in tokens:
                    self.noindex.add(name)
        elif tag in ('a', 'area') and attrs.get('href'):
            self.links.append(attrs['href'])

    def handle_endtag(self, tag):
        if tag == 'head':
            self.in_head = False


def verify(site, base):
    origin = 'https://' + HOST + base
    errors = []
    for path in EXCLUDED_PATHS:
        if (site / path).exists():
            errors.append(f'Repository artifact published: {path}')

    robots = RobotFileParser()
    robots.parse((site / 'robots.txt').read_text(encoding='utf-8').splitlines())
    if robots.site_maps() != [origin + '/sitemap.xml']:
        errors.append(f'Unexpected robots.txt sitemap: {robots.site_maps()}')

    # Check source routes as well as output so an accidental build exclusion is visible.
    required = set(page_sources()) | {'/', '/site-navigation.html'}
    required.update(f'/0-things-i-do-for-fun/spotify/glossary/{p.stem}/'
                    for p in (ROOT / '_glossary').glob('*.md'))
    required.update('/' + p.relative_to(ROOT).as_posix()
                    for folder in ('0-resources', 'porpoise') for p in (ROOT / folder).rglob('*.pdf'))

    expected = set()
    excluded = set()
    for path in site.rglob('*'):
        if path.suffix.lower() not in ('.html', '.htm', '.pdf') or not path.is_file():
            continue
        route = '/' + path.relative_to(site).as_posix()
        if path.name in ('index.html', 'index.htm'):
            route = route[:-len(path.name)]
        required.discard(route)
        url = origin + quote(route, safe="/:@!$&'()*+,;=-._~")
        if not robots.can_fetch('Googlebot', url):
            errors.append(f'Blocked by robots.txt: {url}')
        if path.suffix.lower() == '.pdf':
            expected.add(url)
            continue

        page = Page(path)
        for href in page.links:
            target = urlsplit(urljoin(url, href))
            if target.hostname in (HOST, 'www.' + HOST) and unquote(target.path) in (
                    '/index.html', base + '/index.html'):
                errors.append(f'{route}: use {base}/ for the homepage instead of {href}')
        if route == STATS and 'robots' not in page.noindex:
            errors.append(f'{route}: missing robots noindex in head')
        if page.noindex or route == '/404.html':
            excluded.add(url)
            continue
        if page.canonicals != [(True, url)]:
            errors.append(f'{route}: expected one head canonical for {url}, got {page.canonicals}')
        expected.add(url)

    errors.extend(f'Missing published route: {route}' for route in sorted(required))
    sitemap = ET.parse(site / 'sitemap.xml').getroot()
    if sitemap.tag != NS + 'urlset':
        errors.append('Invalid sitemap root or namespace')
    if sitemap.find('.//{*}lastmod') is not None:
        errors.append('Unexpected lastmod in sitemap')
    listed = set()
    for item in sitemap:
        locations = item.findall(NS + 'loc')
        if item.tag != NS + 'url' or len(locations) != 1 or not locations[0].text:
            errors.append(f'Invalid sitemap entry: {ET.tostring(item, encoding="unicode")}')
            continue
        url = locations[0].text
        if url in listed:
            errors.append(f'Duplicate sitemap URL: {url}')
        listed.add(url)
    errors.extend(f'Missing sitemap URL: {url}' for url in sorted(expected - listed))
    errors.extend(f'Noindex or error page in sitemap: {url}' for url in sorted(excluded & listed))
    errors.extend(f'Unexpected sitemap URL: {url}' for url in sorted(listed - expected - excluded))
    if errors:
        raise SystemExit('\n'.join(errors))
    print(f'PASS: {len(listed)} unique sitemap URLs, {len(excluded)} excluded HTML route(s). '
          'Verified published routes, canonicals, homepage links, robots, dates and build exclusions.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--site', required=True, type=Path)
    parser.add_argument('--baseurl', default='')
    args = parser.parse_args()
    verify(args.site, args.baseurl.rstrip('/'))
