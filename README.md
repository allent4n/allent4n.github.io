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
| Smart Toilet and AI for Kids text, the two large class videos | `projects/index.html` |
| Lab text | `publications/index.html` |
| Publications, menus, email and profile links, summarization journey, the class videos under the **Show** button | `assets/js/data.js` |
| CV | `assets/cv/Zusheng-Tan-CV.pdf` |
| Colours, fonts, layout | `assets/css/design.css` |

## Add a news item

News is a list in `index.html`, newest first. One line is one news item.

1. On GitHub, open [`index.html` on the `cover-story` branch](https://github.com/allent4n/allent4n.github.io/blob/cover-story/index.html) and click the pencil (**Edit this file**).
2. Press `Ctrl+F` (`Cmd+F` on a Mac) and search for `NEWS:`. You will see this line, with the news items under it:

   ```html
   <!-- NEWS: newest first. Add a new line right below this one. Steps: README.md, "Add a news item" -->
   ```

3. Paste this on a new line right below it, then change the two dates and the text:

   ```html
   <li class="news-item is-new"><time datetime="2027-01">Jan 2027</time><p>Write your news here 🎉</p></li>
   ```

   `datetime="2027-01"` is the date for search engines and screen readers (year-month). `Jan 2027` is the date people see.

4. Click **Commit changes…**, keep `cover-story` selected, and confirm. The website updates in a minute or two. Reload the page to see it.

**Optional**

- **Large or small text.** `news-item is-new` shows an item large, across the full width. `news-item` shows it small, in three columns. To keep only the latest three large, delete ` is-new` from the fourth item.
- **Hide older news.** Items that start with `<li class="news-item is-extra" hidden>` appear only after clicking **Show all news**. Change an item's start to that to hide it. The number on the button updates by itself.
- **Link to a paper.** Put this just before `</p>`. The part after `#pub-` is the paper's `id` in `assets/js/data.js`:

  ```html
   <a href="publications/#pub-lens">See paper&nbsp;→</a>
  ```

- **Link to another website.** Put this just before `</p>`:

  ```html
   <a href="https://example.com">Read more&nbsp;→</a>
  ```

- **The `&` sign.** Write it as `&amp;`, for example `Information Processing &amp; Management`.

**To change or delete an item**, edit or remove its line, from `<li` to `</li>`.

The `news` list in `assets/js/data.js` belongs to the previous design. Editing it does not change this website.

## Preview on your computer

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080.

Fonts (Source Serif 4, Barlow Condensed) are self-hosted under the SIL Open Font License; the licences are in `assets/fonts/`.
