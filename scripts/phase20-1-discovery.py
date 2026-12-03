"""Validate canonical sitemap entries and protect the deliberate exclusions."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
HOST = 'beingrazuahmed.github.io'
ORIGIN = 'https://' + HOST
EVIDENCE = {'research-catalogue.html', 'research-relationships.html',
            'open-reproducibility.html', 'research-impact-trends.html'}
EXCLUDED = {'404.html', 'dashboard.html', 'search.html'}


class Metadata(HTMLParser):
    def __init__(self, file):
        super().__init__()
        self.title = []
        self.titles = 0
        self.descriptions = []
        self.canonicals = []
        self.noindex = False
        self.in_title = False
        self.feed(file.read_text(encoding='utf-8'))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        name = attrs.get('name', '').lower()
        content = attrs.get('content', '').strip()
        if tag == 'title':
            self.in_title = True
            self.titles += 1
        if tag == 'meta' and name == 'description':
            self.descriptions.append(content)
        if tag == 'meta' and name in ('robots', 'googlebot'):
            self.noindex |= bool({'noindex', 'none'}.intersection(
                content.lower().replace(',', ' ').split()))
        if tag == 'link' and 'canonical' in attrs.get('rel', '').lower().split():
            self.canonicals.append(attrs.get('href', ''))

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.title.append(data)


def main():
    root = ET.parse(ROOT / 'sitemap.xml').getroot()
    assert root.tag == '{http://www.sitemaps.org/schemas/sitemap/0.9}urlset'
    urls = [loc.text for loc in root.findall('{*}url/{*}loc')]
    assert urls and len(urls) == len(set(urls)), 'missing or duplicate URLs'
    assert {ORIGIN + '/' + page for page in EVIDENCE}.issubset(urls)
    robots = (ROOT / 'robots.txt').read_text(encoding='utf-8')
    assert [line.partition(':')[2].strip() for line in robots.splitlines()
            if line.lower().startswith('sitemap:')] == [ORIGIN + '/sitemap.xml']
    titles, descriptions = Counter(), Counter()
    reading = 0
    for url in urls:
        u = urlsplit(url)
        assert (u.scheme, u.netloc, u.fragment) == ('https', HOST, ''), url
        route = u.path.lstrip('/')
        assert route not in EXCLUDED and '..' not in route.split('/'), url
        if u.query:
            qs = parse_qs(u.query, strict_parsing=True)
            assert route == 'reading.html' and set(qs) == {'type', 'slug'}, url
            assert qs['type'] in (['blog'], ['note']) and len(qs['slug']) == 1, url
            reading += 1
            continue
        assert route != 'reading.html', url
        metadata = Metadata(ROOT / (route + 'index.html' if u.path.endswith('/') else route))
        title = ' '.join(''.join(metadata.title).split())
        assert metadata.titles == 1 and title and not metadata.noindex, url
        assert len(metadata.descriptions) == 1 and metadata.descriptions[0], url
        assert metadata.canonicals == [url], (url, metadata.canonicals)
        titles[title.casefold()] += 1
        descriptions[' '.join(metadata.descriptions[0].split()).casefold()] += 1
    assert all(n == 1 for n in titles.values()), titles
    assert all(n == 1 for n in descriptions.values()), descriptions
    for route in EXCLUDED:
        assert Metadata(ROOT / route).noindex, route
    print(f'Phase 20.1: {len(titles)} unique static titles, descriptions and canonicals; '
          f'{reading} reading URLs queued for rendered checks; three noindex routes preserved.')


if __name__ == '__main__':
    main()
