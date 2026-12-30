import json
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import pymupdf
from PIL import Image
import sync


class BookImportTests(unittest.TestCase):
    def test_names(self):
        self.assertEqual(sync.metadata("৬-bn-২০২৭-গণিত.pdf"),dict(grade=6,age=None,year="2027",version="bn",title="গণিত"))
        self.assertEqual(sync.metadata("class-10-en-2028-Physics.pdf")["grade"],9)
        self.assertEqual(sync.metadata("c11-12-en-2026-27-ICT.pdf")["year"],"2026–27")
        self.assertEqual(sync.metadata("p5-all-আমার বই.pdf")["age"],5)
        self.assertEqual(sync.metadata("পঞ্চম শ্রেণি - বিজ্ঞান.pdf")["grade"],5)
        self.assertEqual(sync.metadata("English for Today.pdf")["title"],"English for Today")
        self.assertIsNone(sync.metadata("Stories.pdf")["grade"])

    def test_folder_upload(self):
        # The fixture stays in a temp directory. The upload command is intercepted.
        original=Path.cwd()
        with tempfile.TemporaryDirectory() as tmp:
            try:
                root=Path(tmp)
                os.chdir(root)
                self.run_import(root)
            finally:
                os.chdir(original)

    def run_import(self,root):
        work=root/"work"
        work.mkdir()
        sync.OUT.parent.mkdir()
        sync.write(sync.OUT,[])
        sync.write("checksums.json",{})
        file=root/"6-bn-2027-গণিত.pdf"
        with pymupdf.open() as doc:
            doc.new_page().insert_text((35,100),"BoiBela test")
            doc.new_page()
            doc.save(file)
        source=dict(key="demo",name=file.name,path=str(file),digest=sync.sha(file),
                    size=file.stat().st_size,changed="2026-12-01T00:00:00Z")
        self.assertTrue(sync.plan(work,[],[source,source]))
        sync.build(work)
        with patch("sync.gh") as upload:
            sync.publish(work)
            upload.assert_called_once()
        values=json.loads(sync.read(sync.OUT))
        self.assertEqual(len(values),1)
        row=values[0]
        self.assertEqual(row["pages"],2)
        self.assertEqual(row["title"],"গণিত")
        with Image.open(sync.COVERS/(row["id"]+".webp")) as cover:
            self.assertGreater(cover.width,0)
        asset={**source,"url":row["asset"],"filename":row["asset"].split("/")[-1]}
        self.assertFalse(sync.plan(work,[asset],[source]))
        # A new release upload can also be read without a copy in the Git tree.
        fresh={**asset,"filename":"6-en-2027-Math.pdf","name":"6-en-2027-Math.pdf",
               "url":sync.BASE+"books-2027/6-en-2027-Math.pdf"}
        del fresh["path"]
        self.assertTrue(sync.plan(work,[fresh],[]))
        with patch("sync.urlopen",side_effect=lambda *args,**kw:file.open("rb")):
            sync.build(work)
        with patch("sync.gh") as upload:
            sync.publish(work)
            upload.assert_not_called()
        self.assertFalse(sync.plan(work,[fresh],[]))
        self.assertEqual(json.loads(sync.read(sync.OUT))[0]["version"],"en")
        bad=root/"bad.pdf"
        bad.write_bytes(b"not a pdf")
        invalid={**source,"name":bad.name,"path":str(bad),"digest":sync.sha(bad),"size":bad.stat().st_size}
        self.assertTrue(sync.plan(work,[fresh],[invalid]))
        sync.build(work)
        result=json.loads(sync.read(work/"result.json"))
        self.assertTrue(result["failures"])
        self.assertEqual(len(result["items"]),1)

if __name__=="__main__":
    unittest.main()
