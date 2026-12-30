"""Index public textbook PDFs from this repository. No network calls while parsing PDFs."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

REPO = "DirectioNSajib/boibela-nctb"
TAG = "books-2026"
BASE = f"https://github.com/{REPO}/releases/download/"
OUT = Path("catalog/books.json")
COVERS = OUT.parent / "covers"
BN = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")
GRADES = ["", "প্রথম", "দ্বিতীয়", "তৃতীয়", "চতুর্থ", "পঞ্চম", "ষষ্ঠ", "সপ্তম",
          "অষ্টম", "নবম", "দশম", "একাদশ", "দ্বাদশ"]
EDITIONS = {"bn":"bn", "bangla":"bn", "বাংলা":"bn", "en":"en", "english":"en",
            "ইংরেজি":"en", "all":"all", "both":"all", "উভয়":"all"}

def read(path):
    return Path(path).read_text(encoding="utf-8")

def write(path, value):
    Path(path).write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

def sha(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()

def metadata(filename):
    """Accept 6-bn-2027-Title, pre-school codes, class names or simply a title."""
    text = re.sub(r"(?i)\.pdf$", "", filename.strip()).replace("_"," ")
    text = " ".join(text.split()).strip()
    grade = age = year = None
    version = "any"
    norm = text.translate(BN).lower()
    match = re.match(r"^(?:(?:class|grade|ক্লাস|c)\s*[- ]?\s*)?(p[45]|[45]\+|0?[1-9]|1[012])(?:ম|য়|য়|র্থ|ষ্ঠ|শ)?(?:\s*শ্রেণ[িী])?(?:[\s.\-–]+|$)",norm)
    if match:
        token = match[1]
        if token.startswith("p") or token.endswith("+"):
            age, grade = int(token.strip("p+")), 0
        else:
            grade = int(token)
        text = text[match.end():]
        if grade in (9, 11):
            pair = re.match("^"+str(grade+1)+r"(?:\s*শ্রেণ[িী])?[\s.\-–]+",text.translate(BN))
            if pair:
                text = text[pair.end():]
    else:
        for g, label in enumerate(GRADES[1:],1):
            m = re.match("^"+label.replace("য়","(?:য়|য়)")+r"(?:[-–](?:দশম|দ্বাদশ))?\s*শ্রেণ[িী][\s.\-–]+",text)
            if m:
                grade, text = g, text[m.end():]
                break
    if grade in (10,12):
        grade -= 1
    # A period is common in release names, but keep punctuation inside titles.
    for _ in range(2):
        y = re.match(r"^(20\d\d)(?:[-–](\d{2})(?!\d))?[\s.\-–]+",text.translate(BN))
        v = re.match(r"^([^\s.\-–]+)[\s.\-–]+", text)
        if y and year is None:
            year = y[1] + ("–"+y[2] if y[2] else "")
            text = text[y.end():]
        elif v and v[1].lower() in EDITIONS and version == "any" and (
                v[1].lower() in ("bn","en","all","both") or re.search(r"[.\-–]",v[0])):
            version, text = EDITIONS[v[1].lower()], text[v.end():]
        else:
            break
    title = " ".join(re.sub(r"[-.]+", " ", text).split()).strip()
    return dict(title=(title or filename)[:240], grade=grade, age=age, version=version, year=year)

def gh(*args):
    return subprocess.check_output(["gh", *args], encoding="utf-8").strip()

def pages(endpoint):
    rows = json.loads(gh("api", f"repos/{REPO}/{endpoint}?per_page=100", "--paginate", "--slurp"))
    return [r for batch in rows for r in batch]

def releases():
    # GitHub may truncate nested asset lists, so paginate the assets separately.
    for rel in pages("releases"):
        if rel["draft"] or rel["prerelease"]:
            continue
        for a in pages("releases/"+str(rel["id"])+"/assets"):
            if a["state"] != "uploaded" or not a["name"].lower().endswith(".pdf"):
                continue
            url = a["browser_download_url"]
            if not url.startswith(BASE) or not urlsplit(url).path.lower().endswith(".pdf"):
                raise ValueError("Unexpected asset URL")
            yield dict(key="r"+str(a["id"]), name=a["label"] or a["name"], url=url,
                       size=a["size"], digest=(a.get("digest") or "").removeprefix("sha256:"),
                       changed=a["updated_at"], filename=a["name"])

def repo_files():
    names = subprocess.check_output(
        ["git","ls-files","-z","--","uploads","books",":(top,glob)*.[pP][dD][fF]"]).decode().split("\0")
    for name in names:
        p = Path(name)
        if p.suffix.lower()!=".pdf" or not p.is_file() or p.is_symlink() or not p.resolve().is_relative_to(Path.cwd()):
            continue
        digest = sha(p)
        yield dict(key="f"+digest, name=p.name, path=name, digest=digest,
                   size=p.stat().st_size, changed=gh_date(name))

def gh_date(name):
    return subprocess.check_output(["git","log","-1","--format=%cI","--",name],encoding="utf-8").strip()

def plan(work, live, uploads):
    original = json.loads(read("checksums.json"))
    existing = json.loads(read(OUT)) if OUT.is_file() else []
    indexed = {b["digest"]:b for b in existing}
    seen = set(original.values())
    tasks, keep = [], []
    # Mirrored assets are looked up by digest. Removing a folder entry stops listing it.
    mirrors = {a["digest"]:a for a in live if re.fullmatch(r"upload-[0-9a-f]{64}\.pdf",a["filename"])}
    sources = [a for a in live if a not in mirrors.values()]
    for f in uploads:
        mirror = mirrors.get(f["digest"])
        if mirror:
            f["url"] = mirror["url"]
        sources.append(f)
    for a in sources:
        digest = a["digest"]
        if digest and digest in seen:
            continue
        if not digest and a.get("filename") in original and a["url"] == BASE+TAG+"/"+a["filename"]:
            continue
        if digest:
            seen.add(digest)
        previous = indexed.get(digest)
        if previous and previous["asset"] == a.get("url") and (COVERS/(previous["id"]+".webp")).is_file():
            keep.append({**previous, **metadata(a["name"])})
        else:
            tasks.append(a)
    write(work/"plan.json",dict(tasks=tasks,keep=keep))
    return not OUT.is_file() or bool(tasks) or sorted(keep,key=lambda b:b["id"])!=sorted(existing,key=lambda b:b["id"])

def download(a, target):
    if a.get("path"):
        shutil.copyfile(a["path"],target)
    else:
        if not a["url"].startswith(BASE):
            raise ValueError("Only published project assets are allowed")
        with urlopen(Request(a["url"],headers={"User-Agent":"BoiBela/indexer"}),timeout=90) as r, target.open("wb") as f:
            shutil.copyfileobj(r, f)
    if target.stat().st_size!=a["size"]:
        raise ValueError("Incomplete PDF")
    digest=sha(target)
    if a["digest"] and a["digest"]!=digest:
        raise ValueError("Digest mismatch")
    return digest

def inspect_pdf(path, cover):
    import pymupdf
    from PIL import Image
    with pymupdf.open(path) as d:
        if not d.is_pdf or d.needs_pass or not len(d):
            raise ValueError("Expected a readable, unencrypted PDF")
        p=d[0]
        if min(p.rect.width,p.rect.height)<=0 or d[-1].rect.width<=0:
            raise ValueError("Invalid page size")
        scale=min(384/p.rect.width,600/p.rect.height)
        pix=p.get_pixmap(matrix=pymupdf.Matrix(scale,scale),alpha=False,colorspace=pymupdf.csRGB)
        Image.frombytes("RGB",(pix.width,pix.height),pix.samples).save(cover,format="WEBP",quality=84)
        return len(d)

def build(work):
    batch=json.loads(read(work/"plan.json"))
    items=batch["keep"]
    known=set(json.loads(read("checksums.json")).values()) | {b["digest"] for b in items}
    COVERS.mkdir(parents=True,exist_ok=True)
    mirrors=[]
    failures=[]
    for i,a in enumerate(batch["tasks"]):
        pdf=work/(str(i)+".pdf")
        try:
            digest=download(a,pdf)
            if digest in known:
                continue
            key="added-"+digest[:24]
            tmp=work/(key+".webp")
            count=inspect_pdf(pdf,tmp)
            dest=COVERS/tmp.name
            shutil.copyfile(tmp,dest)
            url=a.get("url")
            if not url:
                asset="upload-"+digest+".pdf"
                url=BASE+TAG+"/"+asset
                pdf.rename(work/asset)
                mirrors.append(asset)
            items.append(dict(id=key,**metadata(a["name"]),pages=count,size=a["size"],
                              digest=digest,asset=url,added=a["changed"]))
            known.add(digest)
            print("Indexed",key,count,"pages")
        except Exception as ex:
            failures.append(a["key"])
            print("Could not process",ascii(a["name"]),type(ex).__name__)
        finally:
            pdf.unlink(missing_ok=True)
    items.sort(key=lambda b:(b["added"],b["id"]),reverse=True)
    write(work/"result.json",dict(items=items,mirrors=mirrors,failures=failures))

def publish(work):
    result=json.loads(read(work/"result.json"))
    for name in result["mirrors"]:
        if not re.fullmatch(r"upload-[0-9a-f]{64}\.pdf",name):
            raise ValueError("Invalid generated asset")
        gh("release","upload",TAG,str(work/name),"--repo",REPO)
    OUT.parent.mkdir(parents=True,exist_ok=True)
    write(OUT,result["items"])
    print("Additional books:",len(result["items"]))
    if result["failures"]:
        print("::warning::Skipped unreadable files. Check the indexing log.")
        (work/"failed").touch()

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("command",choices=["plan","build","publish"])
    parser.add_argument("work",type=Path)
    args=parser.parse_args()
    args.work.mkdir(parents=True,exist_ok=True)
    if args.command=="plan":
        changed=plan(args.work,list(releases()),list(repo_files()))
        print("Catalogue update needed:",changed)
        if os.environ.get("GITHUB_OUTPUT"):
            with open(os.environ["GITHUB_OUTPUT"],"a") as f:
                print("changed="+str(changed).lower(),file=f)
    elif args.command=="build":
        build(args.work)
    else:
        publish(args.work)

if __name__=="__main__":
    main()
