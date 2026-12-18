# allent4n.github.io: Zusheng (Allen) Tan

Personal academic website: plain HTML, CSS and JavaScript, with no build step, no frameworks and no trackers. It runs on GitHub Pages as it is.

This README is the guide to keeping the site up to date. Each task below says which file to open and what to change, step by step.

**Contents**

1. [The basics: edit, preview, check](#1-the-basics-edit-preview-check)
2. [Where everything lives](#2-where-everything-lives)
3. [Menus](#3-menus)
4. [Main page](#4-main-page)
5. [Projects page](#5-projects-page)
6. [Travels page: add photos and videos](#6-travels-page-add-photos-and-videos)
7. [Publish on GitHub Pages](#7-publish-on-github-pages)
8. [Troubleshooting](#8-troubleshooting)
9. [What's on the site](#9-whats-on-the-site)
10. [Notes](#10-notes)

---

## 1. The basics: edit, preview, check

**Edit.** Open the `Website` folder in a text editor such as VS Code. Every page is a plain text file. Save files as UTF-8, which is the default in VS Code.

**Preview.** In a terminal:

```bash
cd ~/Documents/Website
python3 tools/serve.py
```

It prints two addresses. Open `http://localhost:8080` on this computer, or the other address (`http://192.168.x.x:8080`) on a phone connected to the same Wi-Fi. After each edit, save the file and reload the page. Press `Ctrl+C` in the terminal to stop the preview.

**Check.** Before publishing, run:

```bash
python3 tools/check.py
```

It finds the mistakes that most often break a page: a missing comma or quote in `data.js`, a menu entry pointing at a section that doesn't exist, a link to a missing file, or a file too big for GitHub. If something is wrong, it names the file and line. It should end with `✓ All good`.

**Full text only.** The site used to have a TL;DR / Summary / Full dial; it now always shows the full text. Older text marked `data-l="1"` or `data-l="2"` stays hidden, so don't add new text with those markers. Just write plain paragraphs. Publication abstracts are folded by default; visitors click **Abstract** to open one.

---

## 2. Where everything lives

| What | File |
|---|---|
| Menus: the sidebar (pages and "On this page") and the phone menu | `assets/js/data.js` → `nav` |
| Name, email, profile links, the "Last updated" date | `assets/js/data.js` → `profile` |
| Publications (abstracts, BibTeX, figures) | `assets/js/data.js` → `publications` |
| News | `assets/js/data.js` → `news` |
| The summarization journey (CMT-Sum → LENS) | `assets/js/data.js` → `journey` |
| AI for Kids class videos | `assets/js/data.js` → `lessons` |
| Bio, contact, "What I'm doing now", research threads, experience, education, teaching, awards & service, open source | `index.html` |
| Your photo | `assets/img/portrait.*` and `assets/img/avatar.*` (use `tools/portrait.py`) |
| CV (PDF) | `assets/cv/Zusheng-Tan-CV.pdf` |
| Projects page text | `projects/index.html` |
| Smart Toilet simulator · the five games | `assets/js/toilet.js` · `assets/js/arcade.js` |
| Travel photos and videos (page hidden for now, see [section 6](#6-travels-page-add-photos-and-videos)) | your trip folders in `~/Documents/travel-photos/`, then `python3 tools/travel.py` |
| Travels page title and intro | `travel/index.html` |
| Colours, fonts, sidebar and column width | `assets/css/main.css` (the variables at the top) |

`data.js` is JavaScript, so its text sits inside quotes and items are separated by commas. If a page suddenly shows empty sections after you edit it, a comma or quote is missing. `python3 tools/check.py` shows where.

---

## 3. Menus

The layout follows a "digital garden" style: on a computer, a sidebar on the left holds your name, a one-line intro, the menus and your profile icons; on a phone, a bar at the top has a ☰ button that opens the same menus.

- **Pages**: **About me** (the main page) and **Projects**. Each opens its own page.
- **On this page**: the sections of the page you are on, listed in the sidebar. Selecting one scrolls to it, and the list marks the section you are reading.

The one-line intro and the profile icons are written in each page's HTML, in the `<aside class="sidebar">` block (`index.html`, `projects/index.html`, `travel/index.html`). Change them in all three.

All of this is built from one list, `nav`, near the top of `assets/js/data.js`:

```js
nav: [
  { page: "home", label: "About me", href: "", icon: "home", sections: [
    { id: "about", label: "About" },
    { id: "contact", label: "Contact" },
    …
  ] },
  { page: "projects", label: "Projects", href: "projects/", icon: "projects", sections: [
    { id: "smart-toilet", label: "Smart Toilet" },
    { id: "wcSim", label: "Simulator", sub: true },
    …
  ] },
  …
]
```

- **Rename an item:** change its `label`.
- **Reorder sections:** move the lines. Keep them in the order the sections appear on the page.
- **Add a section:** give the section on the page an `id` and an `<h2>` heading, for example `<section class="page-section" id="talks"><h2>Talks</h2> …</section>`, then add `{ id: "talks", label: "Talks" }` to that page's `sections`.
- **A part of a section** (shown indented): add `sub: true`.

**Add a new page** (for example *Teaching*):

1. Copy the `travel` folder to a new folder, for example `teaching`, and delete the copied `trips.js`. Also delete the `<meta name="robots" content="noindex">` line.
2. In `teaching/index.html`:
   - near the top, change the `<title>`, the two description lines and the two `https://allent4n.github.io/travel/` addresses, and delete the `travel.css` line;
   - on the `<body>` line, change `class="page-travel" data-page="travel"` to `data-page="teaching"`;
   - replace everything inside `<main …>…</main>` with your content: a `<header class="page-hero">` with the `<h1>`, then `<section class="page-section" id="…">` blocks, each starting with an `<h2>`;
   - near the end, delete the `trips.js` and `travel.js` lines and the photo viewer (`<dialog class="viewer" …>…</dialog>`).
3. Add the page to `nav`: `{ page: "teaching", label: "Teaching", href: "teaching/", icon: "projects", sections: [] }`. The `page` value must match `data-page`. The icon can be `home`, `projects` or `travel`.
4. Add `https://allent4n.github.io/teaching/` to `sitemap.xml`, then run `python3 tools/check.py`.

---

## 4. Main page

### Your photo (About)

```bash
python3 tools/portrait.py ~/Pictures/my-photo.jpg
```

This makes the About photo (cropped to 4:5) and the small round photo in the co-author graph, both without metadata such as GPS. If the crop cuts off your face, tell it where the face is, as fractions across and down the photo: `--focus 0.5,0.3`. If your face looks tiny in the round photo (a photo taken from further away), crop it closer: `--avatar-zoom 2.5`. The previous photos stay in `assets/img/` as `*-previous.*` (never published), so you can switch back.

Your current photo was made from your LinkedIn photo (`1791984273366.png` in this folder, kept out of git) with `python3 tools/portrait.py 1791984273366.png --focus 0.49,0.3 --avatar-zoom 2.5`.

Then update the photo's description for screen readers: in `index.html`, find `class="portrait"` and edit the `alt="…"` text and the caption under it.

### Bio, contact and "What I'm doing now"

In `index.html`, the page reads top to bottom in this order: **About Me** (title, your photo and bio), **Contact**, **What I'm doing now**, **News**, **Research**, **The summarization journey**, **Publications**, **Experience**, **Education**, **Teaching**, **Awards & service**, **Open source** and **Lab**.

- **The line under "About Me"** is the `page-sub` paragraph.
- **Bio:** the paragraphs in the `about` section, next to the photo.
- **What I'm doing now** (Now, PhD, Master, Focus, Papers, Based in): the `kv-list` in the `now` section. The "Updated …" date there comes from `profile.updated` in `data.js`.
- **Job title** appears in several places: the line under "About Me", the bio, the sidebar intro, "What I'm doing now", the print-only CV header near the top, and the `jobTitle` and `description` lines in the `<head>`. Your editor's search (`Ctrl+F`) finds them all.

The paper counts ("17 peer-reviewed papers") update themselves from the publication list.

### Publications

Open `assets/js/data.js` and find `publications: [`. Copy an existing entry of the same type, paste it where it belongs (the list is newest first), and change the values:

```js
{
  id: "short-unique-name",            // letters and dashes; used in links (#pub-short-unique-name)
  alias: "LENS",                      // optional short name shown before the title
  title: "The paper's full title",
  authors: ["Zusheng Tan†", "Co Author†", "Billy Chiu*"],   // † = equal contribution, * = corresponding
  venue: "Information Processing & Management", venueShort: "IP&M",
  details: "vol. 64, no. 1, 104987",
  year: 2027, date: "2026-06-25",
  type: "journal",                    // "journal", "conference" or "thesis"
  themes: ["mms"],                    // mms = multimodal & LLMs, ec = evolutionary, fl = federated & IoT, ds = graphs & data
  selected: true,                     // optional: ★ Selected badge
  url: "https://…", doi: "10.…",
  code: "https://github.com/…",       // optional; also pdf: "…" and data: "…"
  figure: { src: "assets/img/fig-name.webp", w: 696, h: 518, caption: "What the figure shows." },   // optional
  cites: 0,                           // updated automatically from OpenAlex when the DOI is known
  tldr: "One sentence.",
  summary: "Two or three sentences.",
  abstract: "The full abstract.",
  bibtex: String.raw`@article{key,
  title = {…},
  …
}`
},
```

Keep the comma after the closing `}`. For a figure, save it in `assets/img/`, preferably as WebP about 700 px wide, and put its width and height in `w` and `h`.

### News

In `data.js`, find `news: [` and add a line at the top:

```js
{ date: "2027-01", text: "What happened, in one sentence.", pub: "short-unique-name" },
```

`pub` is optional. It links the news item to a publication's `id`.

### Experience, education, teaching, awards and service

Each has its own section in `index.html` (`id="experience"`, `education`, `teaching`, `awards`). Each entry is a list item like this; copy one and edit it:

```html
<li>
  <p class="entry-what"><strong>Chief AI Engineer</strong>, Hong Kong Goodfield Artificial Intelligence Limited</p>
  <p class="entry-when">Oct 2026 – now</p>
  <p class="entry-note">One line about the role.</p>
</li>
```

### Contact and profile links

- Email: `profile.email` in `data.js`, the `contact` section of `index.html`, and the envelope icon in each page's sidebar.
- Google Scholar, GitHub and ORCID: `profile.links` in `data.js`, the `link-list` in the `contact` section of `index.html`, and the `sidebar-links` icons in each page's sidebar.

### CV (PDF)

Replace `assets/cv/Zusheng-Tan-CV.pdf` with the new file and keep that name; every "CV (PDF)" link points to it. **Open it first and make sure your mobile number isn't in it**: the PDF is public as soon as the site is. Your original, `My CV updated final.pdf`, is listed in `.gitignore`, so git never uploads it.

### "Last updated"

Change `profile.updated` in `data.js`, for example `updated: "January 2027"`. The footer shows it.

---

## 5. Projects page

- **Text** (the stories, facts, cohorts, the explanation beside each game): `projects/index.html`.
- **The two project cards at the top:** the `ticket` blocks near the top of `projects/index.html`. The pictures are drawn in SVG inside them.
- **Class videos:** `lessons` in `data.js`. Each line is one YouTube video:

  ```js
  { id: "7bzSbSafX18", date: "2021-09-04", dur: "24:13", topic: "robots", title: "mBot: obstacle avoidance", text: "One line." },
  ```

  `id` is the part after `watch?v=` in the YouTube address. `topic` is one of `robots`, `ml`, `recognition`, `games`, `setup` or `showcase`. Every video is shown; the old `featured` and `summary` flags no longer change anything.
- **Smart Toilet simulator:** the sensors are listed in `MODS` at the top of `assets/js/toilet.js`: ventilation (fan A airflow), temperature (fan B motor), ammonia and humidity. Each has its normal level, safe limit and the fault it can develop. The numbers are illustrative, not the project's data.
- **Add a project:** copy the whole `<section class="page-section" id="ai-for-kids">…</section>` block, give it a new `id`, change the text, then add it to the projects `sections` in `nav` (see [Menus](#3-menus)).

---

## 6. Travels page: add photos and videos

**The Travels page is hidden for now.** It isn't in the menus or `sitemap.xml`, and `travel/index.html` asks search engines not to index it. The files are all still there, so you can add your own trips and preview the page at `/travel/`. When it's ready to show:

1. Add it back to `nav` in `assets/js/data.js` (the comment above `nav` has the exact line).
2. Add `https://allent4n.github.io/travel/` back to `sitemap.xml` (there's a comment where it was).
3. Delete the `<meta name="robots" content="noindex">` line from `travel/index.html`.
4. Run `python3 tools/check.py`.

The page shows six sample trips until you add your first real one. Then the samples disappear.

### Add a trip

1. **Make one folder per trip** in `~/Documents/travel-photos/`, named with the date and the place:

   ```
   ~/Documents/travel-photos/
     2024-06 Kyoto, Japan/
     2025-01 Abu Dhabi, UAE/
   ```

   This folder sits next to the `Website` folder, not inside it, so your full-size originals, with their GPS data, are never published. The first run of the helper creates it if it doesn't exist, with a `HOW-TO.txt` inside.

2. **Drop in photos and short videos.** Photos: JPG, PNG or WebP. iPhone HEIC photos need exporting as JPEG first, unless `python3 -m pip install pillow-heif` is installed. Videos: MP4.

3. **Optional: add a `trip.txt`** to the folder (see below) for a title, a story, captions and online videos.

4. **Run the helper** from the `Website` folder:

   ```bash
   python3 tools/travel.py
   ```

   It makes web-sized copies of the photos in `travel/media/` with all metadata removed (including where they were taken), copies the videos with their filming location blanked, puts each trip on the map, and rewrites `travel/trips.js`. Your originals are never changed. Run it again whenever you add or remove photos: it only processes files that changed.

5. **Preview** with `python3 tools/serve.py` and open `/travel/`. Then [publish](#7-publish-on-github-pages).

To see what the helper would do without changing anything, run `python3 tools/travel.py --dry-run`.

### `trip.txt`

Every line is optional. Lines starting with `#` are ignored.

```text
title: Ginkgo season
place: Seoul, South Korea
date: 2024-11
story: Two days of yellow streets and too much coffee.
story: A second story line becomes a second paragraph (shown at Full detail).
cover: IMG_2041.jpg
highlights: IMG_2041.jpg, IMG_2077.jpg, IMG_2102.jpg
IMG_2041.jpg: The avenue at golden hour
IMG_2077.jpg: Street food, round two
video: https://www.youtube.com/watch?v=XXXXXXXXXXX | A caption for an online video
map: 37.57, 126.98
```

- **Captions:** a line with the file name, a colon and the caption.
- **Order:** the cover comes first, then the highlights, then everything else by the date taken.
- **Online videos:** `video:` lines take YouTube, Bilibili or Vimeo links. Use them for long clips.
- **Map pin:** from the `map:` line if there is one, otherwise from the photos' GPS, otherwise from the place name. Pins are rounded to about 11 km, and exact photo locations are never written to the site.

### Videos: size and format

- GitHub warns about files over 50 MB and refuses files over 100 MB, so the helper skips videos over 95 MB. Upload long videos to YouTube, Bilibili or Vimeo and add a `video:` line instead.
- MP4 (H.264) plays everywhere. iPhone `.mov` files may not play in every browser; export them as MP4.
- Phones also record where a video was filmed. The helper blanks that in its copies, and warns you if a file seems to hold a GPS track it can't remove (GoPro, drones).

### Change or remove a trip

- **Rename or re-date:** rename the folder, or set `title:` and `date:` in `trip.txt`, then run the helper again.
- **Remove a trip:** delete its folder and run the helper again; its photos are removed from the site too.
- **Home city:** the routes on the map start in Hong Kong. To change that, edit `HOME` near the top of `tools/travel.py`.
- **Page title and intro:** `travel/index.html`.

---

## 7. Publish on GitHub Pages

### The first time

**Option A: replace the current site at `https://allent4n.github.io/`.** This keeps the old AcademicPages version on a backup branch:

```bash
cd ~
git clone https://github.com/allent4n/allent4n.github.io.git
cd allent4n.github.io
git checkout -b academicpages-backup && git push -u origin academicpages-backup
git checkout main            # or master, whichever the repo uses
git rm -r -q .               # clear the old Jekyll site from this branch
cp -r ~/Documents/Website/. .
rm -f "My CV updated final.pdf" 1791984273366.png assets/img/*-previous.*   # files the site doesn't publish; .gitignore also keeps them out
git add -A && git commit -m "New interactive academic website"
git push
```

Then in the repository's **Settings → Pages**, check that the source is that branch, folder `/ (root)`. The `.nojekyll` file tells GitHub to serve the files as they are.

**Option B: try it at a sub-path first.** Push the folder to a new repository (for example `website`) and enable Pages; it appears at `https://allent4n.github.io/website/`. All links are relative, so it works there too. Only the custom 404 page needs the main domain.

### Every update after that

Edit and preview in `~/Documents/Website`, run `python3 tools/check.py`, then copy the changes into the repository and push:

```bash
rsync -a --delete --exclude .git ~/Documents/Website/ ~/allent4n.github.io/
cd ~/allent4n.github.io
git add -A && git commit -m "Update the site" && git push
```

`rsync --delete` also removes files you deleted, such as photos from a removed trip. The site updates a minute or two after the push.

---

## 8. Troubleshooting

| Problem | Fix |
|---|---|
| Publications, news or menus are empty | A typo in `data.js`. Run `python3 tools/check.py`; it shows the line. |
| A change doesn't show | Save the file, then reload. If it still doesn't show, force a reload (`Ctrl+Shift+R`, or `Cmd+Shift+R` on a Mac). |
| A menu link doesn't scroll anywhere | The `id` in `nav` doesn't match the section's `id`. The checker reports it. |
| A trip's photos don't appear | Run `python3 tools/travel.py` again, then reload `/travel/`. |
| A video won't play | Convert it to MP4 (H.264), or upload it to YouTube and use a `video:` line. |
| The phone can't open the preview | The phone and computer must be on the same Wi-Fi. Use the `192.168…` address that `serve.py` prints, not `localhost`. |
| `travel.py` or `portrait.py` asks for Pillow | `python3 -m pip install Pillow` |
| Something looks broken and you want the old version | After publishing, every version is in git: `git log`, then `git checkout <commit> -- <file>`. |

---

## 9. What's on the site

| | |
|---|---|
| **Sidebar layout** | A "digital garden" layout: a sidebar with your intro, the pages (About me · Projects), an "On this page" list that follows you down the page, and profile icons; a phone bar with the full menu on small screens. |
| **BridgeNet, live** (Lab) | A toy Uni-SciSum: tokens from text, figures, video and audio flow into 8 learnable query slots and on to an LLM. Toggle modalities and the summary changes. |
| **The summarization journey** | An interactive stepper through CMT-Sum → Hier-SciSum → Uni-SciSum → LENS, with the real paper figures. |
| **Evolution Lab** | Differential evolution on 2-D landscapes with niching, ε-constraint handling, gradient repair and clickable forbidden zones. |
| **Federated round simulator** | Five facilities, encrypted updates, FedAvg, and a cold-start site. Synthetic numbers, labelled as such. |
| **Publications explorer** | Search, filters, a year chart, a co-author graph, one-click BibTeX, `.bib` export and citation counts from OpenAlex. |
| **Projects** (`/projects/`) | **Smart Toilet** (Innovation and Technology Fund): a predictive-maintenance simulator with ventilation, temperature, ammonia and humidity sensors. **AI for Kids** (Education Bureau, Gifted Education Fund): five playable games, the three cohorts and the 30 class videos. |
| **Travels** (`/travel/`, hidden for now) | Postcards, a dotted world map with a route from Hong Kong to every trip, and albums with a full-screen photo and video viewer. |
| **Extras** | ⌘K / Ctrl K search across all pages, light and dark themes, keyboard shortcuts (`?`), a CV download, and a print stylesheet that turns the main page into a CV. |

---

## 10. Notes

- **This README is public** once the site is published, like everything in the folder except the files listed in `.gitignore`. Keep private details out of it.
- **Class videos** load from YouTube's privacy-enhanced player (`youtube-nocookie.com`) only when a visitor presses play.
- **The noughts-and-crosses learner** keeps its memory in the visitor's own browser (`localStorage`). "Wipe its memory" clears it.
- **Citation counts** load from the public OpenAlex API and are cached in the visitor's browser for 24 hours. If that fails, the counts in `data.js` are shown.
- **Fonts** (Fraunces, Inter, JetBrains Mono) are self-hosted under the SIL Open Font License; the licences are in `assets/fonts/`.
- **Map data**: the dotted world map is built from Natural Earth 1:50m land (public domain) and embedded in `assets/js/travel.js`. No map service is called.
- **Accessibility**: semantic landmarks, keyboard-operable controls, visible focus, reduced-motion support, and colour palettes checked for colour-vision deficiency.
