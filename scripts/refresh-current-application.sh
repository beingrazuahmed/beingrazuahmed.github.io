#!/usr/bin/env bash
# Identical read-only candidate and production document generation.
set -euo pipefail
cd "$(dirname "$0")/.."
node --check scripts/phase21-3-application-data.cjs
python scripts/phase21-3-build-application.py
node scripts/phase21-3-ats-page.cjs --write
node scripts/phase21-3-ats-page.cjs --check
node scripts/build-academic-cv.cjs
python - <<'PY'
from pathlib import Path
import json, subprocess, datetime, re
data=json.loads(subprocess.check_output(['node','scripts/phase21-3-application-data.cjs']))
day=datetime.datetime.strptime(data['date'],'%d %B %Y').date().isoformat()
folder=Path('documents/application-'+day)
assert len(json.loads((folder/'manifest.json').read_text())['files'])==4
cv=Path('cv.html')
s=cv.read_text()
s=re.sub(r'documents/application-\d{4}-\d{2}-\d{2}/(?=(?:academic-cv|ats-resume|manifest))',str(folder)+'/',s)
s=re.sub(r'(<article class="card application-file"><span class="badge">)\d{1,2} \w+ \d{4}(</span><h3>(?:Academic CV|Professional résumé)</h3>)',lambda m:m[1]+data['date']+m[2],s)
s=re.sub(r'<p id="application-current-note" class="cv-muted">.*?</p>','<p id="application-current-note" class="cv-muted">Current dated application files, generated from the public portfolio record and checked for content and evidence links.</p>',s,count=1)
assert f'href="{folder}/manifest.json"' in s
for name in ('academic-cv.pdf','academic-cv.docx','ats-resume.pdf','ats-resume.docx'):
    assert f'href="{folder}/{name}"' in s
cv.write_text(s)
Path('application-previews').mkdir(exist_ok=True)
for pdf in folder.glob('*.pdf'):
    subprocess.run(['pdftoppm','-scale-to','1200','-png',str(pdf),'application-previews/'+pdf.stem],check=True)
PY
python scripts/phase21-3-check-application.py
node scripts/phase21-3-ats-page.cjs --check
node scripts/portfolio.mjs check
git diff --check
# PDFs/DOCX are binary; never rewrite format-defined whitespace.
git check-attr diff text -- 'documents/Md. Razu Ahmed CV.pdf' | grep -Fx 'documents/Md. Razu Ahmed CV.pdf: diff: unset'
git check-attr diff text -- 'documents/Md. Razu Ahmed CV.pdf' | grep -Fx 'documents/Md. Razu Ahmed CV.pdf: text: unset'
git check-attr diff text -- documents/fixture.docx | grep -Fx 'documents/fixture.docx: diff: unset'
