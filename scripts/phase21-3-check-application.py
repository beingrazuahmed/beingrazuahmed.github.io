import hashlib
from html import unescape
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
# Require the same conference summary in every generated format, using independent
# portfolio facts rather than accepting the document generator's count blindly.
snapshot = json.loads(subprocess.check_output(['node', '-e', """
const fs=require('node:fs'),vm=require('node:vm'),c={window:{}};
for(const f of ['data.js','extra-data.js','coursework-data.js','v2-data.js','research-intelligence.js'])vm.runInNewContext(fs.readFileSync(f,'utf8'),c);
process.stdout.write(JSON.stringify(c.window.MRA_INTELLIGENCE.snapshot()));
"""], cwd=root))
conference_summary = (f"{snapshot['contributions'] + snapshot['acceptedConferenceAbstracts']} conference contributions "
                      f"({snapshot['presentations']} personally delivered presentations; "
                      f"{snapshot['completedCoauthoredConferencePresentations']} completed co-authored oral contributions; "
                      f"{snapshot['acceptedConferenceAbstracts'] - snapshot['completedCoauthoredConferencePresentations']} accepted awaiting delivery)")
assert conference_summary in data['record'], 'Conference summary must reconcile all historical and ICPS records'
completed_sections = [next((s for s in spec['sections'] if s['heading']=='Completed co-authored conference presentations'), {'items':[]})
                      for spec in data['documents']]
assert completed_sections[0] == completed_sections[1]
assert len(completed_sections[0]['items']) == snapshot['completedCoauthoredConferencePresentations']
completed_items = completed_sections[0]['items']
for item in completed_items:
    assert 'Oral presentation completed on ' in item['text']
    needed.add(item['text'].rsplit(' · ',1)[-1])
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
for label in [data['date'], data['record'], standing_summary, analytics_url, conference_summary, *[item['title'] for item in completed_items]]:
    assert label in online, ('ats-resume.html', label)

# Verify each canonical output in its correct online section. The dataset and
# its companion journal article can share a title, but never a primary DOI.
ats = next(spec for spec in data['documents'] if spec['id'] == 'ats-resume')
publications = (root / 'publications.html').read_text(encoding='utf-8')
cards = re.findall(r'<article\b([^>]*)>([\s\S]*?)</article>', publications, re.I)
published_cards = [(attrs, body) for attrs, body in cards
                   if 'data-output-bucket="published"' in attrs]
doi_pattern = r'https://doi\.org/[^\s<>"\']+'
def links(fragment):
    return re.findall(r'href="(' + doi_pattern + ')"', fragment)

all_expected = set()
for heading, kind in [('Published journal articles', 'journal article'),
                      ('Published research dataset', 'dataset')]:
    spec = next(s for s in ats['sections'] if s['heading'] == heading)
    sections = re.findall(r'<section><h2>' + re.escape(heading) +
                          r'</h2>([\s\S]*?)</section>', online)
    assert len(sections) == 1, heading
    expected = []
    matching_cards = [body for attrs, body in published_cards
                      if f'data-output-kind="{kind}"' in attrs]
    for item in spec['items']:
        found = re.findall(doi_pattern, item['text'])
        assert len(found) == 1, (heading, item)
        doi = found[0]
        assert doi not in all_expected, ('duplicate primary DOI', doi)
        all_expected.add(doi)
        expected.append(doi)
        title = item['text'].split(' · ', 1)[0]
        matches = [body for body in matching_cards
                   if doi in links(body) and
                   any(unescape(h) == title for h in re.findall(r'<h3>([^<]+)</h3>', body))]
        assert len(matches) == 1, (heading, title, doi)
    assert links(sections[0]) == expected, ('online DOI sequence', heading)
    assert len(matching_cards) == len(expected), ('published card count', kind)
assert all_expected == set(data['dois']), 'incomplete canonical publication coverage'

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
    for item in completed_items:
        assert ' '.join(item['title'].split()) in text, (f.name, item['title'])
        assert ' '.join(item['text'].split(' · ')[-2].split()) in text, (f.name, item['text'])
    assert conference_summary in text, (f.name, 'conference summary')
    assert '50 completed invited manuscript reviews' not in text
    assert '55 completed invited peer reviews' not in text
    for label in ['Accepted conference abstracts (upcoming)', 'Presentation not yet delivered']:
        if any(s['heading']=='Accepted conference abstracts (upcoming)' for s in data['documents'][0]['sections']):
            assert label in text, (f.name, label)
print(f'Phase 21.3: four current downloads verified against {len(needed)} clickable evidence and identity URLs, dated facts, journal standing, complete publication-card, online résumé and download-link parity, and exact checksums.')
