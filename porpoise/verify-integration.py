"""Check source or Jekyll output: python porpoise/verify-integration.py [--site _site]."""
import argparse
from functools import partial
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
import sys
from threading import Thread
from urllib.parse import unquote, urljoin, urlsplit
from urllib.request import urlopen


class Links(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.ids, self.links, self.downloads = set(), [], []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs:
            self.ids.add(attrs['id'])
        for key in ('href', 'src'):
            if key in attrs:
                self.links.append(attrs[key])
        if 'download' in attrs:
            self.downloads.append(attrs['href'])


args = argparse.ArgumentParser(description=__doc__)
args.add_argument('--site', type=Path)
options = args.parse_args()
source = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(source / 'tests'))
from site_sources import source_for
root = options.site.resolve() if options.site else source


def file_for(url):
    if not options.site:
        return source_for(url)
    path = unquote(urlsplit(url).path)
    return root / path.lstrip('/') / 'index.html' if path.endswith('/') else root / path.lstrip('/')


def read_page(url):
    html = file_for(url).read_text(encoding='utf-8')
    if not options.site:
        html = re.sub(r"\{\{\s*'([^']+)'\s*\|\s*relative_url\s*\}\}", r'\1', html)
    return html


home = '/porpoise/'
why_care = home + 'why-care/'
library = home + 'stance-library/'
frankenessay = home + 'frankenessay/'
ecosystem = home + 'george-ecosystem/'
richard = home + 'richard-methodology/'
contact = home + 'contact/'
offerings = [library, frankenessay, ecosystem, richard]
pages = {url: read_page(url) for url in (home, why_care, *offerings, contact)}
essay = Links(pages[frankenessay])
george = Links(pages[ecosystem])
slugs = ('archivist', 'challenger', 'confidante', 'drafter', 'explorer', 'panic-room')
html = pages[library]
page = Links(html)
assert [urljoin(library, link) for link in page.downloads] == [f'{home}stances/{slug}.yaml' for slug in slugs]
assert set(slugs) <= page.ids
tabs = ['#stances', '#demo', '#how-to', '#philosophy', '#faq']
assert [link for link in page.links if link in tabs] == tabs
assert {'conversation-scope', 'drafter-demo-title', 'claude-initial-article', 'claude-revised-article'} <= page.ids
assert html.count('<details') == 7
assert 'Using AI with a purpose.' in pages[home]
assert why_care in Links(pages[home]).links
assert not Links(pages[why_care]).downloads
assert not Links(pages[home]).downloads and not essay.downloads
essay_tabs = ['#introduction', '#methodology', '#how-it-came-to-be', '#how-to-write-a-frankenessay', '#in-practice']
assert all(tab[1:] in essay.ids for tab in essay_tabs)
assert [link for link in essay.links if link in essay_tabs] == essay_tabs
assert {home + 'tabs.js', home + 'frankenessay.js'} <= set(essay.links)
assert home + 'downloads.js' not in essay.links
george_tabs = ['#introduction', '#how-it-came-to-be', '#how-it-works']
assert all(tab[1:] in george.ids for tab in george_tabs)
assert [link for link in george.links if link in george_tabs] == george_tabs
assert home + 'tabs.js' in george.links and not george.downloads
assert '@media (max-width:' in (root / 'porpoise/porpoise.css').read_text(encoding='utf-8')
if options.site:
    assert '<h1>Get in touch</h1>' in pages[contact] and 'noindex' not in pages[contact]
    contact_links = Links(pages[contact]).links
    assert [link for link in contact_links if link.startswith('mailto:')] == [
        'mailto:fletcher@operationalentropy.com', 'mailto:fletcherdgaleano@gmail.com']
    assert {'https://calendar.app.google/bQnqLecoRTD26T139?utm_source=chatgpt.com',
            'https://thestuffihave.online/?utm_source=chatgpt.com'} <= set(contact_links)
    discovery = pages[why_care]
    assert discovery.count('<h1>Why should I care about Porpoise?</h1>') == 1
    assert '<em>Why even read any of this?</em>' in discovery
    cards = re.findall(r'<a class="discovery-card[^"]*" href="([^"]+)"', discovery)
    assert cards == [library + '#' + slug for slug in slugs] + [frankenessay, ecosystem]
    assert 'Explore the library' in pages[home] and 'The Frankenessay' in pages[home]
    assert pages[home].count('class="offering"') == len(offerings)
    landing = pages[home].split('<main', 1)[1].split('</main>', 1)[0]
    assert [url for url in Links(landing).links if url in offerings] == offerings
    assert '<h1>The Richard Methodology</h1>' in pages[richard] and 'noindex' not in pages[richard]
    methodology = Links(pages[richard])
    richard_tabs = ['#unfamiliarity-is-a-resource', '#meet-richard', '#the-architecture-of-ignorance',
                    '#what-unfamiliarity-can-produce', '#how-to-establish-your-own-richard', '#limitations-and-considerations']
    assert [link for link in methodology.links if link.startswith('#') and link not in ('#main', '#top')] == richard_tabs
    assert {home + 'tabs.js', home + 'richard-methodology.js'} <= set(methodology.links)
    assert pages[richard].count('class="richard-case"') == 4
    assert pages[richard].count('class="richard-practice"') == 3
    assert {'controlled-bias', 'the-correspondence', 'four-dimensions-of-unfamiliarity',
            'the-order-of-discovery', 'the-changing-nature-of-unfamiliarity'} <= methodology.ids
    for component in ('comparison', 'dimensions', 'sequence'):
        assert pages[richard].count(f'class="richard-{component}"') == 1
    assert 'Explore the ecosystem' in pages[home] and 'noindex' not in pages[ecosystem]
    topics = ['#the-georges', '#gossip-george', '#george-prime', '#how-knowledge-travels',
              '#a-project-moving-through-the-ecosystem', '#the-george-constitution', '#preserving-continuity']
    assert [link for link in george.links if link in topics] == topics
    assert pages[ecosystem].count('class="project-flow"') == 1
    assert pages[ecosystem].count('<h1>') == 1
    assert 'Explore The Frankenessay' in pages[home] and 'noindex' not in pages[frankenessay]
    assert 'class="essay-flow"' in pages[frankenessay] and 'class="flow-checkpoint"' in pages[frankenessay]
    assert pages[frankenessay].count('class="guide-instructions"') == 3
    assert {'round-1', 'round-2', 'stage-3', 'stage-4'} <= essay.ids
    assert 'These essays use the Frankenessay methodology.' in pages[frankenessay]
    for slug in ('the-era-of-showing-our-work', 'seventy-four-days-of-making-a-thing'):
        assert essay.links.count(f'https://fletchergaleano.substack.com/p/{slug}') == 1
    for document in pages.values():
        assert '{%' not in document and '{{' not in document
        assert 'name="viewport"' in document and "I'm lost" in document
        assert document.count('id="rabbit-hole-destinations"') == 1
        assert document.count('src="/static/js/rabbit-hole.js"') == 1
        header = Links(document.split('<main', 1)[0])
        assert [url for url in header.links if url in offerings or url == contact] == offerings + [contact]
        assert contact in Links(document.split('<footer', 1)[1]).links
        assert {home, '/resident-inventor/histories/porpoise/',
                '/0-about/porpoise-ai-case-study.html', '/porpoise/porpoise.css'} <= set(Links(document).links)
    assert not (root / 'Porpoise AI').exists()
    assert not (root / 'porpoise-api').exists()

assert not any('statistics.html' in link for link in page.links)
assert html.index('class="download-disclosure"') < html.index('class="stance-grid"')
assert "we don't use visitor identifiers for this tally" in html
stats = Links(read_page('/porpoise/statistics.html'))
assert 'stats-status' in stats.ids and 'stats-total' in stats.ids
for slug in slugs:
    assert f'count-{slug}' in stats.ids and f'bar-{slug}' in stats.ids

class SourceHandler(SimpleHTTPRequestHandler):
    """Source checks use explicit page routes; built-output checks use actual files."""
    def translate_path(self, path):
        return super().translate_path(path) if options.site else str(source_for(path))


server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SourceHandler, directory=str(root)))
Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}'
try:
    for asset in ('porpoise.pdf', 'porpoise.css', 'api-config.js', 'downloads.js', 'statistics.js',
                  'tabs.js', 'frankenessay.js', 'richard-methodology.js'):
        assert urlopen(base + home + asset).read() == (source / 'porpoise' / asset).read_bytes()
    for slug in slugs:
        asset = f'stances/{slug}.yaml'
        assert urlopen(base + home + asset).read() == (source / 'porpoise' / asset).read_bytes()
    pages[home + 'statistics.html'] = read_page(home + 'statistics.html')
    for url, document in pages.items():
        assert urlopen(base + url).read() == file_for(url).read_bytes()
        for link in Links(document).links:
            if not options.site and '{{' in link:
                continue  # Offering URLs are populated by Jekyll.
            target = urlsplit(urljoin(url, link))
            if target.scheme or target.netloc:
                continue
            if target.fragment:
                linked_page = pages.get(target.path) or read_page(target.path)
                assert unquote(target.fragment) in Links(linked_page).ids, link
            if target.path not in pages:
                assert urlopen(base + target.path).read() == file_for(target.path).read_bytes()
    for route in ('/0-about/porpoise-ai-case-study.html', '/0-about/resident-inventor.html',
                  '/0-about/how-i-collaborate-with-ai.html', '/0-about/lemonless-tms-case-study.html', '/index.html'):
        assert urlopen(base + route).status == 200, route
    case = read_page('/0-about/porpoise-ai-case-study.html')
    case_links = Links(case)
    assert '/porpoise/' in case_links.links
    for link in case_links.links:
        target = urlsplit(link)
        if not target.scheme and not target.netloc:
            assert urlopen(base + target.path).status == 200, link
    print('PASS: Porpoise, contact and discovery pages, all four offerings, tab anchors, six downloads, assets, case study and existing routes.')
finally:
    server.shutdown()
    server.server_close()
