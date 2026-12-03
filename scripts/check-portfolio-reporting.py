#!/usr/bin/env python3
"""Verify the portfolio's public reporting paths; never sends a report."""
from datetime import datetime, timedelta, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET

root = Path(__file__).resolve().parents[1]
site = "https://beingrazuahmed.github.io"
terms_url = site + "/terms.html"
mail = "mailto:razuahmed038@gmail.com"


class Page(HTMLParser):
    def __init__(self, name):
        super().__init__()
        self.ids = set()
        self.links = []
        self.forms = 0
        self.feed((root / name).read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if attrs.get("id"):
            assert attrs["id"] not in self.ids, "Duplicate ID"
            self.ids.add(attrs["id"])
        if tag == "a" and attrs.get("href"):
            self.links.append(attrs["href"])
        if tag == "form":
            self.forms += 1


txt = (root / ".well-known/security.txt").read_bytes().decode("utf-8")
fields = {}
for line in txt.splitlines():
    key, value = line.split(": ", 1)
    assert key not in fields and value == value.strip() and value
    fields[key] = value
assert fields["Canonical"] == site + "/.well-known/security.txt"
assert fields["Policy"] == terms_url + "#security-reporting"
assert fields["Contact"] == mail
assert fields["Preferred-Languages"] == "en"
assert fields["Expires"].endswith("Z")
expires = datetime.fromisoformat(fields["Expires"].replace("Z", "+00:00"))
now = datetime.now(timezone.utc)
assert now < expires < now + timedelta(days=366), "Refresh the reporting contact and expiry before release."
assert (root / ".nojekyll").exists()

page = Page("terms.html")
assert page.forms == 0, "This page must not collect reports."
assert {"portfolio-scope", "academic-corrections", "security-reporting"} <= page.ids
assert urlsplit(fields["Policy"]).fragment in page.ids
assert mail + "?subject=Portfolio%20correction" in page.links
assert mail + "?subject=Private%20portfolio%20security%20report" in page.links
assert ".well-known/security.txt" in page.links and "copyright.html#portfolio-copyright" in page.links
for name in ("copyright.html", "privacy.html"):
    links = Page(name).links
    assert "terms.html#academic-corrections" in links and "terms.html#security-reporting" in links

locs = [x.text for x in ET.parse(root / "sitemap.xml").iter() if x.tag.endswith("}loc")]
assert locs.count(terms_url) == 1
print("PASS: reporting sections, private contact, canonical security.txt, expiry and discoverability. No report sent.")
