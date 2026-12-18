#!/usr/bin/env python3
"""Turn folders of travel photos and videos into the files of the Travel page.

    python3 tools/travel.py              # read ../travel-photos, update travel/
    python3 tools/travel.py --dry-run    # only show what it would do
    python3 tools/travel.py --source DIR --site DIR

Each folder in the photo folder (default: travel-photos next to the website
folder) is one trip, named like "2024-06 Kyoto, Japan"; the date is optional.
Photos become WebP files without any metadata, so no GPS positions are
published. Videos are copied, with the filming position removed. Then
travel/trips.js lists the trips for travel/index.html. An optional trip.txt in
a trip folder adds a title, a story, captions, the cover, highlights and
YouTube/Bilibili/Vimeo videos. The first run creates the photo folder with a
HOW-TO.txt that explains all this.

The photo folder is only read, never changed. Run the script again after
adding or removing photos: unchanged ones are skipped and removed ones are
deleted from travel/media/ too.
"""
import argparse
import codecs
import datetime
import errno
import functools
import hashlib
import io
import json
import os
import re
import shutil
import statistics
import sys
import unicodedata
import urllib.parse
import warnings

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("travel.py needs Pillow. Install it with:  python3 -m pip install Pillow")
try:
    from PIL import ImageCms
    SRGB = ImageCms.ImageCmsProfile(ImageCms.createProfile("sRGB"))
except Exception:  # Pillow without colour management: profiles are dropped as they are
    ImageCms = None
try:  # optional: lets Pillow read iPhone .heic photos
    from pillow_heif import register_heif_opener
    register_heif_opener()
    HEIF = True
except Exception:
    HEIF = False

# The "home" pin on the travel map. Change it here if home moves.
HOME = {"name": "Hong Kong", "lat": 22.3, "lng": 114.2}

TOOLS = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(TOOLS)
PLACES = os.path.join(TOOLS, "places.tsv")

HEIF_EXTS = {".heic", ".heif"}
PHOTO_EXTS = {".jpg", ".jpeg", ".png", ".webp"} | (HEIF_EXTS if HEIF else set())
VIDEO_EXTS = {".mp4", ".webm", ".m4v", ".mov"}
QUIET_EXTS = {".txt", ".md", ".json", ".xmp", ".aae", ".ini", ".db", ".url", ".lnk"}  # skipped silently
FULL_EDGE, FULL_QUALITY = 2000, 82
THUMB_EDGE, THUMB_QUALITY = 720, 78
MB = 1024 * 1024
VIDEO_WARN_SIZE, VIDEO_MAX_SIZE = 50 * MB, 95 * MB
SITE_WARN_SIZE = 800 * MB  # a GitHub Pages site may be at most 1 GB
KEYS = ("title", "place", "date", "map", "story", "cover", "highlights", "video")
# Only names like these are ever deleted from travel/media/<trip>/ (what this script writes).
OUTPUT_NAME = re.compile(r"[a-z0-9-]+(\.thumb)?\.webp|[a-z0-9-]+\.(mp4|webm|m4v|mov)|\..+\.tmp")
TRIP_ID = re.compile(r"[a-z0-9-]+")

Image.MAX_IMAGE_PIXELS = 300_000_000  # allow big panoramas (Pillow stops at about 180 MP)
warnings.simplefilter("ignore", Image.DecompressionBombWarning)

# More country names for the map pin lookup; tools/places.tsv has the official ones.
COUNTRY_ALIASES = {
    "USA": "USA", "US": "USA", "United States": "USA", "America": "USA",
    "UK": "GBR", "Britain": "GBR", "Great Britain": "GBR", "England": "GBR",
    "Scotland": "GBR", "Wales": "GBR", "Northern Ireland": "GBR",
    "UAE": "ARE", "Emirates": "ARE", "Korea": "KOR", "South Korea": "KOR",
    "Czechia": "CZE", "Czech Republic": "CZE", "Hong Kong": "HKG", "Hong Kong SAR": "HKG",
    "Macau": "MAC", "Macao": "MAC", "Macau SAR": "MAC", "Taiwan": "TWN",
    "Vietnam": "VNM", "Viet Nam": "VNM", "Türkiye": "TUR", "Turkey": "TUR",
    "Holland": "NLD", "Burma": "MMR", "Mainland China": "CHN", "PRC": "CHN",
    "Macedonia": "MKD", "Bosnia": "BIH", "Vatican City": "VAT",
}

HOW_TO = """\
HOW TO ADD TRIPS TO THE TRAVEL PAGE

Put each trip in its own folder in this folder, named with an optional date
and the place:

    2024-06 Kyoto, Japan/
    2023-12-24 Taipei, Taiwan/
    Paris, France/      (no date: the date of the earliest photo is used)
    _drafts/            (folders starting with _ or . are ignored)

The date can be 2024, 2024-06 or 2024-06-15. Write the place as "City, Country".
Photos: .jpg .jpeg .png .webp (for iPhone .heic photos, see the warning that
travel.py prints: it needs a one-time add-on, or export them as JPEG).
Videos: .mp4 .webm .m4v .mov, each under 50 MB (MP4 plays in every browser).
For bigger videos, upload them to YouTube or Bilibili and add the link to
trip.txt as a video: line.

trip.txt (optional) is a plain text file in a trip folder, for example:

    title: Ginkgo season
    place: Seoul, South Korea
    date: 2024-11
    map: 37.57, 126.98
    story: Two days of yellow streets and too much coffee.
    story: A second story line becomes a second paragraph.
    cover: IMG_2041.jpg
    highlights: IMG_2041.jpg, IMG_2077.jpg, IMG_2102.jpg
    video: https://www.youtube.com/watch?v=dQw4w9WgXcQ | Optional caption
    IMG_2041.jpg: The avenue at golden hour

Every line is optional, and lines starting with # are ignored.
  title, place, date  override the folder name; without a title, the place is used
  map                 latitude, longitude of the map pin (copy it from a map app);
                      without it, the pin comes from the photos' GPS or the place
  story               one paragraph per story: line
  cover, highlights   the photo shown first, then those shown right after it
  video               a YouTube, Bilibili or Vimeo link, then | and a caption
  IMG_2041.jpg: ...   a caption for that photo or video

Then, in a terminal:
    cd "{site}"
    python3 tools/travel.py      (add --dry-run to see first what it would do)
    python3 tools/serve.py       and open http://localhost:8080/travel/

Nothing in this folder is ever changed or published. The website only gets
resized copies without location data, and one map pin per trip rounded to
about 10 km. Run travel.py again after adding or removing photos.
"""

# ---------------------------------------------------------------- small helpers

FOLD = str.maketrans({"ß": "ss", "æ": "ae", "Æ": "AE", "ø": "o", "Ø": "O", "œ": "oe", "Œ": "OE",
                      "ł": "l", "Ł": "L", "đ": "d", "Đ": "D", "ð": "d", "þ": "th", "ı": "i"})


def ascii_fold(text):
    return unicodedata.normalize("NFKD", text.translate(FOLD)).encode("ascii", "ignore").decode()


def slug(text, limit=60):
    """'2024-06 Kyoto, Japan' -> '2024-06-kyoto-japan' (only a-z, 0-9 and -)."""
    s = re.sub(r"[^a-z0-9]+", "-", ascii_fold(text).lower()).strip("-")
    return s[:limit].rsplit("-", 1)[0] if len(s) > limit else s


def unique(base, used):
    name, n = base, 2
    while name in used:
        name, n = f"{base}-{n}", n + 1
    used.add(name)
    return name


def norm(text):
    """Loose form of a place name for matching: no case, accents or punctuation."""
    s = re.sub(r"['`.]", "", ascii_fold(text).casefold().replace("&", " and "))
    return " ".join(re.sub(r"[^a-z0-9]+", " ", s).split())


def listing(names, most=3):
    more = f" and {len(names) - most} more" if len(names) > most else ""
    return ", ".join(names[:most]) + more


def plural(n, word):
    return f"{n} {word}{'' if n == 1 else 's'}"


def inside(path, folder):
    path, folder = os.path.realpath(path), os.path.realpath(folder)
    return path == folder or path.startswith(folder.rstrip(os.sep) + os.sep)


def newer(path, than):
    return os.path.exists(path) and os.path.getmtime(path) > than


def parse_date(text):
    """'2024', '2024-6' or '2024-06-15' -> '2024', '2024-06', '2024-06-15'; else None."""
    m = re.fullmatch(r"(\d{4})(?:-(\d{1,2})(?:-(\d{1,2}))?)?", text.strip())
    if not m:
        return None
    y, mo, d = m.groups()
    try:
        datetime.date(int(y), int(mo or 1), int(d or 1))
    except ValueError:
        return None
    return "-".join([y] + [f"{int(v):02d}" for v in (mo, d) if v])


def split_folder(name):
    """'2024-06 Kyoto, Japan' -> ('2024-06', 'Kyoto, Japan', None).

    The third value is the text of a date that is not valid, e.g. '2024-13'.
    """
    m = re.match(r"((?:19|20)\d\d(?:-\d{1,2}){0,2})(?!\d|-\d)[\s_\-–—,.:]*(.*)$", name, re.S)
    if not m:
        return None, name.strip(), None
    date = parse_date(m.group(1))
    return date, m.group(2).strip() or name.strip(), None if date else m.group(1)


def parse_map(text):
    """'37.57, 126.98' or '37.57 N, 126.98 E' -> (37.57, 126.98); else None."""
    parts = re.findall(r"([-+]?\d+(?:\.\d+)?)\s*°?\s*([NSEWnsew]?)", text)
    if len(parts) != 2:
        return None
    (lat, ns), (lng, ew) = parts
    lat = -float(lat) if ns.upper() == "S" else float(lat)
    lng = -float(lng) if ew.upper() == "W" else float(lng)
    return (lat, lng) if abs(lat) <= 90 and abs(lng) <= 180 else None


def embed_src(url):
    """Turn a YouTube, Bilibili or Vimeo link into the address of its player."""
    url = url.strip()
    try:
        p = urllib.parse.urlsplit(url if "://" in url else "https://" + url)
        host = re.sub(r"^(www|m|music)\.", "", (p.hostname or "").lower())
    except ValueError:
        return None
    path, query = p.path.rstrip("/"), urllib.parse.parse_qs(p.query)
    youtube_id = r"([A-Za-z0-9_-]{11})"
    m = None
    if host == "youtu.be":
        m = re.fullmatch("/" + youtube_id, path)
    elif host in ("youtube.com", "youtube-nocookie.com"):
        if path == "/watch":
            m = re.fullmatch(youtube_id, query.get("v", [""])[0])
        else:
            m = re.fullmatch(r"/(?:shorts|embed|live|v)/" + youtube_id, path)
    if m:
        return f"https://www.youtube-nocookie.com/embed/{m.group(1)}"
    if host == "bilibili.com":
        m = re.match(r"/video/(BV[0-9A-Za-z]{10})", path)
        if m:
            return f"https://player.bilibili.com/player.html?bvid={m.group(1)}&autoplay=0"
    if host in ("vimeo.com", "player.vimeo.com"):
        m = re.fullmatch(r"(?:/video)?/(\d+)(?:/([0-9a-f]+))?", path)
        if m:
            secret = m.group(2) or query.get("h", [""])[0]  # unlisted videos need it
            return f"https://player.vimeo.com/video/{m.group(1)}" + (f"?h={secret}" if secret else "")
    return None


def read_text(path):
    """Read trip.txt -> (text, problem or None)."""
    with open(path, "rb") as f:
        data = f.read()
    try:
        if data[:2] in (codecs.BOM_UTF16_LE, codecs.BOM_UTF16_BE):
            return data.decode("utf-16"), None
        return data.decode("utf-8-sig"), None
    except UnicodeError:
        return (data.decode("utf-8", "replace"),
                "trip.txt is not saved as UTF-8, so some letters may look wrong; save it as UTF-8")


def read_trip_txt(path, files, warn):
    """Parse trip.txt. files: the names of all files in the trip folder."""
    info = {"story": [], "videos": [], "highlights": [], "captions": {}}
    text, problem = read_text(path)
    if problem:
        warn(problem)
    by_name, by_stem = {}, {}
    for f in files:
        by_name.setdefault(f.casefold(), f)
        by_stem.setdefault(os.path.splitext(f)[0].casefold(), []).append(f)
    for n, line in enumerate(re.split(r"\r\n|\r|\n", text), 1):  # not splitlines(): it also splits at U+2028
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        key, colon, value = line.partition(":")
        key, value = key.strip(), value.strip()
        k = key.casefold()
        if not colon or not k:
            warn(f"trip.txt line {n}: expected 'key: value', so this line is ignored: {line[:60]}")
        elif k in KEYS:
            if not value:
                continue
            if k == "story":
                info["story"].append(value)
            elif k == "video":
                info["videos"].append((value, n))
            elif k == "highlights":
                info["highlights"] += [(v.strip(), n) for v in value.split(",") if v.strip()]
            elif k == "cover":
                info["cover"] = (value, n)
            elif k == "date":
                if parse_date(value):
                    info["date"] = parse_date(value)
                else:
                    warn(f"trip.txt line {n}: the date '{value}' is not like 2024, 2024-06 or 2024-06-15; ignored")
            elif k == "map":
                if parse_map(value):
                    info["map"] = parse_map(value)
                else:
                    warn(f"trip.txt line {n}: map needs 'latitude, longitude', e.g. 'map: 37.57, 126.98'; ignored")
            else:
                info[k] = value
        elif k in by_name or len(by_stem.get(k, [])) == 1:
            if value:
                info["captions"][by_name[k] if k in by_name else by_stem[k][0]] = value
        elif k in by_stem:
            warn(f"trip.txt line {n}: '{key}' could be {listing(by_stem[k])}; write the whole file name")
        elif value.startswith("//"):
            warn(f"trip.txt line {n}: to show an online video, write 'video: {line}'")
        elif re.search(r"\.[a-z0-9]{2,5}$", k):
            warn(f"trip.txt line {n}: there is no file called '{key}' in this folder; caption ignored")
        else:
            warn(f"trip.txt line {n}: unknown key '{key}', ignored "
                 f"(keys are {', '.join(KEYS)}, or a file name followed by a caption)")
    return info


# ---------------------------------------------------------------- map pins

def load_places(path):
    """Read tools/places.tsv -> (country names, country rows, city rows) for find_place."""
    countries, labels, cities = {}, {}, {}
    with open(path, encoding="utf-8") as f:
        for line in f:
            cols = line.rstrip("\r\n").split("\t")
            if len(cols) != 6 or cols[0] not in ("country", "city"):
                continue  # comments and the header line
            kind, name, code, lat, lng, pop = cols
            try:
                row = (int(pop or 0), code, name, float(lat), float(lng))
            except ValueError:
                continue
            key = norm(name)
            if key and kind == "country":
                countries.setdefault(key, code)
                labels.setdefault(code, row)  # the first line of a country has its usual name
            elif key:
                cities.setdefault(key, []).append(row)
    for alias, code in COUNTRY_ALIASES.items():
        if code in labels:
            countries.setdefault(norm(alias), code)
    return countries, labels, cities


def find_place(place, places):
    """'Kyoto, Japan' -> (lat, lng, 'Kyoto, Japan', True); a country gives (..., False)."""
    countries, labels, cities = places

    def country(text):
        key = norm(text)
        return countries.get(key) or (countries.get(key[4:]) if key.startswith("the ") else None)

    def city(texts, code=None):
        for text in texts:
            rows = [r for r in cities.get(norm(text), []) if code in (None, r[1])]
            if rows:
                _, c, name, lat, lng = max(rows)  # the biggest place with that name
                where = labels[c][2] if c in labels else ""
                label = name if not where or norm(where) == norm(name) else f"{name}, {where}"
                return lat, lng, label, True
        return None

    def centre(code):
        _, _, name, lat, lng = labels[code]
        return lat, lng, name, False

    parts = [p.strip() for p in place.split(",") if p.strip()]
    if not parts:
        return None
    if len(parts) == 1:
        code = country(parts[0])
        return city(parts) or (centre(code) if code else None)
    head = parts[:-1]
    names = ([", ".join(head)] if len(head) > 1 else []) + head
    code = country(parts[-1])
    if code is None:  # e.g. 'New York, NY': the last part is not a country
        hit = city([", ".join(parts)] + names + parts[-1:])
        codes = [country(p) for p in parts if country(p)]
        return hit or (centre(codes[0]) if codes else None)
    hit = city(names, code)
    if hit:
        return hit
    inner = country(head[0])  # e.g. 'Hong Kong, China'
    if inner and inner != code:
        return city(head[:1], inner) or centre(inner)
    if len(norm(parts[-1])) == 2:  # e.g. 'San Francisco, CA': a US state, not Canada
        hit = city(names)
        if hit:
            return hit
    return centre(code)


# ---------------------------------------------------------------- photos

def parse_exif_time(raw):
    """'2024:06:03 09:15:00' -> '2024-06-03 09:15:00'; else None."""
    if isinstance(raw, bytes):
        raw = raw.decode("ascii", "ignore")
    if not isinstance(raw, str):
        return None
    m = re.match(r"\s*(\d{4})[:\-/.](\d\d)[:\-/.](\d\d)(?:[ T](\d\d):(\d\d):(\d\d))?", raw)
    if not m:
        return None
    y, mo, d, hh, mm, ss = m.groups()
    try:
        datetime.date(int(y), int(mo), int(d))
    except ValueError:
        return None
    return f"{y}-{mo}-{d} {hh or '00'}:{mm or '00'}:{ss or '00'}" if int(y) >= 1900 else None


def gps_degrees(value, ref):
    try:
        if isinstance(value, (tuple, list)):
            parts = [float(v[0]) / float(v[1]) if isinstance(v, tuple) else float(v) for v in value]
            deg = sum(p / 60 ** i for i, p in enumerate(parts[:3]))
        else:
            deg = float(value)
    except (TypeError, ValueError, ZeroDivisionError, IndexError):
        return None
    if deg != deg:  # not a number
        return None
    if isinstance(ref, bytes):
        ref = ref.decode("ascii", "ignore")
    return -deg if str(ref or "").strip("\0 ").upper()[:1] in ("S", "W") else deg


def exif_info(im):
    """Date taken ('YYYY-MM-DD HH:MM:SS') and GPS position (lat, lng) of a photo, or None."""
    try:
        exif = im.getexif()
    except Exception:
        return None, None
    when = gps = None
    try:
        sub = exif.get_ifd(0x8769)  # Exif IFD
    except Exception:
        sub = {}
    for raw in (sub.get(0x9003), exif.get(0x9003), exif.get(0x0132)):  # DateTimeOriginal, DateTime
        when = parse_exif_time(raw)
        if when:
            break
    try:
        g = exif.get_ifd(0x8825)  # GPS IFD
        lat, lng = gps_degrees(g.get(2), g.get(1)), gps_degrees(g.get(4), g.get(3))
        if lat is not None and lng is not None and abs(lat) <= 90 and abs(lng) <= 180 and (lat or lng):
            gps = (lat, lng)
    except Exception:
        pass
    return when, gps


def fit(im, edge):
    """Shrink so that the long edge is at most edge pixels; never enlarge."""
    w, h = im.size
    if max(w, h) <= edge:
        return im
    s = edge / max(w, h)
    return im.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS, reducing_gap=3.0)


def planned_size(im):
    """The size encode() would give, without decoding the photo (for --dry-run)."""
    w, h = im.size
    if im.getexif().get(0x0112) in (5, 6, 7, 8):
        w, h = h, w
    s = min(1.0, FULL_EDGE / max(w, h))
    return max(1, round(w * s)), max(1, round(h * s))


def plain_mode(im):
    """Palette, 16-bit and other unusual images -> RGB, or RGBA if transparent."""
    if im.mode in ("RGB", "RGBA", "CMYK", "L"):
        return im
    if im.mode.startswith("I"):  # 16-bit greyscale
        return im.convert("I").point(lambda v: v * (1 / 256)).convert("L")
    if im.mode in ("LA", "La", "PA", "RGBa") or "transparency" in im.info:
        return im.convert("RGBA")
    return im.convert("RGB")


def to_srgb(im, icc):
    """Convert from the photo's colour profile (e.g. iPhone Display P3) to standard sRGB."""
    if not (icc and ImageCms) or im.mode not in ("RGB", "RGBA", "CMYK", "L"):
        return im
    try:
        profile = ImageCms.ImageCmsProfile(io.BytesIO(icc))
        if im.mode != "CMYK" and "srgb" in (ImageCms.getProfileDescription(profile) or "").lower():
            return im
        alpha = im.getchannel("A") if im.mode == "RGBA" else None
        out = ImageCms.profileToProfile(im if alpha is None else im.convert("RGB"), profile, SRGB,
                                        outputMode="RGB")
        if alpha is not None:
            out.putalpha(alpha)
        return out
    except Exception:
        return im


def save_webp(im, path, quality):
    """Write a WebP without any metadata, via a temporary file so it is never half-written."""
    tmp = os.path.join(os.path.dirname(path), f".{os.path.basename(path)}.tmp")
    try:
        im.save(tmp, "WEBP", quality=quality, method=4)  # no exif/icc_profile/xmp passed
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def encode(im, full_path, thumb_path):
    """Write the full-size and thumbnail WebP files; returns the full size (w, h)."""
    if im.format == "JPEG":  # decode big JPEGs at a reduced scale, still twice the output size
        w, h = im.size
        s = min(1.0, 2 * FULL_EDGE / max(w, h))
        im.draft("RGB", (max(1, int(w * s)), max(1, int(h * s))))
    icc = im.info.get("icc_profile")
    try:
        im = ImageOps.exif_transpose(im)  # turn the pixels the way the camera was held
    except Exception:  # unreadable EXIF: keep the photo as it is stored
        im = im.copy()
    im = plain_mode(im)
    full = to_srgb(fit(im, FULL_EDGE), icc)
    if full.mode not in ("RGB", "RGBA"):
        full = full.convert("RGB")
    if full.mode == "RGBA" and full.getchannel("A").getextrema() == (255, 255):
        full = full.convert("RGB")
    full.info.clear()
    save_webp(full, full_path, FULL_QUALITY)
    save_webp(fit(full, THUMB_EDGE), thumb_path, THUMB_QUALITY)
    return full.size


def webp_size(path):
    try:
        with Image.open(path) as im:
            return im.size
    except Exception:
        return None


# ---------------------------------------------------------------- videos

XMP_UUID = bytes.fromhex("be7acfcb97a942e89c71999491e3afac")
ISO6709 = re.compile(rb"[+-]\d\d\.\d{3,}[+-]\d{3}\.\d{3,}")  # '+22.3080+114.1830'


def boxes(buf, start, end):
    """Yield (offset, type, header size, end) of the MP4 boxes in buf[start:end]."""
    pos = start
    while pos + 8 <= end:
        size, kind, hdr = int.from_bytes(buf[pos:pos + 4], "big"), bytes(buf[pos + 4:pos + 8]), 8
        if size == 1 and pos + 16 <= end:
            size, hdr = int.from_bytes(buf[pos + 8:pos + 16], "big"), 16
        elif size == 0:
            size = end - pos
        if size < hdr or pos + size > end:
            return
        yield pos, kind, hdr, pos + size
        pos += size


def blank(buf, pos, hdr, stop):
    """Turn a box into 'free' padding (players skip it) and zero its content."""
    buf[pos + 4:pos + 8] = b"free"
    buf[pos + hdr:stop] = bytes(stop - pos - hdr)


def blank_meta(buf, start, end):
    """Apple keeps the position in 'keys' + 'ilst' (com.apple.quicktime.location.*)."""
    keys, changed, found = {}, False, list(boxes(buf, start, end))
    for pos, kind, hdr, stop in found:
        if kind == b"keys":
            p, count = pos + hdr + 8, int.from_bytes(buf[pos + hdr + 4:pos + hdr + 8], "big")
            for i in range(1, count + 1):
                size = int.from_bytes(buf[p:p + 4], "big")
                if size < 8 or p + size > stop:
                    break
                keys[i] = bytes(buf[p + 8:p + size]).lower()
                p += size
    for pos, kind, hdr, stop in found:
        if kind == b"ilst":
            for ipos, ikind, ihdr, istop in list(boxes(buf, pos + hdr, stop)):
                if ikind == b"\xa9xyz" or b"location" in keys.get(int.from_bytes(ikind, "big"), b""):
                    blank(buf, ipos, ihdr, istop)
                    changed = True
        elif kind in (b"\xa9xyz", b"loci"):
            blank(buf, pos, hdr, stop)
            changed = True
    return changed


def blank_location(buf, start, end):
    """Blank the location boxes inside a 'moov' box (kept in memory as a bytearray)."""
    changed = False
    for pos, kind, hdr, stop in list(boxes(buf, start, end)):
        if kind in (b"\xa9xyz", b"loci") or (kind == b"XMP_" and b"GPSL" in buf[pos:stop]):
            blank(buf, pos, hdr, stop)
            changed = True
        elif kind in (b"moov", b"trak", b"udta"):
            changed |= blank_location(buf, pos + hdr, stop)
        elif kind == b"meta":  # the ISO kind has 4 more header bytes than Apple's
            body = pos + hdr + (4 if buf[pos + hdr:pos + hdr + 4] == b"\0\0\0\0" else 0)
            changed |= blank_meta(buf, body, stop)
    return changed


def strip_video_location(path):
    """Remove the filming position that phones store in MP4/MOV metadata, in place.

    The file keeps its size and layout, so it plays as before. Returns
    (removed, suspicious): whether a position was removed, and whether
    something like GPS data (e.g. a GoPro or drone GPS track) is still there.
    """
    removed = suspicious = False
    with open(path, "r+b") as f:
        end = f.seek(0, os.SEEK_END)
        pos = 0
        while pos + 8 <= end:
            f.seek(pos)
            head = f.read(16)
            size, kind, hdr = int.from_bytes(head[:4], "big"), head[4:8], 8
            if size == 1 and len(head) == 16:
                size, hdr = int.from_bytes(head[8:16], "big"), 16
            elif size == 0:
                size = end - pos
            if size < hdr or pos + size > end:
                break  # not (or no longer) an MP4/MOV box structure, e.g. WebM
            if (kind == b"moov" and size <= 256 * MB) or (kind == b"uuid" and size <= 16 * MB):
                f.seek(pos)
                box = bytearray(f.read(size))
                if kind == b"moov":
                    changed = blank_location(box, hdr, size)
                    suspicious |= bool(ISO6709.search(box)) or any(t in box for t in (b"gpmd", b"camm", b"djmd"))
                else:  # Adobe XMP metadata
                    changed = box[hdr:hdr + 16] == XMP_UUID and b"GPSL" in box
                    if changed:
                        blank(box, 0, hdr, size)
                if changed:
                    f.seek(pos)
                    f.write(box)
                    removed = True
            pos += size
    return removed, suspicious


# ---------------------------------------------------------------- one run

class Run:
    """Processes every trip folder and keeps the counts and warnings for the summary."""

    def __init__(self, site, source, dry_run):
        self.site, self.source, self.dry = site, source, dry_run
        self.travel = os.path.join(site, "travel")
        self.media = os.path.join(self.travel, "media")
        self.keep = set()  # output files still in use
        self.warnings = []
        self.places = None
        self.count = dict.fromkeys(("photos", "encoded", "videos", "copied", "stripped", "links", "deleted"), 0)
        self.js_status = ""

    def warn(self, where, message):
        self.warnings.append(f"{where}: {message}" if where else message)

    def lookup(self, place):
        if self.places is None:
            try:
                self.places = load_places(PLACES)
            except OSError:
                self.places = ({}, {}, {})
                self.warn("", f"{PLACES} is missing, so map pins can't be found from place names")
        return find_place(place, self.places)

    def main(self):
        print(f"Reading trips from {self.source}" + (" (dry run: nothing will be written)" if self.dry else ""))
        entries = sorted(os.scandir(self.source), key=lambda e: (e.name.casefold(), e.name))
        loose = [e.name for e in entries if e.is_file()
                 and os.path.splitext(e.name)[1].lower() in PHOTO_EXTS | HEIF_EXTS | VIDEO_EXTS]
        if loose:
            self.warn("", f"{plural(len(loose), 'file')} directly in {self.source} ({listing(loose)}) "
                          "ignored: put photos in a trip folder such as '2024-06 Kyoto, Japan'")
        folders = [e for e in entries if e.is_dir() and not e.name.startswith((".", "_"))]
        used, trips = set(), []
        ids = {e.name: unique(slug(e.name) or "trip-" + hashlib.sha1(e.name.encode()).hexdigest()[:8], used)
               for e in folders}
        for e in folders:
            trip = self.trip(e, ids[e.name])
            if trip:
                trips.append(trip)
        if not trips:
            print(f"\nNo trips with usable photos or videos in {self.source}, so travel/trips.js was not changed.")
            how_to = os.path.join(self.source, "HOW-TO.txt")
            print(f"See {how_to} for how to arrange the trips." if os.path.exists(how_to) else
                  "Put each trip in its own folder there, such as '2024-06 Kyoto, Japan', with its photos inside.")
            self.print_warnings()
            return
        trips.sort(key=lambda t: t["id"])
        dated = sorted((t for t in trips if "date" in t), key=lambda t: t["date"], reverse=True)
        trips = dated + [t for t in trips if "date" not in t]  # newest first, undated last
        self.write_js(trips)
        self.remove_stale()
        self.summary(trips)

    def trip(self, entry, trip_id):
        where = entry.name
        date, place, bad_date = split_folder(entry.name)
        if bad_date:
            self.warn(where, f"'{bad_date}' in the folder name is not a date like 2024, 2024-06 or 2024-06-15")
        try:
            items = sorted(os.scandir(entry.path), key=lambda e: (e.name.casefold(), e.name))
        except OSError as e:
            self.warn(where, f"could not open this folder ({e.strerror}); skipped")
            return None
        media, heics, others, subdirs, txt = [], [], [], [], None
        for e in items:
            ext = os.path.splitext(e.name)[1].lower()
            if e.name.startswith("."):
                continue
            elif e.is_dir():
                subdirs.append(e.name)
            elif e.name.casefold() in ("trip.txt", "trip.txt.txt"):
                txt = e.path
            elif ext in PHOTO_EXTS or ext in VIDEO_EXTS:
                media.append(e)
            elif ext in HEIF_EXTS:
                heics.append(e.name)
            elif ext not in QUIET_EXTS:
                others.append(e.name)
        if heics:
            self.warn(where, f"skipped {plural(len(heics), 'HEIC photo')} ({listing(heics)}): reading HEIC needs "
                             "an add-on. Install it once with  python3 -m pip install pillow-heif  and run this "
                             "again, or export the photos as JPEG")
        if others:
            self.warn(where, f"ignored {plural(len(others), 'file')} of other types ({listing(others)}); photos "
                             "must be .jpg .jpeg .png .webp and videos .mp4 .webm .m4v .mov")
        if subdirs:
            self.warn(where, f"ignored the subfolder(s) {listing(subdirs)}: only files directly in a trip "
                             "folder are used")
        if txt:
            info = read_trip_txt(txt, [e.name for e in items], functools.partial(self.warn, where))
        else:
            info = {"story": [], "videos": [], "highlights": [], "captions": {}}
        place = info.get("place") or place
        print(f"\n{entry.name}  ->  travel/media/{trip_id}/")

        local, names, skipped = [], set(), {h.casefold() for h in heics}
        for e in media:
            stem, ext = os.path.splitext(e.name)
            ext = ext.lower()
            kind = "video" if ext in VIDEO_EXTS else "photo"
            name = unique(slug(stem) or f"{kind}-{hashlib.sha1(e.name.encode()).hexdigest()[:8]}", names)
            item = (self.video if kind == "video" else self.photo)(e, trip_id, name, ext, where)
            if item is None:
                skipped.add(e.name.casefold())
                continue
            caption = info["captions"].get(e.name)
            if caption:
                item["data"]["caption"] = caption
            if item["when"] and kind == "photo":
                item["data"]["taken"] = item["when"][:10]
            local.append(item)
        movs = [it["file"] for it in local if it["file"].lower().endswith(".mov")]
        if movs:
            self.warn(where, f"{plural(len(movs), '.mov video')} ({listing(movs)}) may not play in every "
                             "browser; converting to MP4 (H.264) is safer")
        stems = {os.path.splitext(n)[0].casefold() for n in [e.name for e in media] + heics
                 if os.path.splitext(n)[1].lower() in PHOTO_EXTS | HEIF_EXTS}
        live = [it["file"] for it in local
                if it["data"]["type"] == "video" and os.path.splitext(it["file"])[0].casefold() in stems]
        if live:
            self.warn(where, f"{plural(len(live), 'video')} ({listing(live)}) {'has' if len(live) == 1 else 'have'} "
                             "the same name as a photo: probably the short clips of iPhone Live Photos. Move them "
                             "out of the trip folder if they should not be on the page")

        embeds = []
        for line, n in info["videos"]:
            link, _, caption = line.partition("|")
            src = embed_src(link)
            if not src:
                self.warn(where, f"trip.txt line {n}: '{link.strip()}' is not a YouTube, Bilibili "
                                 "(bilibili.com/video/BV...) or Vimeo link; skipped")
            elif all(x["data"]["src"] != src for x in embeds):
                data = {"type": "embed", "src": src}
                if caption.strip():
                    data["caption"] = caption.strip()
                embeds.append({"file": "", "when": None, "data": data})

        # Order: cover, highlights, the rest by date taken then file name, then online videos.
        local.sort(key=lambda it: (it["when"] is None, it["when"] or "", it["file"].casefold(), it["file"]))
        by_file = {it["file"].casefold(): it for it in local}
        by_stem = {}
        for it in local:
            by_stem.setdefault(os.path.splitext(it["file"])[0].casefold(), []).append(it)
        by_src = {it["data"]["src"]: it for it in embeds}

        def pick(ref, n, what):
            k = ref.casefold()
            if k in by_file or len(by_stem.get(k, [])) == 1:
                return by_file.get(k) or by_stem[k][0]
            src = embed_src(ref) if "/" in ref else None
            if src in by_src:
                return by_src[src]
            if k in skipped:
                self.warn(where, f"trip.txt line {n}: {what} '{ref}' was skipped (see above), so it is not used")
            elif src:
                self.warn(where, f"trip.txt line {n}: {what} '{ref}' is not one of the video: links")
            else:
                self.warn(where, f"trip.txt line {n}: {what} '{ref}' is not a photo or video in this folder")
            return None

        cover = pick(*info["cover"], "cover") if "cover" in info else None
        if cover is None:
            cover = next((it for it in local if it["data"]["type"] == "photo"), None)
        order = [cover] if cover else []
        for ref, n in info["highlights"]:
            it = pick(ref, n, "highlight")
            if it is not None and all(it is not x for x in order):
                order.append(it)
        seen = {id(x) for x in order}
        order += [it for it in local + embeds if id(it) not in seen]
        if not order:
            print("  left out: no usable photos or videos")
            self.warn(where, "no usable photos or videos, so this trip is left out")
            return None

        date = info.get("date") or date
        if not date and any(it["when"] for it in local):
            date = min(it["when"] for it in local if it["when"])[:7]
        pin, how = self.pin(info, local, place, where)
        trip = {"id": trip_id, "title": info.get("title") or place, "place": place}
        if date:
            trip["date"] = date
        if pin:
            trip["lat"], trip["lng"] = (round(v, 1) + 0.0 for v in pin)  # + 0.0 turns -0.0 into 0.0
        if info["story"]:
            trip["story"] = info["story"]
        trip["media"] = [it["data"] for it in order]

        photos = [it for it in local if it["data"]["type"] == "photo"]
        new = sum(1 for it in local if it["new"])
        parts = [plural(len(photos), "photo"), plural(len(local) - len(photos), "video"),
                 plural(len(embeds), "link")]
        state = f"{new} new" if not self.dry else f"{new} to do"
        pin_text = f"pin {trip['lat']}, {trip['lng']} from {how}" if pin else "no map pin"
        print(f"  {', '.join(parts)} ({state}); {pin_text}")
        self.count["links"] += len(embeds)
        return trip

    def pin(self, info, local, place, where):
        """The trip's map position and where it came from (it is rounded by the caller)."""
        if info.get("map"):
            return info["map"], "trip.txt"
        gps = [it["gps"] for it in local if it.get("gps")]
        if gps:
            return ((statistics.median(g[0] for g in gps), statistics.median(g[1] for g in gps)),
                    f"the GPS of {plural(len(gps), 'photo')}")
        hit = self.lookup(place)
        if hit is None:
            self.warn(where, f"no map pin: the photos have no GPS position and '{place}' is not in "
                             "tools/places.tsv. Add 'map: latitude, longitude' to trip.txt, or write the "
                             "place as 'City, Country'")
            return None, None
        lat, lng, label, is_city = hit
        if not is_city:
            self.warn(where, f"the map pin is the middle of {label}; for a better one, add "
                             "'map: latitude, longitude' to trip.txt")
        return (lat, lng), f"the place name ({label})"

    def photo(self, entry, trip_id, name, ext, where):
        folder = os.path.join(self.media, trip_id)
        full, thumb = os.path.join(folder, f"{name}.webp"), os.path.join(folder, f"{name}.thumb.webp")
        src_time = entry.stat().st_mtime
        try:
            with Image.open(entry.path) as im:
                when, gps = exif_info(im)
                size = webp_size(full) if newer(full, src_time) and newer(thumb, src_time) else None
                new = size is None
                if new and self.dry:
                    size = planned_size(im)
                    print(f"  would encode {entry.name}")
                elif new:
                    os.makedirs(folder, exist_ok=True)
                    size = encode(im, full, thumb)
                    print(f"  + {entry.name}")
        except Exception as e:
            if isinstance(e, OSError) and e.errno == errno.ENOSPC:
                raise  # disk full: stop the whole run
            self.warn(where, f"{entry.name}: could not read this photo ({e}); skipped")
            return None
        self.keep.update(os.path.realpath(p) for p in (full, thumb))
        self.count["photos"] += 1
        self.count["encoded"] += new
        rel = f"media/{trip_id}/{name}"
        data = {"type": "photo", "src": f"{rel}.webp", "thumb": f"{rel}.thumb.webp", "w": size[0], "h": size[1]}
        return {"file": entry.name, "when": when, "gps": gps, "new": new, "data": data}

    def video(self, entry, trip_id, name, ext, where):
        size = entry.stat().st_size
        if size > VIDEO_MAX_SIZE:
            self.warn(where, f"{entry.name} is {size / MB:.0f} MB, too big for GitHub, which blocks files over "
                             "100 MB; skipped. Compress it, or upload it to YouTube or Bilibili and add the "
                             "link to trip.txt as a 'video:' line")
            return None
        if size > VIDEO_WARN_SIZE:
            self.warn(where, f"{entry.name} is {size / MB:.0f} MB. GitHub warns about files over 50 MB and "
                             "blocks files over 100 MB; consider compressing it")
        folder = os.path.join(self.media, trip_id)
        out = os.path.join(folder, f"{name}{ext}")
        new = not newer(out, entry.stat().st_mtime)
        if new and self.dry:
            print(f"  would copy {entry.name}")
        elif new:
            os.makedirs(folder, exist_ok=True)
            if shutil.disk_usage(folder).free < size + 500 * MB:
                self.warn(where, f"{entry.name}: not enough free disk space to copy it; skipped")
                return None
            note = ""
            tmp = os.path.join(folder, f".{name}{ext}.tmp")
            try:
                shutil.copyfile(entry.path, tmp)  # a fresh copy, so it is newer than the original
                removed, suspicious = strip_video_location(tmp)
                os.replace(tmp, out)
            finally:
                if os.path.exists(tmp):
                    os.remove(tmp)
            if removed:
                self.count["stripped"] += 1
                note = " (removed the GPS position where it was filmed)"
            if suspicious:
                self.warn(where, f"{entry.name} may still contain GPS data (for example a GoPro or drone GPS "
                                 "track) that this script cannot remove; check it before publishing")
            print(f"  + {entry.name}{note}")
        self.keep.add(os.path.realpath(out))
        self.count["videos"] += 1
        self.count["copied"] += new
        return {"file": entry.name, "when": None, "gps": None, "new": new,
                "data": {"type": "video", "src": f"media/{trip_id}/{name}{ext}"}}

    def write_js(self, trips):
        path = os.path.join(self.travel, "trips.js")
        today = datetime.date.today().isoformat()
        data = {"version": 1, "generated": today, "placeholder": False, "home": HOME, "trips": trips}
        old = read_js(path)
        if isinstance(old, dict) and {**old, "generated": None} == {**data, "generated": None}:
            self.js_status = "travel/trips.js was already up to date"
            return
        if self.dry:
            self.js_status = f"would write travel/trips.js ({plural(len(trips), 'trip')})"
            return
        body = json.dumps(data, indent=2, ensure_ascii=False)
        body = body.replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
        text = (f"// Generated by tools/travel.py on {today}. Do not edit this file: change the trip\n"
                "// folders and their trip.txt files instead, then run tools/travel.py again.\n"
                f"window.TRAVEL = {body};\n")
        os.makedirs(self.travel, exist_ok=True)
        tmp = os.path.join(self.travel, ".trips.js.tmp")
        try:
            with open(tmp, "w", encoding="utf-8", newline="\n") as f:
                f.write(text)
            os.replace(tmp, path)
        finally:
            if os.path.exists(tmp):
                os.remove(tmp)
        self.js_status = f"wrote travel/trips.js ({plural(len(trips), 'trip')})"

    def remove_stale(self):
        """Delete outputs of photos, videos and trips that are gone from the photo folder.

        Only touches travel/media/<trip>/ and only file names that this script writes.
        """
        if not os.path.isdir(self.media):
            return
        root = os.path.realpath(self.media) + os.sep
        for d in sorted(os.scandir(self.media), key=lambda e: e.name):
            if not d.is_dir(follow_symlinks=False) or not TRIP_ID.fullmatch(d.name):
                continue
            for f in sorted(os.scandir(d.path), key=lambda e: e.name):
                path = os.path.realpath(f.path)
                if (f.is_file(follow_symlinks=False) and OUTPUT_NAME.fullmatch(f.name)
                        and path not in self.keep and path.startswith(root)):
                    self.count["deleted"] += 1
                    if self.dry:
                        print(f"would delete travel/media/{d.name}/{f.name}")
                    else:
                        os.remove(path)
            if not self.dry and not os.listdir(d.path):
                os.rmdir(d.path)

    def print_warnings(self):
        if self.warnings:
            print(f"\nWarnings ({len(self.warnings)}):")
            for w in self.warnings:
                print(f"  - {w}")

    def summary(self, trips):
        c, would, total = self.count, "would be " if self.dry else "", 0
        if not self.dry and os.path.isdir(self.media):
            total = sum(f.stat().st_size for d in os.scandir(self.media) if d.is_dir()
                        for f in os.scandir(d.path) if f.is_file())
            if total > SITE_WARN_SIZE:
                self.warn("", f"travel/media holds {total / MB:.0f} MB; GitHub Pages sites may be at most "
                              "1 GB, so consider fewer or smaller videos")
        print("\nSummary" + (" (dry run: nothing was written)" if self.dry else ""))
        print(f"  trips:   {len(trips)}")
        print(f"  photos:  {c['photos']} ({c['encoded']} {would}encoded, {c['photos'] - c['encoded']} unchanged)")
        stripped = f"; GPS position removed from {c['stripped']}" if c["stripped"] else ""
        print(f"  videos:  {c['videos']} ({c['copied']} {would}copied, {c['videos'] - c['copied']} unchanged"
              f"{stripped})")
        print(f"  links:   {c['links']}")
        if c["deleted"]:
            print(f"  removed: {plural(c['deleted'], 'old file')} {would}deleted from travel/media")
        if not self.dry:
            print(f"  size:    travel/media holds {total / MB:.1f} MB")
        print(f"  {self.js_status}")
        self.print_warnings()
        if self.dry:
            print("\nNext: run it again without --dry-run to make these changes.")
            return
        if not os.path.exists(os.path.join(self.travel, "index.html")):
            print("\nNote: travel/index.html does not exist yet, so no page shows these trips.")
        print("\nNext: python3 tools/serve.py, then open http://localhost:8080/travel/")


def read_js(path):
    """The data in an existing trips.js, or None."""
    try:
        with open(path, encoding="utf-8") as f:
            text = f.read()
        return json.loads(text[text.index("=", text.index("window.TRAVEL")) + 1:text.rindex(";")])
    except (OSError, ValueError):
        return None


def first_run(source, site, dry_run):
    """Create the photo folder with a HOW-TO.txt, without touching the website."""
    if dry_run:
        print(f"{source} does not exist. Without --dry-run, it would be created with a HOW-TO.txt inside.")
        return
    os.makedirs(source)
    with open(os.path.join(source, "HOW-TO.txt"), "w", encoding="utf-8") as f:
        f.write(HOW_TO.replace("{site}", site))
    print(f"Created the photo folder {source}")
    print("with a HOW-TO.txt inside. Put each trip in its own folder there, for example")
    print(f"    {os.path.join(source, '2024-06 Kyoto, Japan')}")
    print("then run this script again. The website was not changed.")


def main():
    parser = argparse.ArgumentParser(
        description="Turn trip folders of photos and videos into the website's Travel page files.")
    parser.add_argument("--source", metavar="DIR",
                        help="folder with one subfolder per trip (default: travel-photos next to the website folder)")
    parser.add_argument("--site", metavar="DIR", help="the website folder (default: the folder that holds tools/)")
    parser.add_argument("--dry-run", action="store_true", help="only show what would happen; change nothing")
    args = parser.parse_args()
    site = os.path.abspath(os.path.expanduser(args.site or ROOT))
    source = os.path.abspath(os.path.expanduser(args.source or os.path.join(os.path.dirname(site), "travel-photos")))
    if not os.path.isdir(site):
        sys.exit(f"The website folder {site} does not exist.")
    if inside(source, site):
        sys.exit(f"The photo folder {source} is inside the website folder, so the originals and their GPS "
                 f"positions would be published. Move it out of {site} first.")
    if inside(site, source):
        sys.exit(f"The website folder {site} is inside the photo folder {source}; keep them apart.")
    if not os.path.exists(source):
        return first_run(source, site, args.dry_run)
    if not os.path.isdir(source):
        sys.exit(f"{source} is a file, not a folder.")
    try:
        Run(site, source, args.dry_run).main()
    except KeyboardInterrupt:
        sys.exit("\nStopped. Nothing is broken; run the script again to finish.")
    except OSError as e:
        if e.errno == errno.ENOSPC:
            sys.exit("\nThe disk is full. Free some space, then run the script again.")
        raise


if __name__ == "__main__":
    main()
