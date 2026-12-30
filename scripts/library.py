"""Import the four source folders. Run from the project root with Python 3 and pymupdf, pillow."""
import sys, os, re, json, shutil
from pathlib import Path
import pymupdf as pdf
from PIL import Image
pdf.TOOLS.mupdf_display_errors(False)
pdf.TOOLS.mupdf_display_warnings(False)
root=Path(sys.argv[1])
dest=Path("public")
def en(s):return s.translate(str.maketrans('০১২৩৪৫৬৭৮৯','0123456789'))
def info(p):
    parts=p.relative_to(root).parts
    sector=int(en(parts[0][:2]))
    name=p.stem.split(" - ")
    grade=0 if sector==1 else int(en(parts[1][:2]))
    year=2025 if sector==4 else 2026
    version='all'
    age=int(en(parts[1][0])) if grade==0 else None
    if sector==4:
        title=name[-1]
        num=23
        version="en" if title.isascii() else "bn"
    else:
        num=int(en(name[0]))
        title=name[1]
        if grade: version=['all','bn','en'][int(en(parts[2][:2]))-1]
    group=f'p{age}'+('s' if len(parts)>3 else 'a') if grade==0 else f'c{grade:02}'
    id=f'{group}-{num:02}-{version}'
    return dict(id=id,grade=grade,age=age,num=num,version=version,year=year,title=title)
def catalog(p,item):
    id=item['id']
    file=dest/'books'/(id+'.pdf')
    if not file.exists() or file.stat().st_size!=p.stat().st_size:
        shutil.copyfile(p,file)
    with pdf.open(file) as d:
        assert not d.needs_pass and d.page_count>0
        item.update(pages=d.page_count,size=file.stat().st_size)
        cover=dest/'covers'/(id+'.webp')
        if not cover.exists():
            page=d[0]
            pix=page.get_pixmap(matrix=pdf.Matrix(384/page.rect.width,384/page.rect.width),alpha=False)
            img=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
            if img.width>img.height*1.18 and item['grade']>0:
                img=img.crop((img.width//2,0,img.width,img.height))
            img.save(cover,quality=84)
        assert d[-1].rect.width>0
    return item
items=[]
for p in sorted(root.rglob('*.pdf')):
    if not en(p.relative_to(root).parts[0]).startswith(('01 -','02 -','03 -','04 -')):continue
    item=info(p)
    assert all(it["id"]!=item["id"] for it in items),p
    items.append(catalog(p,item))
    if len(items)%10==0:print(len(items),flush=True)
if len(sys.argv)>2:
    for h in json.loads(Path(sys.argv[2]).read_text(encoding='utf8')):
        items.append(catalog(Path(h.pop('path')),h))
items.sort(key=lambda i:(i['grade'],i['age'] or 0,i['num'],i['version']))
for i in items:
    match=next((j for j in items if i['grade'] and j['grade']==i['grade'] and i['num']==j['num'] and i['version']!=j['version']),None)
    if match:i['alias']=match['title']
Path('src/library.json').write_text(json.dumps(items,ensure_ascii=False,indent=1),encoding='utf8')
print(len(items),sum(i['pages'] for i in items))
