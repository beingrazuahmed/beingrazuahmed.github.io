#!/usr/bin/env python3
"""Create delivery-sized derivatives without overwriting evidence originals."""
from pathlib import Path
from PIL import Image, ImageOps
import json, hashlib, re
root=Path(__file__).resolve().parent.parent
out=root/"assets"/"optimized";out.mkdir(exist_ok=True)
specs=[
 ("assets/profile/razu-portrait.jpg","razu-portrait-640.webp",640,82),
 ("assets/academic/field-survey/ai-job-market-field-survey-workflow.png","ai-employment-workflow-1000.webp",1000,88),
]
records=[]
for source,name,width,quality in specs:
    original=root/source
    with Image.open(original) as im:
        rgba=ImageOps.exif_transpose(im).convert("RGBA")
        image=Image.new("RGB",rgba.size,"white")
        image.paste(rgba,mask=rgba.getchannel("A"))
        image.thumbnail((width,1600),Image.Resampling.LANCZOS)
        dest=out/name
        image.save(dest,"WEBP",quality=quality,method=6)
    assert dest.stat().st_size<original.stat().st_size
    with Image.open(dest) as im:
        im.verify()
    records.append({"original":source,"derivative":str(dest.relative_to(root)),"originalBytes":original.stat().st_size,"optimizedBytes":dest.stat().st_size,"sha256":hashlib.sha256(dest.read_bytes()).hexdigest()})
app=root/"v2-app.js";s=app.read_text()
old="safeImg('assets/profile/razu-portrait.jpg','Md. Razu Ahmed','portrait hero-portrait')"
new="safeImg('assets/optimized/razu-portrait-640.webp','Md. Razu Ahmed','portrait hero-portrait')"
if old in s:
    assert s.count(old)==1
    s=s.replace(old,new)
else:
    assert new in s
old='<img src="\${esc(f.workflowAsset)}" alt="Workflow of the statistical field survey on attitudes toward AI and the job market" loading="lazy" decoding="async">'
# Use the actual template interpolation literal, not a Python escape.
old=old.replace("\\$","$")
new='<a href="\${esc(f.workflowAsset)}" target="_blank" rel="noopener noreferrer" aria-label="Open original field survey workflow"><img src="assets/optimized/ai-employment-workflow-1000.webp" alt="Workflow of the statistical field survey on attitudes toward AI and the job market" loading="lazy" decoding="async"></a>'.replace("\\$","$")
if old in s:
    assert s.count(old)==1
    s=s.replace(old,new)
else:
    # The site may temporarily use the original PNG to retain its transparency.
    fallback=new.replace("assets/optimized/ai-employment-workflow-1000.webp","assets/academic/field-survey/ai-job-market-field-survey-workflow.png")
    if fallback in s:
        s=s.replace(fallback,new)
    else:
        assert new in s
app.write_text(s)
for file in root.glob("*.html"):
    s=file.read_text()
    t=re.sub(r"(v2-app\.js\?v=)[\w-]+",r"\g<1>20261130-opt2",s)
    if file.name=="index.html" and 'rel="preload" as="image" href="assets/optimized/razu-portrait-640.webp"' not in t:
        t=t.replace("</head>",'<link rel="preload" as="image" href="assets/optimized/razu-portrait-640.webp" fetchpriority="high"></head>')
    if t!=s:file.write_text(t)
(out/"manifest.json").write_text(json.dumps(records,indent=2)+"\n")
print(json.dumps(records,indent=2))
