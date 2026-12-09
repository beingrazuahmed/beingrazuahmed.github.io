"""Audit the reviewed public sitemap and public structured-data entry points."""
from pathlib import Path
from urllib.parse import urlsplit
from urllib.robotparser import RobotFileParser
from html.parser import HTMLParser
import json
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
SITE = 'https://beingrazuahmed.github.io'
NS = '{http://www.sitemaps.org/schemas/sitemap/0.9}'
EXCLUDED = {'404.html', 'dashboard.html', 'search.html', 'reading.html'}
STRUCTURED = {
    'documents/data-hub-v1.json': ('research-catalogue.html',),
    'documents/scholarly-metadata-v1.jsonld': ('research-catalogue.html',),
    'documents/research-evidence-graph-v1.json': ('research-evidence-graph.html',),
}


class HeadAndLinks(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.links = []
        self.refresh = False
        self.robots = []
        self.ids = set()
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'a':
            self.links.append(a.get('href'))
        if tag == 'meta':
            self.refresh |= a.get('http-equiv', '').casefold() == 'refresh'
            if a.get('name', '').casefold() in ['robots', 'googlebot']:
                self.robots.extend(a.get('content', '').lower().replace(',', ' ').split())
        if 'id' in a:
            self.ids.add(a['id'])


def main():
    robots = (ROOT / 'robots.txt').read_text(encoding='utf-8')
    rules = RobotFileParser()
    rules.parse(robots.splitlines())
    assert rules.site_maps() == [SITE + '/sitemap.xml']
    assert any(line.casefold() == 'user-agent: *' for line in robots.splitlines())
    sitemap = (ROOT / 'sitemap.xml').read_bytes()
    assert len(sitemap) <= 50 * 1024 * 1024
    root = ET.fromstring(sitemap)
    assert root.tag == NS + 'urlset'
    assert 0 < len(root) <= 50000
    urls = set()
    files = {}
    reading = []
    for entry in root:
        assert entry.tag == NS + 'url'
        locs = entry.findall(NS + 'loc')
        assert len(locs) == 1 and locs[0].text
        url = locs[0].text
        assert url not in urls, url
        urls.add(url)
        bits = urlsplit(url)
        assert bits.scheme == 'https' and bits.netloc == urlsplit(SITE).netloc
        assert not bits.fragment and bits.path.startswith('/') and not bits.path.startswith('//')
        assert rules.can_fetch('Googlebot', url) and rules.can_fetch('*', url), url
        route = bits.path.lstrip('/')
        assert route not in {'search.html', '404.html', 'dashboard.html', 'index.html'}, url
        if bits.query:
            assert route == 'reading.html', url
            reading.append(url)
        else:
            assert route != 'reading.html', url
            file = route + ('index.html' if bits.path.endswith('/') else '')
            assert file.endswith('.html') and '..' not in file.split('/'), url
            files[file] = url
            markup = HeadAndLinks((ROOT / file).read_text(encoding='utf-8'))
            assert not markup.refresh, (url, 'redirect in sitemap')
            assert not {'noindex', 'none'}.intersection(markup.robots), url

    # Exactly the explicitly public root pages plus the live BazarBondhu demo.
    # Deliberate exclusions are checked below, not silently added to the sitemap.
    expected = {p.name for p in ROOT.glob('*.html')}.difference(EXCLUDED)
    assert set(files) == expected | {'bazarbondhu-ai/index.html'}, (set(files)-expected, expected-set(files))
    for file in EXCLUDED - {'reading.html'}:
        markup = HeadAndLinks((ROOT / file).read_text(encoding='utf-8'))
        assert 'noindex' in markup.robots, file
        assert rules.can_fetch('Googlebot', SITE + '/' + file), 'must be crawlable to read noindex'
    assert not HeadAndLinks((ROOT / 'reading.html').read_text(encoding='utf-8')).robots, 'valid reading URLs share this HTML'

    data = {}
    for target, pages in STRUCTURED.items():
        assert SITE + '/' + target not in urls
        assert all(target in HeadAndLinks((ROOT / p).read_text(encoding='utf-8')).links for p in pages)
        data[target] = json.loads((ROOT / target).read_bytes())
    hub, metadata, evidence = data.values()
    assert len(hub['records']) == 5
    assert all(r['visibility'] == 'public' and r['rights']['allowedUse']=='reference_metadata' for r in hub['records'])
    work_ids = {n['@id'] for n in metadata['@graph'] if n['@id'].startswith('https://doi.org/')}
    graph_ids = {n['canonical'] for n in evidence['nodes'] if n.get('canonical','').startswith('https://doi.org/')}
    assert graph_ids == work_ids and len(work_ids) == 7
    assert {r['identifiers']['doi'] for r in hub['records'] if r['identifiers']['doi']}.issubset(
        {v.removeprefix('https://doi.org/') for v in graph_ids})
    node_ids = {n['id'] for n in evidence['nodes']}
    assert len(node_ids) == len(evidence['nodes'])
    for edge in evidence['edges']:
        assert edge['from'] in node_ids and edge['to'] in node_ids and edge['evidence']
    print(f'Phase 20.5: {len(files)} static route targets, {len(reading)} reading URLs, three preserved exclusions, and three consistent public data files.')


if __name__ == '__main__':
    main()
