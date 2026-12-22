#!/usr/bin/env python3
"""Check the site after you edit it.

    python3 tools/check.py

Looks for the mistakes that most often break a page:
  - a typo in assets/js/data.js or travel/trips.js (a missing comma, quote or bracket)
  - a menu entry in data.js whose section id isn't on its page
  - two publications with the same id, or a figure file that doesn't exist
  - links and images on the pages that point at files that aren't there
  - files too big for GitHub (it warns over 50 MB and refuses over 100 MB)
Reading data.js needs Node.js (https://nodejs.org); without it those checks are skipped.
"""
import json
import os
import re
import shutil
import subprocess
import sys
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = ["index.html", "projects/index.html", "publications/index.html", "travel/index.html", "404.html"]
PRIVATE = {"My CV updated final.pdf"}  # kept out of git by .gitignore; never link it
problems, warnings = [], []


def rel(p):
    return os.path.relpath(p, ROOT)


def load_js(path, expr):
    """Run a data file in Node and return `expr` as JSON (or None if Node is missing)."""
    node = shutil.which("node") or shutil.which("nodejs")
    if not node:
        return None
    script = (
        "const vm=require('vm'),fs=require('fs');const ctx={window:{}};"
        "try{vm.runInNewContext(fs.readFileSync(process.argv[1],'utf8'),ctx,{filename:process.argv[1]});}"
        "catch(e){const m=String(e.stack||e).split('\\n');console.log(JSON.stringify({error:m.slice(0,5).join('\\n')}));process.exit(0);}"
        "const w=ctx.window;console.log(JSON.stringify({value:(" + expr + ")}));"
    )
    out = subprocess.run([node, "-e", script, path], capture_output=True, text=True)
    try:
        res = json.loads(out.stdout.strip().splitlines()[-1])
    except (ValueError, IndexError):
        problems.append("%s: could not be read (%s)" % (rel(path), (out.stderr or out.stdout).strip()[:300]))
        return {}
    if "error" in res:
        problems.append("%s has a typo, so the page can't load it:\n      %s" % (rel(path), res["error"].replace("\n", "\n      ")))
        return {}
    return res["value"]


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids, self.refs = set(), []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.add(a["id"])
        for k in ("href", "src", "srcset"):
            v = a.get(k)
            if v:
                for part in v.split(","):
                    self.refs.append((self.getpos()[0], part.strip().split(" ")[0]))


def local_target(page_dir, url):
    if re.match(r"^(https?:|mailto:|tel:|data:|javascript:|#|//)", url) or not url:
        return None
    path = url.split("#")[0].split("?")[0]
    if not path:
        return None
    full = os.path.normpath(os.path.join(ROOT, path.lstrip("/")) if path.startswith("/") else os.path.join(page_dir, path))
    if full.endswith(os.sep) or os.path.isdir(full):
        full = os.path.join(full, "index.html")
    return full


def main():
    print("Checking", ROOT)
    pages = {}
    for p in PAGES:
        full = os.path.join(ROOT, p)
        if not os.path.exists(full):
            continue
        pg = Page()
        pg.feed(open(full, encoding="utf-8").read())
        pages[p] = pg
        for line, url in pg.refs:
            t = local_target(os.path.dirname(full), url)
            if t is None:
                continue
            if os.path.basename(t) in PRIVATE:
                problems.append("%s line %d links your private CV (%s). Link assets/cv/Zusheng-Tan-CV.pdf instead." % (p, line, url))
            elif not os.path.exists(t):
                problems.append("%s line %d: %s doesn't exist" % (p, line, url))

    data = load_js(os.path.join(ROOT, "assets/js/data.js"),
                   "{nav:w.SITE.nav,pubs:w.SITE.publications.map(p=>({id:p.id,fig:p.figure&&p.figure.src,title:p.title})),"
                   "news:w.SITE.news.map(n=>n.pub||null),lessons:w.SITE.lessons.map(l=>l.id)}")
    if data is None:
        warnings.append("Node.js isn't installed, so data.js and trips.js weren't checked. Install it from https://nodejs.org to check them too.")
    elif data:
        for pg in data.get("nav") or []:
            html = os.path.join(pg.get("href", ""), "index.html")
            if html not in pages:
                problems.append("data.js nav: page \"%s\" points at %s, which doesn't exist" % (pg.get("label"), html))
                continue
            for s in pg.get("sections") or []:
                if s.get("id") not in pages[html].ids:
                    problems.append("data.js nav: \"%s\" looks for id=\"%s\" on %s, but there's no element with that id" % (s.get("label"), s.get("id"), html))
        seen = set()
        for p in data.get("pubs") or []:
            if p["id"] in seen:
                problems.append("data.js: two publications have the id \"%s\" (each needs its own)" % p["id"])
            seen.add(p["id"])
            if p.get("fig") and not os.path.exists(os.path.join(ROOT, p["fig"])):
                problems.append("data.js: the figure for \"%s\" (%s) doesn't exist" % (p["title"][:60], p["fig"]))
        for pid in data.get("news") or []:
            if pid and pid not in seen:
                problems.append("data.js news: an item links pub: \"%s\", but no publication has that id" % pid)
        for vid in data.get("lessons") or []:
            if not re.fullmatch(r"[A-Za-z0-9_-]{11}", vid or ""):
                problems.append("data.js lessons: \"%s\" doesn't look like a YouTube video id (11 letters, digits, - or _)" % vid)

    trips = os.path.join(ROOT, "travel/trips.js")
    if os.path.exists(trips) and data is not None:
        load_js(trips, "1")

    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d != ".git"]
        for f in filenames:
            path = os.path.join(dirpath, f)
            if f in PRIVATE:
                continue
            mb = os.path.getsize(path) / 1e6
            if mb > 100:
                problems.append("%s is %.0f MB; GitHub refuses files over 100 MB" % (rel(path), mb))
            elif mb > 50:
                warnings.append("%s is %.0f MB; GitHub warns about files over 50 MB" % (rel(path), mb))

    for w in warnings:
        print("  ! " + w)
    if problems:
        print("\nFound %d problem%s:" % (len(problems), "" if len(problems) == 1 else "s"))
        for p in problems:
            print("  ✗ " + p)
        sys.exit(1)
    print("  ✓ All good: %d pages, menus, publications and links checked." % len(pages))


if __name__ == "__main__":
    main()
