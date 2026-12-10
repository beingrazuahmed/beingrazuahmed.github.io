#!/usr/bin/env python3
"""Build or validate the two owner-requested extracts from the exact ICPS book."""
from pathlib import Path
import argparse
import hashlib
import tempfile
import fitz

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "assets/academic/conferences/icps-2026/"
SOURCE = BASE / "abstract-books/ICPS_2026_Abstract_Book_FULL_Verified.pdf"
EXPECTED = "97c904c42c7ff8eff53056ecdd135d498c3d254b559f4a6ad191e3f8c830d616"
PAPERS = [(238, 522), (454, 527)]

def verify(original, path, paper, page):
    with fitz.open(path) as actual:
        assert len(actual) == 4, (paper, "page count")
        for index, number in enumerate([1, 2, 3, page]):
            p, q = original[number-1], actual[index]
            assert p.rect == q.rect and p.get_text() == q.get_text(), (paper, number, "geometry/text")
            assert p.get_pixmap(matrix=fitz.Matrix(1,1)).samples == q.get_pixmap(matrix=fitz.Matrix(1,1)).samples, (paper, number, "render parity")
        assert f"Paper ID: {paper}" in actual[3].get_text(), paper

def build(original, paper, page):
    with fitz.open() as out:
        for number in [1, 2, 3, page]:
            out.insert_pdf(original, from_page=number-1, to_page=number-1, links=False, annots=True)
        out.set_metadata({"title": f"ICPS 2026 Abstract Book — Paper {paper} proceedings extract", "subject": f"Original pages 1, 2, 3 and {page}; published conference abstract", "author": "", "creator": "", "producer": ""})
        return out.tobytes(garbage=4, deflate=True, no_new_id=True)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--write", action="store_true")
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    assert args.write != args.check, "choose --write or --check"
    assert hashlib.sha256(SOURCE.read_bytes()).hexdigest() == EXPECTED, "Unexpected source revision"
    with fitz.open(SOURCE) as original:
        assert len(original) == 730
        for paper, page in PAPERS:
            target = BASE / "proceedings" / f"icps-2026-paper-{paper}-proceedings.pdf"
            if args.write:
                data = build(original, paper, page)
                assert data == build(original, paper, page), "Non-reproducible extract"
                target.parent.mkdir(parents=True, exist_ok=True)
                with tempfile.NamedTemporaryFile(dir=target.parent, suffix=".pdf") as tmp:
                    tmp.write(data)
                    tmp.flush()
                    verify(original, tmp.name, paper, page)
                if not target.exists() or target.read_bytes() != data:
                    target.write_bytes(data)
            verify(original, target, paper, page)
            assert target.read_bytes() == build(original, paper, page), (paper, 'exact reproducible bytes')
            print(f"PASS: Paper {paper}: four pages 1, 2, 3, {page}; original text, geometry and pixels match; SHA-256 {hashlib.sha256(target.read_bytes()).hexdigest()}")

if __name__ == "__main__":
    main()
