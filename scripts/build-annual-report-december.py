#!/usr/bin/env python3
import json,pathlib,subprocess,tempfile,hashlib
from docx import Document
from docx.shared import Inches,Pt,RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from pypdf import PdfReader
ROOT=pathlib.Path(__file__).resolve().parent.parent
M=json.loads(subprocess.check_output(["node",str(ROOT/"scripts/annual-report-december-snapshot.cjs")],cwd=ROOT))
OUT=ROOT/"documents"/"annual-report-2026-12-03";OUT.mkdir(parents=True,exist_ok=True)
stem="Md_Razu_Ahmed_2026_YTD_Academic_Report_2026-12-03"
d=Document();sec=d.sections[0];sec.page_width=Inches(8.27);sec.page_height=Inches(11.69)
sec.top_margin=Inches(.7);sec.bottom_margin=Inches(.7);sec.left_margin=Inches(.72);sec.right_margin=Inches(.72)
for name,size,color in [("Normal",10.5,"253447"),("Title",30,"163D58"),("Heading 1",17,"163D58"),("Heading 2",12,"146B70")]:
    st=d.styles[name];st.font.name="Arial";st.font.size=Pt(size);st.font.color.rgb=RGBColor.from_string(color)
    st.paragraph_format.space_after=Pt(4);st.paragraph_format.line_spacing=1.1
    if name!="Normal":st.font.bold=True;st.paragraph_format.keep_with_next=True
d.core_properties.title="2026 Year-to-Date Academic Report";d.core_properties.author=M["name"];d.core_properties.subject="Public academic record through 3 December 2026"
def small(text):
    p=d.add_paragraph();r=p.add_run(text);r.font.size=Pt(9);r.font.color.rgb=RGBColor.from_string("536779");return p
def table(metrics):
    t=d.add_table(rows=0,cols=2);t.autofit=False;t.columns[0].width=Inches(5.4);t.columns[1].width=Inches(1.35)
    for i,(label,n) in enumerate(metrics):
        c=t.add_row().cells;c[0].text=label;c[1].text=str(n);c[1].paragraphs[0].alignment=WD_ALIGN_PARAGRAPH.RIGHT;c[1].paragraphs[0].runs[0].bold=True
        for cell in c:
            tcPr=cell._tc.get_or_add_tcPr();sh=OxmlElement("w:shd");sh.set(qn("w:fill"),"E7F1F3" if i%2==0 else "F4F7F9");tcPr.append(sh)
            cell.paragraphs[0].paragraph_format.space_after=Pt(4);cell.paragraphs[0].paragraph_format.space_before=Pt(5)
        trPr=t.rows[-1]._tr.get_or_add_trPr();no=OxmlElement("w:cantSplit");trPr.append(no)
small("RESEARCH  /  SCHOLARLY SERVICE  /  ACADEMIC DEVELOPMENT")
d.add_paragraph("2026 Year-to-Date\nAcademic Report","Title")
d.add_heading(M["name"],1);small("Statistician · Data Scientist · Researcher · Peer Reviewer")
small("Reporting snapshot: "+M["date"]+" | Not a final calendar-year report")
d.add_paragraph(M["scope"])
d.add_heading("2026 activity indicators",1);table(M["metrics"])
small("Review-count snapshot: "+M["reviewDate"]+". Upcoming accepted abstracts are not completed presentations.")
d.add_heading("Cumulative academic record",1);table(M["cumulative"])
small("All-years totals are separate from 2026 activity. See the linked portfolio for source records.")
d.add_page_break()
for i,g in enumerate(M["groups"],1):
    d.add_heading(f"{i:02d}  {g['title']}",1);small(g["note"]).paragraph_format.keep_with_next=True
    for r in g["rows"]:
        p=d.add_paragraph();p.paragraph_format.keep_with_next=True;p.add_run(r["title"]).bold=True
        p=d.add_paragraph(r["detail"]);p.paragraph_format.keep_with_next=bool(r["href"])
        if r["href"]:small(r["href"])
d.add_heading("Reporting boundaries",1)
d.add_paragraph("This report describes documented public records only. No confidential editorial information, manuscript identifiers, reviewer reports, private contact details or unrecorded achievements are included. Citation growth and indexing are not inferred from media coverage.")
small("Online report: https://beingrazuahmed.github.io/dashboard-live.html#annual-academic-report")
f=sec.footer.paragraphs[0];f.alignment=WD_ALIGN_PARAGRAPH.RIGHT;r=f.add_run(M["name"]+" | 2026 YTD Academic Report | ");r.font.size=Pt(8);field=OxmlElement("w:fldSimple");field.set(qn("w:instr"),"PAGE");f._p.append(field)
doc=OUT/(stem+".docx");d.save(doc)
with tempfile.TemporaryDirectory() as prof:
    subprocess.run(["soffice","-env:UserInstallation=file://"+prof,"--headless","--convert-to","pdf","--outdir",str(OUT),str(doc)],check=True,timeout=120)
pdf=doc.with_suffix(".pdf");reader=PdfReader(pdf);txt="\n".join(p.extract_text() or "" for p in reader.pages)
assert len(reader.pages)>=2 and M["name"] in txt and all(s in txt for s in ["58","3 December 2026","15.9","1,269","884 downloads","385 views"]) and "Upcoming / in progress" in txt
assert all(len((p.extract_text() or "").strip())>100 for p in reader.pages)
data=OUT/"report-data.json";data.write_text(json.dumps(M,ensure_ascii=False,indent=2)+"\n")
manifest={"date":M["date"],"sourceRevision":M["snapshotSourceRevision"],"pages":len(reader.pages),"files":[{"name":p.name,"bytes":p.stat().st_size,"sha256":hashlib.sha256(p.read_bytes()).hexdigest()} for p in [doc,pdf,data]]}
(OUT/"manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
print(json.dumps(manifest,indent=2))
