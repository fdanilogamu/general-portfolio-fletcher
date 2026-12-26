"""Mandatory real-Jekyll-output checks: python tests/verify-resident-inventor.py --site _site."""
import argparse
import json
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


class Element:
    def __init__(self, tag, attrs=()):
        self.tag, self.attrs, self.children = tag, dict(attrs), []

    def has(self, name):
        return name in self.attrs.get('class', '').split()

    def all(self, predicate):
        result = []
        for child in self.children:
            if isinstance(child, Element):
                if predicate(child):
                    result.append(child)
                result.extend(child.all(predicate))
        return result

    def text(self):
        if self.tag == 'br':
            return ' '
        return ''.join(child.text() if isinstance(child, Element) else child for child in self.children)


class Document(HTMLParser):
    void = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'}

    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.root = Element('document')
        self.stack = [self.root]
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        node = Element(tag, attrs)
        self.stack[-1].children.append(node)
        if tag not in self.void:
            self.stack.append(node)

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i].tag == tag:
                self.stack = self.stack[:i]
                break

    def handle_data(self, data):
        self.stack[-1].children.append(data)


def nodes(root, class_name):
    return root.all(lambda node: node.has(class_name))


def one(root, class_name):
    found = nodes(root, class_name)
    assert len(found) == 1, (class_name, len(found))
    return found[0]


def normalized(text):
    return ' '.join(text.split())


def equivalent(actual, expected):
    assert normalized(actual) == normalized(expected), (actual, expected)


def prose(root):
    """Compare paragraphs and quotations in order, excluding the old chapter numbers."""
    return [(node.tag, normalized(node.text())) for node in root.all(
        lambda item: item.tag in ('p', 'blockquote') and not item.has('ri-article-number'))]


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--site', type=Path, required=True)
parser.add_argument('--baseurl', default='')
args = parser.parse_args()
source = Path(__file__).resolve().parents[1]
site = args.site.resolve()
base = args.baseurl.rstrip('/')
baseline = json.loads((source / 'tests/fixtures/resident-inventor/original-records.json').read_text(encoding='utf-8'))
data = json.loads((source / '_data/resident_inventor.json').read_text(encoding='utf-8'))
# The only approved content adjustment is interface terminology for the ECH link.
expected = json.loads(json.dumps(baseline).replace('Explore its continuation in the ECH tab.', 'Explore its continuation in the ECH history.'))
assert data == expected, 'Nested history content or ordering changed'
histories = [item for item in data if not item.get('base')]
assert len(histories) == 9
assert sum(len(item['loops']) for item in histories) == 16
assert sum(len(loop['nodes']) for item in histories for loop in item['loops']) == 89
assert len(data[0]['nodes']) == 6

registry = json.loads((source / '_data/rabbit_hole.json').read_text(encoding='utf-8'))
approved = [entry for entry in registry if entry['status'] == 'approved']
assert len(approved) == 17
assert len({entry['id'] for entry in registry}) == len(registry)
assert len({entry['url'] for entry in registry}) == len(registry)
assert all(entry['status'] in {'approved', 'draft', 'retired'} for entry in registry)
history_entries = {entry['id']: entry for entry in approved if entry.get('category') == 'invention-history'}
assert set(history_entries) == {item['id'] for item in histories}


def file_for(url):
    path = unquote(urlsplit(url).path)
    if base:
        assert path == base or path.startswith(base + '/'), url
        path = path[len(base):]
    target = site / path.lstrip('/')
    return target / 'index.html' if path.endswith('/') else target


def read(url):
    target = file_for(url)
    assert target.is_file(), target
    html = target.read_text(encoding='utf-8')
    assert '{%' not in html and '{{' not in html and not html.startswith('---'), target
    return html, Document(html).root


def metadata(root, title, description=None, canonical=None, keywords=None, open_graph=None):
    """Assert actual document metadata, including its absence where convention requires it."""
    titles = root.all(lambda item: item.tag == 'title')
    assert [item.text() for item in titles] == [title], ('titles', title, [item.text() for item in titles])
    for name, expected_value in [('description', description), ('keywords', keywords)]:
        values = [item.attrs.get('content') for item in root.all(
            lambda item: item.tag == 'meta' and item.attrs.get('name') == name)]
        assert values == ([] if expected_value is None else [expected_value]), (title, name, values)
    canonicals = [item.attrs.get('href') for item in root.all(
        lambda item: item.tag == 'link' and item.attrs.get('rel') == 'canonical')]
    assert canonicals == ([] if canonical is None else [canonical]), (title, 'canonical', canonicals)
    # Social metadata is opt-in. Check for duplicates as well as unexpected tags.
    social = root.all(lambda item: item.tag == 'meta' and (
        item.attrs.get('property', '').startswith('og:') or item.attrs.get('name', '').startswith('twitter:')))
    expected_social = open_graph or {}
    assert len(social) == len(expected_social), title
    assert {item.attrs.get('property'): item.attrs.get('content') for item in social} == expected_social, title


def attribution(root, kind):
    scripts = root.all(lambda node: node.tag == 'script' and node.attrs.get('type') == 'application/ld+json')
    assert len(scripts) == 1, kind
    graph = json.loads(scripts[0].text())
    assert graph['@context'] == 'https://schema.org'
    entities = {entity['@type']: entity for entity in graph['@graph']}
    profile = 'https://thestuffihave.online' + base + '/0-about/intro.html'
    person = entities['Person']
    assert person['name'] == 'Fletcher Galeano' and person['url'] == profile
    assert person['@id'] == profile + '#fletcher'
    credit = {'@id': person['@id']}
    website = entities['WebSite']
    assert website['creator'] == credit and website['@id'] == 'https://thestuffihave.online' + base + '/#website'
    entity = entities[kind]
    if kind != 'WebSite':
        assert entity['isPartOf'] == {'@id': website['@id']}
        relation = {'AboutPage': 'mainEntity', 'Article': 'author', 'CreativeWork': 'creator',
                    'CollectionPage': 'creator'}[kind]
        assert entity[relation] == credit
    if 'about' in entity:
        assert entity['about']['creator'] == credit
    return entity


def controls(root, entry_count=0, document_ids=False):
    assert len(root.all(lambda node: 'data-rabbit-hole' in node.attrs)) == entry_count + 1
    assert len(nodes(root, 'rabbit-hole-nav')) == 1
    scripts = root.all(lambda node: node.tag == 'script' and node.attrs.get('src', '').endswith('/static/js/rabbit-hole.js'))
    assert len(scripts) == 1
    manifests = root.all(lambda node: node.attrs.get('id') == 'rabbit-hole-destinations')
    assert len(manifests) == 1
    manifest = json.loads(manifests[0].text())
    expected_manifest = [{**entry, 'url': base + entry['url']} for entry in approved]
    assert manifest == expected_manifest, 'Output membership differs from explicit approved registry'
    assert not any('?' in entry['url'] for entry in manifest)
    if document_ids:
        ids = [node.attrs['id'] for node in root.all(lambda node: 'id' in node.attrs)]
        assert len(ids) == len(set(ids)), 'Duplicate document IDs'


def links(root, current_url):
    for node in root.all(lambda node: node.tag in {'a', 'script', 'link'}):
        raw = node.attrs.get('href', node.attrs.get('src', ''))
        url = urlsplit(raw)
        if url.scheme or url.netloc or not raw:
            continue
        if url.path and not url.path.startswith('/'):
            continue  # This suite validates site-relative history/navigation links.
        target_url = url.path or current_url
        target = file_for(target_url)
        assert target.is_file(), (current_url, raw, target)
        if url.fragment and target.suffix == '.html':
            if target_url == base + '/show-and-tell/':
                # The Nook creates each dispatch anchor from its feed when the page loads.
                feed = target.with_name('updates.js').read_text(encoding='utf-8')
                assert unquote(url.fragment) in re.findall(r'^\s*id: "([^"]+)"', feed, re.M), raw
                continue
            target_root = root if target_url == current_url else Document(target.read_text(encoding='utf-8')).root
            assert target_root.all(lambda item: item.attrs.get('id') == unquote(url.fragment)), (current_url, raw)


kind_names = {'field': 'Field', 'collision': 'Collision', 'ding': 'Ding 💡', 'form': 'Form',
              'reality': 'Reality', 'dormant': 'Dormant', 'note': 'Record note'}
for history in histories:
    url = base + history_entries[history['id']]['url']
    html, root = read(url)
    controls(root, document_ids=True)
    article = one(root, 'ri-history-page')
    assert article.attrs['data-history-id'] == history['id']
    assert not article.all(lambda item: item.tag == 'script'), 'Article content must be HTML, not a script payload'
    equivalent(article.all(lambda item: item.tag == 'h1')[0].text(), history['title'])
    equivalent(one(article, 'ri-deck').text(), history['summary'])
    equivalent(one(article, 'ri-insight').text(), 'What this path showed: ' + history['insight'])
    metadata(root, history['title'] + ' — Invention History · Resident Inventor',
             history['summary'], 'https://thestuffihave.online' + url)
    assert attribution(root, 'Article')['headline'] == history['title']
    loops = nodes(article, 'ri-loop')
    assert len(loops) == len(history['loops'])
    for i, (actual_loop, loop) in enumerate(zip(loops, history['loops'])):
        heading = one(actual_loop, 'ri-loop-label')
        assert heading.tag == 'h2' and heading.attrs['id'] == f"{history['id']}-loop-{i}"
        heading_label = loop['label'].replace(' · ', ' ') if loop['label'].startswith('Loop ') else loop['label']
        equivalent(heading.text(), heading_label)
        assert actual_loop.has('ri-loop--featured') == bool(loop.get('featured'))
        sequence = one(actual_loop, 'ri-sequence')
        assert sequence.tag == 'ol' and sequence.attrs.get('tabindex') == '0'
        assert sequence.attrs.get('role', 'list') == 'list', 'Scroll container must retain ordered-list semantics'
        actual_nodes = nodes(sequence, 'ri-node')
        assert len(actual_nodes) == len(loop['nodes'])
        for actual_node, node in zip(actual_nodes, loop['nodes']):
            assert actual_node.attrs['data-node-kind'] == node['kind']
            assert actual_node.has('ri-node--' + node['kind'])
            equivalent(one(actual_node, 'ri-node-kind').text(), node.get('stateLabel', kind_names[node['kind']]))
            heading = one(actual_node, 'ri-node-title')
            assert heading.tag == 'h3'
            equivalent(heading.text(), node['title'])
            paragraphs, quotes = nodes(actual_node, 'ri-node-text'), nodes(actual_node, 'ri-node-quote')
            assert len(paragraphs) == bool(node.get('text'))
            assert len(quotes) == bool(node.get('quote'))
            if paragraphs:
                equivalent(paragraphs[0].text(), node['text'])
            if quotes:
                equivalent(quotes[0].text(), '“' + node['quote'].removeprefix('“').removesuffix('”') + '”')
        captions = nodes(actual_loop, 'ri-loop-caption')
        assert len(captions) == bool(loop.get('caption'))
        if captions:
            equivalent(captions[0].text(), loop['caption'])
        branches = nodes(actual_loop, 'ri-branch')
        assert len(branches) == bool(loop.get('branch'))
        if branches:
            equivalent(one(branches[0], 'ri-node-text').text(), loop['branch']['text'])
            branch = one(branches[0], 'ri-branch-control')
            assert branch.tag == 'a' and branch.attrs['href'] == base + history_entries[loop['branch']['project']]['url']
            equivalent(branch.text(), loop['branch']['label'])
    assert len(nodes(article, 'ri-recursion')) == (0 if history.get('implicitReturns') is False else len(loops) - 1)
    if history['id'] == 'oei':
        assert len(one(article, 'ri-section-nav').all(lambda item: item.tag == 'a')) == 7
    assert len(one(article, 'ri-history-directory').all(lambda item: item.tag == 'a')) == 8
    assert any(item.attrs.get('href') == base + '/0-about/resident-inventor.html' for item in article.all(lambda item: item.tag == 'a'))
    assert root.all(lambda item: item.attrs.get('href') == base + '/resident-inventor.css')
    assert root.all(lambda item: item.attrs.get('src') == base + '/0-about/js/resident-inventor.js')
    links(article, url)

index_url = base + '/0-about/resident-inventor.html'
html, index = read(index_url)
metadata(index, 'Resident Inventor',
         'A model of invention derived from the origin histories of nine real projects by Fletcher Galeano.',
         'https://thestuffihave.online' + index_url)
controls(index, document_ids=True)
assert attribution(index, 'Article')['headline'] == 'Resident Inventor'
original = Document((source / 'tests/fixtures/resident-inventor/original-index.html.txt').read_text(encoding='utf-8')).root
assert [normalized(h.text()) for h in index.all(lambda item: item.tag == 'h1')] == ['Resident Inventor']
assert prose(one(index, 'ri-hero')) == prose(one(original, 'ri-hero'))
equivalent(one(index, 'ri-section-heading').text(), one(original, 'ri-section-heading').text())
equivalent(one(index, 'ri-ending').text().replace('→', ''), one(original, 'ri-ending').text().replace('→', ''))

page = one(index, 'ri-index')
assert [child.attrs['class'] for child in page.children if isinstance(child, Element)] == [
    'ri-hero', 'ri-local-nav', 'ri-diagram-section', 'ri-directory-section', 'ri-questions', 'ri-ending']
sections = page.all(lambda item: item.tag == 'section' and 'id' in item.attrs)
assert [section.attrs['id'] for section in sections] == ['invention-model', 'invention-paths', 'connections']
assert [(a.text(), a.attrs['href']) for a in one(page, 'ri-local-nav').all(lambda item: item.tag == 'a')] == [
    ('The model', '#invention-model'), ('Invention histories', '#invention-paths'), ('Follow a question', '#connections')]
assert all(a.attrs.get('href') for a in page.all(lambda item: item.tag == 'a'))
assert html.index('class="ri-field-environment"') < html.index('id="model-concepts"')
concepts = sections[0].all(lambda item: item.tag == 'details')
assert len(concepts) == 5
for panel, old in zip(concepts, nodes(original, 'ri-article'), strict=True):
    assert panel.all(lambda item: item.attrs.get('id') == old.attrs['id'])
    heading = panel.all(lambda item: item.tag == 'summary')[0]
    equivalent(heading.text(), old.all(lambda item: item.tag == 'h2')[0].text())
    assert prose(panel) == prose(old)
assert not nodes(page, 'ri-article-number')
directory = one(sections[1], 'ri-history-directory').all(lambda item: item.tag == 'li')
expected_cards = {base + history_entries[h['id']]['url']: (h['title'], h['summary']) for h in histories}
assert len(directory) == 9
cards = {}
for card in directory:
    link, = card.all(lambda item: item.tag == 'a')
    description, = card.all(lambda item: item.tag == 'p')
    cards[link.attrs['href']] = (link.text(), description.text())
assert cards == expected_cards
model = one(index, 'ri-field-environment')
assert [a.attrs['href'] for a in model.all(lambda item: item.tag == 'a')] == [
    '#' + article.attrs['id'] for article in nodes(original, 'ri-article')]
renderer = (source / 'tests/fixtures/resident-inventor/original-renderer.js.txt').read_text(encoding='utf-8')
for fragment in ['Most of what is here may never need to leave.', 'something retained', 'something newly available',
                 'Event within the Field', 'A temporary active path becomes perceptible', 'Detected signal',
                 'Joins the Field again', 'Changed, redirected, dormant, expanded, or available for another collision.']:
    assert fragment in renderer and fragment in model.text(), fragment
assert [item.text() for item in one(model, 'ri-field-fragments').all(lambda item: item.tag == 'li')] == [
    'observation', 'old idea', 'question', 'experience', 'unfinished project', 'learned skill', 'constraint', 'strange connection']
for node in data[0]['nodes'][1:5]:
    assert node['title'] in model.text() and node['text'] in model.text()
equivalent(one(index, 'ri-insight').text(), 'What this path showed: ' + data[0]['insight'])
links(one(index, 'resident-inventor-page'), index_url)

for entry in approved:
    url = base + entry['url']
    assert re.fullmatch(r'/[A-Za-z0-9_./-]+', entry['url']) and '..' not in entry['url']
    _, root = read(url)
    controls(root)
_, entry_root = read(base + '/0-about/ideas.html')
controls(entry_root, 1)
assert not (site / '0-about/js/resident-inventor-data.js').exists()
navigation_url = base + '/site-navigation.html'
navigation_html, navigation = read(navigation_url)
metadata(navigation, 'Site Navigation',
         'Find a starting point that fits your interests or browse Fletcher Galeano’s directory of inventions, software, teaching, writing, music and professional experience.',
         'https://thestuffihave.online' + navigation_url)
assert attribution(navigation, 'CollectionPage')['name'] == 'Site Navigation'
controls(navigation, document_ids=True)
links(navigation, navigation_url)
assert [node.text() for node in navigation.all(lambda item: item.tag == 'h1')] == ['Site Navigation']
entrances = one(navigation, 'entrances').all(lambda n: n.tag == 'a')
routes = [base + '/navigation/' + key + '/' for key in ('start', 'questions', 'directory')]
assert [a.attrs['href'] for a in entrances] == routes
assert 'open' not in one(navigation, 'portfolio-menu').attrs
subpages = []
for entrance, route in zip(entrances, routes):
    _, subpage = read(route)
    title = entrance.all(lambda n: n.tag == 'h2')[0].text().removesuffix('→')
    assert attribution(subpage, 'CollectionPage')['name'] == title
    assert [h.text() for h in subpage.all(lambda n: n.tag == 'h1')] == [title]
    assert subpage.all(lambda n: n.attrs.get('name') == 'description' and n.attrs.get('content'))
    for img in entrance.all(lambda n: n.tag == 'img'):
        for asset in img.attrs['srcset'].split(','):
            assert file_for(asset.strip().split()[0]).is_file()
    controls(subpage, document_ids=True)
    links(subpage, route)
    switcher = one(subpage, 'route-strip').all(lambda n: n.tag == 'a')
    assert [a.attrs['href'] for a in switcher] == [navigation_url, *routes]
    assert [a.attrs['href'] for a in switcher if a.attrs.get('aria-current') == 'page'] == [route]
    subpages.append(subpage)
guided, discovery, directory = subpages
paths = nodes(one(guided, 'navigation-paths'), 'navigation-path')
assert len(paths) == 9
path_links = {}
for card in paths:
    label = card.attrs['id']
    assert card.tag == 'details' and card.all(lambda item: item.tag == 'summary' and item.text().strip())
    anchors = card.all(lambda item: item.tag == 'a')
    assert anchors and all(a.attrs.get('href') and a.text().strip() for a in anchors), label
    path_links[label] = [a.attrs['href'] for a in anchors]
assert path_links['path-professional'] == [
    base + '/0-about/questions.html',
    'https://fdanilogamu.github.io/fletcherlite/knowledge-architecture-stories.html',
    base + '/0-resources/Fletcher_Galeano_Knowledge_Leader.pdf',
    base + '/0-about/testimonials.html']
assert path_links['path-returning'] == [base + '/show-and-tell/', base + '/release-notes/']
collaboration_url = base + '/0-about/creative-collaboration.html'
marketing_url = base + '/make-it-loud/'
marketing_heading = 'Man, I wanna market something cool.'
assert path_links['path-collaboration'] == [collaboration_url]
assert path_links['path-marketing'] == [marketing_url]
assert [card.attrs['id'] for card in paths[-2:]] == ['path-collaboration', 'path-marketing']
assert paths[-1].all(lambda item: item.tag == 'h2')[0].text().endswith(marketing_heading)
assert sum(map(len, path_links.values())) == 23
categories = nodes(directory, 'navigation-category')
jumps = one(directory, 'navigation-jumps').all(lambda item: item.tag == 'a')
assert len(categories) == 10
assert [jump.attrs['href'] for jump in jumps] == ['#' + category.attrs['id'] for category in categories]
sidebar = one(navigation, 'sidebar')
software = next(category for category in categories if category.attrs['id'] == 'directory-software')
software_menu = next(section for section in nodes(sidebar, 'sidebar-disclosure')
                     if section.all(lambda item: item.tag == 'summary' and item.text() == 'Software & AI'))
for section in (software, software_menu):
    lemonless_links = [(a.text(), a.attrs['href']) for a in section.all(
        lambda item: item.tag == 'a' and item.text().startswith('LemonlessTMS'))]
    assert ('LemonlessTMS: Case Study', base + '/0-about/lemonless-tms-case-study.html') in lemonless_links
    assert lemonless_links.count(('LemonlessTMS — Get the software', 'https://fletchergaleano.gumroad.com/l/lemonlesstms')) == 1
assert [label.text() for label in nodes(sidebar, 'sidebar-label')] == [
    'Start Here', 'Key Questions', 'What Others Already Know']
intro_sections = nodes(sidebar, 'sidebar-section-links')[:3]
assert [[a.attrs['href'] for a in section.all(lambda item: item.tag == 'a')] for section in intro_sections] == [
    [base + '/', base + '/0-about/intro.html', navigation_url, base + '/0-about/ideas.html'],
    [base + '/0-about/questions.html', collaboration_url, marketing_url, base + '/0-about/what-i-sell.html'],
    [base + '/0-about/mindsystem.html', base + '/0-about/testimonials.html']]
assert [item.text() for item in intro_sections[0].all(lambda item: item.tag == 'strong')] == ['Site Navigation']
assert [a.text() for a in sidebar.all(lambda item: item.attrs.get('href') == marketing_url)] == [
    "You're craving something cool to market"]
assert [a.text() for page in (guided, directory) for a in one(page, 'site-navigation-page').all(
    lambda item: item.attrs.get('href') == marketing_url)] == ['Make it loud', marketing_heading]
sidebar_links = {a.attrs['href'] for a in sidebar.all(lambda item: item.tag == 'a')}
directory_links = {a.attrs['href'] for category in categories for a in category.all(lambda item: item.tag == 'a')}
sidebar_only = {navigation_url, 'https://someone-was-here-five.vercel.app/'}
assert sidebar_links - directory_links == sidebar_only, sidebar_links - directory_links
porpoise_home, = [a.attrs['href'] for a in software_menu.all(
    lambda node: node.tag == 'a' and node.text() == 'Porpoise')]
product = urlsplit(porpoise_home)
assert product.scheme == 'https' and product.hostname and product.hostname not in (
    'thestuffihave.online', 'www.thestuffihave.online')
assert not product.hostname.endswith('.invalid')
assert product.path == '/' and not product.query and not product.fragment
porpoise_links = [a.attrs['href'] for a in software.all(
    lambda node: node.tag == 'a' and node.attrs.get('href', '').startswith(porpoise_home))]
assert porpoise_links == [porpoise_home + path for path in (
    '', 'why-care/', 'stance-library/', 'stance-library/#how-to', 'frankenessay/',
    'george-ecosystem/', 'richard-methodology/', 'contact/')]
assert base + '/0-about/porpoise-ai-case-study.html' in sidebar_links & directory_links
assert index_url + '#connections' in directory_links
questions = one(index, 'ri-questions').all(lambda item: item.tag == 'details')
assert [q.all(lambda item: item.tag == 'summary')[0].text() for q in questions] == [
    'What can an idea keep when it changes form?', 'What changes when someone else looks?',
    'What work is hiding in a result that looks routine?']
assert all(len(question.all(lambda item: item.tag == 'a')) == 3 for question in questions)
trails = nodes(discovery, 'trail')
assert len(trails) == len(questions)
for trail, question in zip(trails, questions):
    equivalent(trail.text(), question.text())


def expected_destination(url):
    if url.startswith('/porpoise/'):
        return porpoise_home + url.removeprefix('/porpoise/')
    return base + url if url.startswith('/') else url


# Keep the pre-redesign inventory intact. Only product paths changed origin.
inventory = json.loads((source / 'tests/fixtures/navigation-links.json').read_text(encoding='utf-8'))
for section in [sidebar, *paths, *categories, *trails]:
    key = section.attrs['id']
    previous = [expected_destination(url) for url in inventory.pop(key)]
    actual = [a.attrs['href'] for a in section.all(lambda n: n.tag == 'a') if not a.attrs['href'].startswith('#')]
    assert actual == previous, (key, previous, actual)
assert not inventory, inventory
print('PASS: three entrances, nine intentions, ten categories, all original destinations, sidebar, cross-links and question parity.')

_, marketing = read(marketing_url)
links(marketing, marketing_url)
marketing_title = 'Marketing & Creative Partnerships | Fletcher Galeano'
marketing_description = ('Explore marketing, revenue-sharing and creative partnership opportunities with '
                         'Fletcher Galeano across independent software, books and inventions.')
canonical = 'https://thestuffihave.online' + marketing_url
image_path = base + '/images/selfie.jpeg'
assert file_for(image_path).is_file()
metadata(marketing, marketing_title, marketing_description, canonical, open_graph={
    'og:title': marketing_title, 'og:description': marketing_description, 'og:url': canonical,
    'og:type': 'article', 'og:site_name': 'The Stuff I Have Online',
    'og:image': 'https://thestuffihave.online' + image_path, 'og:image:alt': 'Fletcher Galeano'})
assert attribution(marketing, 'Article')['url'] == canonical
assert [h.text() for h in marketing.all(lambda item: item.tag == 'h1')] == [marketing_heading]
invitation = marketing.all(lambda item: item.tag == 'article')[0]
assert [h.text() for h in invitation.all(lambda item: item.tag == 'h2')] == ["What's in it for you?", 'Where do I start?']
contact = next(a.attrs['href'] for a in sidebar.all(lambda item: item.tag == 'a') if a.text() == 'Contact')
assert [(a.text(), a.attrs['href']) for a in invitation.all(lambda item: item.tag == 'a')] == [
    ('What I sell', base + '/0-about/what-i-sell.html'), ('Resident Inventor', index_url),
    ('Site Navigation', navigation_url), ("Found something you wanna make loud? Let's talk.", contact)]
print('PASS: marketing invitation headings, metadata, resource links and shared Contact destination.')
_, homepage = read(base + '/')
metadata(homepage, 'Fletcher Galeano — Resident Inventor | The Stuff I Have Online',
         'Fletcher Galeano is a Resident Inventor who retains, connects, shapes, and tests ideas across operations, knowledge systems, teaching, software, writing, and other forms.',
         'https://thestuffihave.online' + base + '/',
         'COO consultant, Director of Operations, Operations Leader, Systems Design, Fletcher Galeano, Documentation, Workflow Optimization, Colombia, Operational Entropy Index, OEI, Founder transition')

attribution(homepage, 'WebSite')
assert one(homepage, 'hero').all(lambda node: node.tag == 'h1')[0].text() == 'Fletcher Galeano'
assert one(homepage, 'tagline').text() == 'Resident Inventor'
profile_path = base + '/0-about/intro.html'
assert homepage.all(lambda node: node.tag == 'footer')[0].all(
    lambda node: node.attrs.get('href') == profile_path and node.text() == 'Fletcher Galeano')
_, about = read(profile_path)
metadata(about, 'About Fletcher Galeano | The Stuff I Have Online',
         'Fletcher Galeano shares how work in operations, teaching and software led to the projects collected here.',
         'https://thestuffihave.online' + profile_path)
attribution(about, 'AboutPage')
assert about.all(lambda node: node.attrs.get('id') == 'fletcher' and "Hi! I'm Fletcher Galeano," in node.text())
_, case_study = read(base + '/0-about/porpoise-ai-case-study.html')
assert attribution(case_study, 'Article')['about']['@id'] == porpoise_home
assert one(case_study, 'software-case-study').all(lambda node: node.attrs.get('href') == porpoise_home)
links(case_study, base + '/0-about/porpoise-ai-case-study.html')
_, lemonless = read(base + '/0-about/lemonless-tms-case-study.html')
assert attribution(lemonless, 'Article')['about']['name'] == 'LemonlessTMS'
assert 'Built by Fletcher Galeano' in one(lemonless, 'software-case-study').text()

# Scan every generated HTML document, not only the pages that exposed the regression.
# Includes can mention histories in body content; only head metadata must be isolated.
history_files = {file_for(base + entry['url']).resolve() for entry in history_entries.values()}
record_titles = {item['title'] + ' — Invention History · Resident Inventor' for item in data}
record_summaries = {item['summary'] for item in data}
checked = 0
for target in site.rglob('*.html'):
    if target.resolve() in history_files:
        continue
    root = Document(target.read_text(encoding='utf-8')).root
    for item in root.all(lambda node: node.tag in {'title', 'meta', 'link'}):
        if item.tag == 'title':
            assert item.text() not in record_titles and 'Invention History · Resident Inventor' not in item.text(), target
        elif item.tag == 'meta':
            assert item.attrs.get('content') not in record_summaries | record_titles, (target, item.attrs)
        elif item.attrs.get('rel') == 'canonical':
            assert urlsplit(item.attrs.get('href', '')).path not in {base + entry['url'] for entry in history_entries.values()}, target
    checked += 1
print(f'PASS: homepage, Site Navigation, Resident Inventor index and nine histories resolve independent metadata; no history metadata leaked into {checked} unrelated HTML documents.')
assert 'Choose a tab' not in navigation_html
assert len(one(directory, 'ri-history-directory').all(lambda item: item.tag == 'a')) == 9
print('PASS: exact nested parity; 9 static histories / 16 sections / 89 nodes; 6 model nodes; original introduction, diagram and five disclosures; metadata, links and headings; exactly 17 registry destinations and single shared controls on every exhibit.')
