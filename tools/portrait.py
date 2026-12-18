#!/usr/bin/env python3
"""Use a new photo of you on the site.

    python3 tools/portrait.py ~/Pictures/me.jpg
    python3 tools/portrait.py me.jpg --focus 0.5,0.35   # where the face is (0-1 across, 0-1 down)
    python3 tools/portrait.py me.jpg --avatar-zoom 2.5  # crop the small round photo closer to your face

Makes the two images the site uses, with all metadata (including GPS) removed:
  assets/img/portrait.jpg + .webp   the About photo, 4:5, up to 960 x 1200
  assets/img/avatar.jpg + .webp     the small round photo in the co-author graph, 256 x 256
The old files are kept next to them as *-previous.* until the next run, so you
can switch back by renaming them.
"""
import argparse
import os
import shutil
import sys

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("portrait.py needs Pillow. Install it with:  python3 -m pip install Pillow")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "assets", "img")


def crop(im, ratio, fx, fy, zoom=1):
    """Largest crop with width/height = ratio (shrunk by zoom), centred on the focus point as far as the edges allow."""
    w, h = im.size
    if w / h > ratio:
        cw, ch = round(h * ratio), h
    else:
        cw, ch = w, round(w / ratio)
    cw, ch = round(cw / zoom), round(ch / zoom)
    left = min(max(0, round(fx * w - cw / 2)), w - cw)
    top = min(max(0, round(fy * h - ch / 2)), h - ch)
    return im.crop((left, top, left + cw, top + ch))


def save(im, name, size):
    im = im.resize(size, Image.LANCZOS) if im.size != size else im
    for ext in ("jpg", "webp"):
        path = os.path.join(IMG, name + "." + ext)
        if os.path.exists(path):
            shutil.copy2(path, os.path.join(IMG, name + "-previous." + ext))
        if ext == "jpg":
            im.save(path, "JPEG", quality=86, optimize=True, progressive=True)
        else:
            im.save(path, "WEBP", quality=82, method=6)
        print("  wrote", os.path.relpath(path, ROOT), "%d x %d" % im.size)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("photo", help="a JPG, PNG or WebP photo of you")
    ap.add_argument("--focus", default="0.5,0.4", help="face position as x,y fractions (default 0.5,0.4: centre, a little above the middle)")
    ap.add_argument("--avatar-zoom", type=float, default=1, help="crop the small round photo this many times closer, e.g. 2.5 if your face looks tiny in it (default 1: the whole photo)")
    a = ap.parse_args()
    try:
        fx, fy = (min(1, max(0, float(v))) for v in a.focus.split(","))
    except ValueError:
        sys.exit("--focus needs two numbers between 0 and 1, like 0.5,0.4")
    if a.avatar_zoom < 1:
        sys.exit("--avatar-zoom needs a number of 1 or more, like 2.5")

    im = Image.open(os.path.expanduser(a.photo))
    im = ImageOps.exif_transpose(im)  # phones store photos sideways plus a rotation flag
    if im.mode in ("RGBA", "LA", "PA") or "transparency" in im.info:
        # images saved from a web page can have see-through edges, which turn into dark lines
        im = im.convert("RGBA")
        box = im.getchannel("A").point(lambda v: 255 if v == 255 else 0).getbbox()
        if box:
            im = im.crop(box)
    im = im.convert("RGB")             # drops transparency and every bit of metadata
    print("Photo: %d x %d" % im.size)

    p = crop(im, 4 / 5, fx, fy)
    w = min(960, p.width)
    if p.width < 640:
        print("  note: the photo is small (%d px wide after cropping); it may look soft on sharp screens." % p.width)
    save(p, "portrait", (w, round(w * 5 / 4)))
    save(crop(im, 1, fx, fy, a.avatar_zoom), "avatar", (256, 256))
    print("Done. Update the photo's description (alt text) in index.html if the picture changed:")
    print('  search for  class="portrait"  and edit the alt="..." text below it.')


if __name__ == "__main__":
    main()
