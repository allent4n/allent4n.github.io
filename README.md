# allent4n.github.io: Zusheng (Allen) Tan

Personal academic website, "Cover Story" design. Plain HTML, CSS and JavaScript with no build step.

## Branches

| Branch | What it holds |
|---|---|
| `cover-story` | This design. GitHub Pages publishes https://allent4n.github.io/ from here. |
| `master` | The previous design, kept as it was. |
| `academicpages-backup` | The original Academic Pages site. |

To go back to the previous design: **Settings → Pages → Branch → `master` → Save**.

## Where to edit

Edit on the `cover-story` branch. A change goes live a minute or two after it is committed.

| What | File |
|---|---|
| Introduction, **news**, research, awards, experience | `index.html` |
| Smart Toilet and AI for Kids text | `projects/index.html` |
| Lab text | `publications/index.html` |
| Publications, menus, email and profile links, summarization journey, class videos | `assets/js/data.js` |
| CV | `assets/cv/Zusheng-Tan-CV.pdf` |
| Colours, fonts, layout | `assets/css/design.css` |

News is written directly in `index.html`: copy an existing `<li class="news-item">…</li>` line to the top of the list and change the date and text. The `news` list in `data.js` is not shown in this design.

## Preview on your computer

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080.

Fonts (Source Serif 4, Barlow Condensed) are self-hosted under the SIL Open Font License; the licences are in `assets/fonts/`.
