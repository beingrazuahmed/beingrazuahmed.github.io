#!/usr/bin/env python3
"""Build dated, editable application documents and a matching PDF set."""
import json, pathlib, subprocess, zipfile, tempfile, re, hashlib
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.style import WD_STYLE_TYPE
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from pypdf import PdfReader
ROOT=pathlib.Path(__file__).resolve().parent.parent
DATA=json.loads(subprocess.check_output(["node",str(ROOT/"scripts/application-data.cjs")],cwd=ROOT))
OUT=ROOT/"documents"/"application-2026-11-30"; OUT.mkdir(parents=True,exist_ok=True)
FILES=[]
def shade(p,color):
    pp=p._p.get_or_add_pPr(); b=OxmlElement("w:pBdr"); bottom=OxmlElement("w:bottom")
    for k,v in {"val":"single","sz":"6","space":"4","color":color}.items():bottom.set(qn("w:"+k),v)
    b.append(bottom);pp.append(b)
def build(spec):
    ats=spec.get("ats",False)
    d=Document(); sec=d.sections[0]; sec.page_width=Inches(8.27);sec.page_height=Inches(11.69)
    sec.top_margin=Inches(.66);sec.bottom_margin=Inches(.65);sec.left_margin=Inches(.72);sec.right_margin=Inches(.72)
    normal=d.styles["Normal"];normal.font.name="Arial" if ats else "Times New Roman";normal.font.size=Pt(10 if ats else 11)
    normal.paragraph_format.space_after=Pt(4);normal.paragraph_format.line_spacing=1.08
    for name,size,col in [("Title",23,"163D58"),("Heading 1",13,"163D58"),("Heading 2",11,"163D58")]:
        st=d.styles[name];st.font.name=normal.font.name;st.font.size=Pt(size);st.font.bold=True;st.font.color.rgb=RGBColor.from_string(col)
        st.paragraph_format.space_before=Pt(9);st.paragraph_format.space_after=Pt(4);st.paragraph_format.keep_with_next=True
    d.core_properties.title=spec["title"];d.core_properties.author=DATA["name"];d.core_properties.subject="Public academic application portfolio"
    p=d.add_paragraph(DATA["name"],"Title");p.paragraph_format.space_after=Pt(2)
    p=d.add_paragraph();r=p.add_run(spec["title"]);r.bold=True;r.font.size=Pt(14)
    d.add_paragraph(spec["subtitle"])
    d.add_paragraph(DATA["email"]+" | "+DATA["origin"]+" | ORCID: 0009-0001-8646-1881")
    p=d.add_paragraph("Public record snapshot: "+DATA["date"]);p.runs[0].italic=True;shade(p,"A5B6C4")
    for block in spec["sections"]:
        if not block["items"]:continue
        d.add_heading(block["heading"],1)
        for i in block["items"]:
            p=d.add_paragraph()
            if i.get("title"):
                r=p.add_run(i["title"]);r.bold=True
                if i.get("text"):p.add_run("\n")
            if i.get("text"):p.add_run(i["text"])
            p.paragraph_format.widow_control=True
    fp=sec.footer.paragraphs[0];fp.alignment=WD_ALIGN_PARAGRAPH.RIGHT
    r=fp.add_run(DATA["name"]+" | "+spec["title"]+" | ");r.font.size=Pt(8)
    field=OxmlElement("w:fldSimple");field.set(qn("w:instr"),"PAGE");fp._p.append(field)
    stem="Md_Razu_Ahmed_"+spec["id"].replace("-","_")
    target=OUT/(stem+".docx");d.save(target);FILES.append(target)
    return target
docs=[build(s) for s in DATA["documents"]]
with tempfile.TemporaryDirectory() as prof:
    subprocess.run(["libreoffice","-env:UserInstallation=file://"+prof,"--headless","--convert-to","pdf","--outdir",str(OUT),*[str(x) for x in docs]],check=True,timeout=120)
for doc in docs:
    pdf=doc.with_suffix(".pdf");reader=PdfReader(pdf);text="\n".join(p.extract_text() or "" for p in reader.pages)
    assert len(reader.pages)>0 and DATA["name"] in text, pdf.name
    assert "Public record snapshot" in text and "2026" in text, pdf.name
    if "academic_cv" in pdf.name or "ats_resume" in pdf.name:
        assert "AI Navigator" in text and "Team SocioNova" in text, pdf.name
    print(pdf.name,len(reader.pages),"pages",len(text),"text characters")
    FILES.append(pdf)
bio=OUT/"professional-biography.txt";bio.write_text(DATA["bio"]+"\n\n"+DATA["record"]+"\n\nPublic record snapshot: "+DATA["date"]+"\n",encoding="utf-8");FILES.append(bio)
readme=OUT/"README.txt";readme.write_text("Academic application package — "+DATA["name"]+"\nPublic record snapshot: "+DATA["date"]+"\n\nChoose the academic CV for research and university roles, or tailor the ATS resume for a specific vacancy. The research statement is a general statement, not an institution-specific application. Published and accepted records are distinguished. Check source dates before submitting.\n"+DATA["origin"]+"\n",encoding="utf-8");FILES.append(readme)
bundle=OUT/"Md_Razu_Ahmed_Academic_Application_Package.zip"
with zipfile.ZipFile(bundle,"w",zipfile.ZIP_DEFLATED) as z:
    for f in sorted(FILES):z.write(f,f.name)
with zipfile.ZipFile(bundle) as z:assert z.testzip() is None
FILES.append(bundle)
manifest={"date":DATA["date"],"files":[{"name":f.name,"bytes":f.stat().st_size,"sha256":hashlib.sha256(f.read_bytes()).hexdigest()} for f in FILES]}
(OUT/"manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
