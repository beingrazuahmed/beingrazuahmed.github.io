import hashlib
from datetime import datetime
import json
from pathlib import Path
import re
import subprocess
import zipfile
import xml.etree.ElementTree as ET
from pypdf import PdfReader

root = Path(__file__).resolve().parents[1]
data = json.loads(subprocess.check_output(
    ['node', str(root / 'scripts/phase21-3-application-data.cjs')], cwd=root))
directory = root / 'documents' / ('application-' + datetime.strptime(data['date'], '%d %B %Y').date().isoformat())
manifest = json.loads((directory / 'manifest.json').read_bytes())
assert manifest['date'] == data['date']
needed = set(data['dois']) | {data['orcid'], data['origin'] + 'research-focus.html',
                             data['origin'] + 'publications.html'}
assert len(needed) == len(data['dois']) + 3
assert {r['name'] for r in manifest['files']} == {
    'academic-cv.docx', 'academic-cv.pdf', 'ats-resume.docx', 'ats-resume.pdf'}
assert len(manifest['files']) == 4
record = re.search(r'\d+ completed invited peer reviews across \d+ journals', data['record'])[0]
# Check the entire canonical snapshot and journal classifications, not only reviews.
standing = [next(s for s in spec['sections'] if s['heading'] == 'Journal standing')
            for spec in data['documents']]
assert standing[0] == standing[1], 'CV and résumé journal standing differs'
standing_summary = standing[0]['items'][0]['text']
analytics_url = data['origin'] + 'dashboard-live.html#publication-intelligence'
needed.add(analytics_url)
current = (root / 'cv.html').read_text(encoding='utf-8')
online = (root / 'ats-resume.html').read_text(encoding='utf-8')
relative_dir = directory.relative_to(root).as_posix()
for entry in manifest['files']:
    assert f'href="{relative_dir}/{entry["name"]}"' in current, entry['name']
assert f'href="{relative_dir}/manifest.json"' in current
for label in [data['date'], data['record'], standing_summary, analytics_url]:
    assert label in online, ('ats-resume.html', label)

for entry in manifest['files']:
    f = directory / entry['name']
    raw = f.read_bytes()
    assert hashlib.sha256(raw).hexdigest() == entry['sha256'] and len(raw) == entry['bytes']
    if f.suffix == '.pdf':
        reader = PdfReader(f)
        assert not reader.is_encrypted
        assert 1 <= len(reader.pages) <= (7 if 'academic' in f.name else 4)
        text = ' '.join(' '.join(p.extract_text() or '' for p in reader.pages).split())
        urls = set()
        for page in reader.pages:
            for ref in page.get('/Annots', []):
                a = ref.get_object().get('/A', {})
                if a.get('/URI'):
                    assert a.get('/S') == '/URI'
                    urls.add(str(a['/URI']))
    else:
        with zipfile.ZipFile(f) as package:
            assert package.testzip() is None
            assert not any('vbaProject' in p or p.startswith('word/embeddings/') for p in package.namelist())
            body = ET.fromstring(package.read('word/document.xml'))
            text = ' '.join(' '.join(t.text or '' for t in body.findall('.//{*}t')).split())
            relationships = ET.fromstring(package.read('word/_rels/document.xml.rels'))
            urls = {r.get('Target') for r in relationships if r.get('Type','').endswith('/hyperlink')}
    assert needed.issubset(urls), (f.name, needed-urls)
    for label in [data['name'], data['date'], record, data['record'], standing_summary,
                  'Journal standing', 'Published journal articles',
                  'Published research dataset', 'Accepted / forthcoming (not yet published)']:
        assert label in text, (f.name, label)
    assert '50 completed invited manuscript reviews' not in text
    assert '55 completed invited peer reviews' not in text
    for label in ['Accepted conference abstracts (upcoming)', 'Presentation not yet delivered']:
        if any(s['heading']=='Accepted conference abstracts (upcoming)' for s in data['documents'][0]['sections']):
            assert label in text, (f.name, label)
print(f'Phase 21.3: four current downloads verified against {len(needed)} clickable evidence and identity URLs, dated facts, journal standing, online résumé and download-link parity, and exact checksums.')
