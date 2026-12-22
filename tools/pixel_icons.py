#!/usr/bin/env python3
"""Draw the site's pixel-art icons (logo, page links, favicon).

Each icon is a 16x16 grid below. One character is one pixel; the
palette maps characters to colours ('.' is transparent). Run

    python3 tools/pixel_icons.py

to rewrite assets/img/icons/*.svg, favicon.svg, and the PNG favicons.
Edit a grid, run it again, and reload the page.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

PALETTE = {
    "K": "#26262c",  # outline
    "D": "#4a4a52",  # dark grey
    "g": "#8d8d96",  # grey
    "W": "#fbf8ef",  # off-white
    "w": "#dcebf3",  # glass
    "B": "#3e7fc1",  # text blue
    "b": "#8cbbe8",  # light blue
    "Y": "#dcae2e",  # image yellow
    "O": "#e5845a",  # video orange
    "T": "#5e8696",  # audio teal
    "P": "#b12d6c",  # accent pink
    "p": "#e58ab3",  # light pink
    "G": "#4fa35e",  # green
    "L": "#9bdca6",  # light green
    "S": "#f1c9a5",  # skin
    "H": "#3a2a22",  # hair
    "N": "#1c1e4a",  # floppy outline (navy)
    "F": "#5468e8",  # floppy body
    "f": "#8f9df2",  # floppy body highlight
    "m": "#d4d6e0",  # floppy shutter
    "M": "#a9acba",  # floppy shutter shade
}

ICONS = {
    # Logo: a blue floppy disk (metal shutter on top, paper label below).
    "logo": [
        "................",
        ".NNNNNNNNNNNN...",
        ".NfFNmmmWWNFFN..",
        ".NfFNmmmWWNFFFN.",
        ".NfFNmmmWWNFFFN.",
        ".NfFNMMMMMNFFFN.",
        ".NfFNNNNNNNFFFN.",
        ".NfFFFFFFFFFFFN.",
        ".NfNNNNNNNNNNFN.",
        ".NfNWWWWWWWWNFN.",
        ".NfNWWWWWWWWNFN.",
        ".NfNWWWWWWWWNFN.",
        ".NfNWWWWWWWWNFN.",
        ".NfNMMMMMMMMNFN.",
        ".NNNNNNNNNNNNNN.",
        "................",
    ],
    # About me: an ID card with a portrait.
    "home": [
        "................",
        "................",
        ".KKKKKKKKKKKKKK.",
        ".KBBBBBBBBBBBBK.",
        ".KBBBBBBBBBBBBK.",
        ".KWWWWWWWWWWWWK.",
        ".KWKKKKKWWWWWWK.",
        ".KWKHHHKWDDDDWK.",
        ".KWKSSSKWWWWWWK.",
        ".KWKSSSKWggggWK.",
        ".KWKPPPKWWWWWWK.",
        ".KWKKKKKWgggWWK.",
        ".KWWWWWWWWWWWWK.",
        ".KKKKKKKKKKKKKK.",
        "................",
        "................",
    ],
    # Projects: a lab flask with bubbling liquid.
    "projects": [
        "..........K.....",
        "........K..K....",
        ".....KKKKKK.....",
        "......KwwK......",
        "......KwwK......",
        "......KwwK......",
        ".....KwwwwK.....",
        "....KwwwwwwK....",
        "...KGGGGGGGGK...",
        "..KGGLGGGGGGGK..",
        "..KGGGGGGLGGGK..",
        ".KGGGGGGGGGGGGK.",
        ".KGLGGGGGGLGGGK.",
        ".KGGGGGGGGGGGGK.",
        "..KKKKKKKKKKKK..",
        "................",
    ],
    # Publications & Lab: a paper with a bar chart.
    "publications": [
        "................",
        "..KKKKKKKKK.....",
        "..KWWWWWWWKK....",
        "..KWDDDDWWKWK...",
        "..KWWWWWWWKKKK..",
        "..KWgggggWWWWK..",
        "..KWWWWWWWWWWK..",
        "..KWggggggggWK..",
        "..KWWWWWWWWWWK..",
        "..KWWWWWWWPPWK..",
        "..KWWWWOOWPPWK..",
        "..KWBBWOOWPPWK..",
        "..KWBBWOOWPPWK..",
        "..KWWWWWWWWWWK..",
        "..KKKKKKKKKKKK..",
        "................",
    ],
    # Travels: a globe.
    "travel": [
        "................",
        ".....KKKKKK.....",
        "...KKBBBBGGKK...",
        "..KBBBBBGGGGbK..",
        "..KGGBBBBGGBBK..",
        ".KGGGGBBBBBBBbK.",
        ".KGGGGBBBBBBBBK.",
        ".KBGGBBBBBGGBBK.",
        ".KBBBBBBBGGGGBK.",
        ".KBBBBBBBGGGGBK.",
        ".KBBBGBBBBGGBBK.",
        "..KBBGGBBBBBBK..",
        "..KBBBBBBBBBBK..",
        "...KKBBBBBBKK...",
        ".....KKKKKK.....",
        "................",
    ],
}


def runs(grid):
    """Yield (colour, x, y, width) for each horizontal run of one colour."""
    for y, row in enumerate(grid):
        assert len(row) == 16, (y, row)
        x = 0
        while x < 16:
            c = row[x]
            w = 1
            while x + w < 16 and row[x + w] == c:
                w += 1
            if c != ".":
                yield PALETTE[c], x, y, w
            x += w


def to_svg(grid, title=None):
    rects = "".join(
        f'<rect x="{x}" y="{y}" width="{w}" height="1" fill="{col}"/>'
        for col, x, y, w in runs(grid)
    )
    t = f"<title>{title}</title>" if title else ""
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" '
        f'width="16" height="16" shape-rendering="crispEdges">{t}{rects}</svg>\n'
    )


def to_png(grid, size, path, pad=0, bg=None):
    from PIL import Image

    scale = (size - 2 * pad) // 16
    off = (size - 16 * scale) // 2
    img = Image.new("RGBA", (size, size), bg or (0, 0, 0, 0))
    px = img.load()
    for col, x, y, w in runs(grid):
        rgb = tuple(int(col[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
        for xx in range(x * scale, (x + w) * scale):
            for yy in range(y * scale, (y + 1) * scale):
                px[off + xx, off + yy] = rgb
    img.save(path)


def main():
    out = ROOT / "assets" / "img" / "icons"
    out.mkdir(parents=True, exist_ok=True)
    for name, grid in ICONS.items():
        (out / f"{name}.svg").write_text(to_svg(grid))
    (ROOT / "favicon.svg").write_text(to_svg(ICONS["logo"]))
    try:
        to_png(ICONS["logo"], 32, ROOT / "assets/img/favicon-32.png")
        to_png(ICONS["logo"], 180, ROOT / "assets/img/apple-touch-icon.png",
               pad=10, bg=(248, 244, 230, 255))
    except ImportError:
        print("Pillow not installed: PNG favicons not updated")
    print("wrote", ", ".join(sorted(ICONS)))


if __name__ == "__main__":
    main()
