#!/usr/bin/env python3
"""Build public CV and résumé DOCX/PDF from the canonical application projection."""
from datetime import datetime
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from docx import Document
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.opc.constants import RELATIONSHIP_TYPE
from docx.shared import Inches, Pt, RGBColor

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads(subprocess.check_output(
    ['node', str(ROOT / 'scripts/phase21-3-application-data.cjs')], cwd=ROOT))
DAY = datetime.strptime(DATA['date'], '%d %B %Y').date()
OUT = ROOT / 'documents' / ('application-' + DAY.isoformat())
URL = re.compile(r'https://[^\s|<>]+')

def add_text(p, text):
    cursor = 0
    for m in URL.finditer(text):
        raw = m.group()
        url = raw.rstrip('.,;')
        if not url.startswith(('https://doi.org/', DATA['origin'], 'https://orcid.org/')):
            continue
        p.add_run(text[cursor:m.start()])
        link = OxmlElement('w:hyperlink')
        link.set(qn('r:id'), p.part.relate_to(url, RELATIONSHIP_TYPE.HYPERLINK, is_external=True))
        run = OxmlElement('w:r')
        pr = OxmlElement('w:rPr')
        style = OxmlElement('w:rStyle')
        style.set(qn('w:val'), 'Hyperlink')
        pr.append(style)
        run.append(pr)
        t = OxmlElement('w:t')
        t.text = url
        run.append(t)
        link.append(run)
        p._p.append(link)
        cursor = m.start() + len(url)
    p.add_run(text[cursor:])

def build_doc(spec):
    ats = spec.get('ats', False)
    doc = Document()
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Inches(8.27), Inches(11.69)
    sec.top_margin, sec.bottom_margin = Inches(.64), Inches(.62)
    sec.left_margin, sec.right_margin = Inches(.71), Inches(.71)
    normal = doc.styles['Normal']
    normal.font.name = 'Liberation Sans' if ats else 'Liberation Serif'
    normal.font.size = Pt(10 if ats else 11)
    normal.paragraph_format.space_after = Pt(4)
    normal.paragraph_format.line_spacing = 1.08
    for name, size in [('Title', 23), ('Heading 1', 13)]:
        style = doc.styles[name]
        style.font.name, style.font.size = normal.font.name, Pt(size)
        style.font.color.rgb = RGBColor.from_string('173B54')
        style.font.bold = True
        style.paragraph_format.space_before = Pt(8)
        style.paragraph_format.space_after = Pt(4)
        style.paragraph_format.keep_with_next = True
    if 'Hyperlink' not in doc.styles:
        link = doc.styles.add_style('Hyperlink', WD_STYLE_TYPE.CHARACTER)
        link.font.color.rgb, link.font.underline = RGBColor.from_string('174D72'), True
    doc.core_properties.title = spec['title']
    doc.core_properties.author = DATA['name']
    doc.core_properties.subject = 'Public academic application'
    doc.add_paragraph(DATA['name'], 'Title')
    doc.add_paragraph().add_run(spec['title']).bold = True
    doc.add_paragraph(spec['subtitle'])
    add_text(doc.add_paragraph(), DATA['email'] + ' | ' + DATA['orcid'])
    doc.add_paragraph('Public record snapshot: ' + DATA['date'])
    for section in spec['sections']:
        if not section['items']:
            continue
        doc.add_heading(section['heading'], 1)
        for item in section['items']:
            p = doc.add_paragraph()
            if item.get('title'):
                p.add_run(item['title']).bold = True
                if item.get('text'):
                    p.add_run(' — ')
            if item.get('text'):
                add_text(p, item['text'])
            p.paragraph_format.widow_control = True
    footer = sec.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    footer.add_run(DATA['name'] + ' | ').font.size = Pt(8)
    field = OxmlElement('w:fldSimple')
    field.set(qn('w:instr'), 'PAGE')
    footer._p.append(field)
    target = OUT / (spec['id'] + '.docx')
    doc.save(target)
    return target

if __name__ == '__main__':
    office = shutil.which('libreoffice') or shutil.which('soffice')
    if not office:
        raise SystemExit('A LibreOffice-compatible converter is required to build the PDF set.')
    OUT.mkdir(parents=True, exist_ok=True)
    editable = [build_doc(spec) for spec in DATA['documents']]
    with tempfile.TemporaryDirectory() as profile:
        subprocess.run([office, '-env:UserInstallation=file://' + profile, '--headless',
                        '--convert-to', 'pdf', '--outdir', str(OUT), *map(str, editable)],
                       check=True, timeout=120)
    files = [f for doc in editable for f in (doc, doc.with_suffix('.pdf'))]
    manifest = {'date': DATA['date'], 'scope': 'Public, general-purpose drafts for applicant review',
                'files': [{'name': f.name, 'bytes': f.stat().st_size,
                           'sha256': hashlib.sha256(f.read_bytes()).hexdigest()} for f in files]}
    (OUT / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
