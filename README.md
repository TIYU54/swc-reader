# Study (swc-reader)

An ebook reader for SiYuan Note with no white canvas shell, sidebars or right rail: the content sits directly on the page background, and the same bookshelf layout comes in three full-page visual styles — Classic (dashboard landing page), Editorial (hard-edged poster in mustard yellow × cream × rust) and Luminous Glass (flowing iridescent background with floating liquid-glass cards). Across the top are a serif wordmark "书房", plain text navigation, a pill search box, a pill "导入书籍" button and an appearance button; below them sit a display shelf and the collection, where the featured cover stands on a book stand. Ships 17 built-in accent colors (including Rainbow) plus custom skins, a follow-SiYuan theme mode and a deep-night mode.

Books live inside the SiYuan workspace, and the bookshelf, reading, highlights and reading notes all happen in a single tab.


## Visual styles

Switch in the Appearance popover or Settings → Overall style ("整体风格"). All three styles share the same bookshelf, reader and notes, and each honors the accent color (17 built-in + custom) and Light / Night / Follow SiYuan modes.

### Classic

The dashboard language shared with Project Hub and Homepage: large-radius cards, pill buttons, custom dropdowns and 12 shelf divider styles.

### Editorial

Mustard yellow `#E3A617`, cream `#FFF6E8`, rust `#B44B3B` and charcoal hard outlines, like an open illustrated magazine: square cards, hard shadows, oversized background watermark type, and a 3D folded-book illustration for books without covers; works with any accent color.

![Study · Editorial style](https://raw.githubusercontent.com/TIYU54/swc-reader/main/assets/skin-skyroom.png)

### Luminous Glass

Large flowing iridescent color fields, a floating pill top bar, a 3D floating glass hero card and a glass gallery shelf: crisp in light mode and translucent at night, with molten-glass rims and a flowing liquid progress bar; works with any accent color, with Rainbow giving a flowing iridescent finish.

![Study · Luminous Glass style](https://raw.githubusercontent.com/TIYU54/swc-reader/main/assets/skin-glass.png)

## Features

### Bookshelf

- **Top bar**: serif wordmark "书房", plain text navigation (All books / Reading status / Favorites, plus Reading notes and Settings, with a small dot under the active item), a white pill search box (title / notes / full text scopes), a pill "Import books" button and an appearance button. On narrower tabs the wordmark / search / import stay on the first row while the navigation wraps to a second row; the shelf has no separate title row (the sort dropdown moved to the right of the collection header).
- **Reading status page**: groups Reading / Unread / Want to read / Finished on one page, with a colored dot, name and count for each group, an empty-state hint, and a summary of all four counts in the page header.
- **Continue reading**: picks the most recent book in progress, shows its chapter and progress, and jumps straight back to where you left off.
- **Display shelf + collection**: the top half is a "book stand" — the current book's title, author, chapter, progress and a Continue button in large type on the left, with a line of small print below for today's goal, this week, total time and finished books; on the right the featured cover stands at the shelf line (with spine crease, drop shadow and a contact shadow underneath), plus two smaller covers stepped back with status captions underneath. Below it, the collection lists every book as a small cover + title / author / status + an outlined pill (Continue / Start / Read again), with a sort dropdown (recent / title) at the right of the header. Filters and search show only the collection. EPUBs use their embedded cover when available; books without one get a generated gradient cover chosen from the title hash; if a cover image fails to load, the generated cover is used instead.
- **Import**: click "Import books" to multi-select files, or simply drag files into the window. Supports `.epub` `.txt` `.md` `.markdown` `.pdf`, several at once.
- **Search, sort and filter**: the top search box filters by title / author as you type; sorting supports recent reading, date added, title and reading progress.
- **Per-book menu**: the "⋯" button on a cover opens Start / Continue reading, Favorite, status (Reading / Want to read / Finished), Export this book's notes and Delete this book (removes the file, cover, highlights, bookmarks and progress).

### Reading

- **Formats**: EPUB (reflowable text, table of contents, cover), TXT (chapter detection), Markdown (split by headings; headings, lists, quotes, code blocks and pipe tables), PDF (embedded viewer at fit-width, can be opened in a new window; TOC, progress bar and toolbar are hidden while reading a PDF).
- **Reader header**: back to shelf, book title and current chapter, in-book search box, then Table of contents (`T`), Highlights & bookmarks (`N`), Search (`F`), Read aloud, Bookmark here, Typography (`Aa`).
- **Contents panel**: lists every chapter in the left panel, indented by heading level, current chapter highlighted, click to jump.
- **Highlights & bookmarks panel**: the right panel has two tabs. Highlights list the quote, note and chapter in order — click to return to the exact spot, delete one by one; bookmarks list chapter and snippet, click to jump.
- **Chapters & progress**: bottom bar has Previous chapter / progress track / percentage / Next chapter; clicking the track seeks within the chapter; `←` `→` turn chapters. Each book remembers the chapter and scroll position.
- **Finished detection**: reaching the end of the last chapter marks the book as finished. A short chapter that fits on one screen counts as read as soon as you enter it (single-chapter books are never auto-finished).

### Highlights, notes and bookmarks

- **Five highlight colors**: selecting text pops up a bar — click a dot to highlight in amber, green, blue, pink or purple; the bar also offers Note, Copy and Read aloud.
- **Notes**: write a thought in the highlight popover; it saves automatically. Clicking an existing highlight lets you change its color, copy the text, edit the note or delete it.
- **Bookmarks**: the bookmark button in the header toggles a bookmark at the current position; bookmarks and highlights share the right-hand panel.

### In-book search and read-aloud

- **Search**: press `F` or click the magnifier, type and hit Enter to search the whole book, results grouped by chapter with highlighted keywords; click a result to jump there and highlight the match.
- **Read aloud**: the speaker button reads the current chapter with the system voice (Web Speech API); "Read aloud" in the selection bar reads just the selected text. Click again to stop.

### Typography and paper

- **Font**: System, Song, Kai, Hei, FangSong. **Size** defaults to 18px. **Line height** compact 1.65 / normal 1.9 / loose 2.25. **Page width** narrow 620 / normal 720 / wide 840. **Paragraph** toggle first-line indent and justified text.
- **Paper**: Follow appearance, Paper white, Sepia (`#f6efdf`), Eye-care green (`#e7efe2`), Night (`#1b1e2b`). Paper color is independent of the dark theme; panels and pages follow along.
- The `Aa` button in the reader adjusts size, line height, page width, font and paper on the fly; Settings shows a live typography preview.

### Reading notes

- **Overview page**: "Reading notes" in the sidebar lists all highlights in time order, filterable by All / With notes / a single book. Each item shows its color bar, quote, note, chapter and time, with "View in book" to jump back and Delete.
- **Export to SiYuan**: use "Export to SiYuan" (all) or "Export this book's notes" in the book menu to build a Markdown document grouped by book and chapter from the highlights and notes, create it in the configured notebook and open it. If no notebook has been chosen yet, you'll be asked first.

### Appearance and settings

- **Appearance**: three overall styles (Classic / Editorial / Luminous Glass); 17 built-in accent colors (Mono, Indigo, Teal, Ocean, Amber, Rose, Slate, Violet, Forest, Pink, Mocha, Fog, Sage, Mauve, Clay, Oat, Rainbow); you can add custom color skins, rename or delete them (the first seven are fixed); Editorial and Luminous Glass also apply accent colors and rainbow flow. Display modes: Light, Night, Follow SiYuan (reads SiYuan's current theme brightness and re-checks every 3 seconds).
- **Settings**: Appearance (display mode, overall style, accent color), Reading typography (with preview), Shelf & goal (default sort, daily goal in 5-minute steps), notebook for exported notes, About. Changes save automatically. Classic style offers 12 divider styles (liquid glass / arched page / stacked pages / ribbon bookmark / horizon / mountain mist / aurora / window light / starfield / archive tab / dot mist / plain, in a 6×2 grid); Reading typography also offers header/footer bar styles (Frameless Mist / Split Islands / Obsidian / Folio).
- **Reading stats**: time is accumulated while a book is open and stored per day; a single small-print line under the display-shelf button shows today's goal progress, this week's minutes, total time and finished books.

## Shortcuts

| Shortcut | Action |
| --- | --- |
| `←` `→` | Previous / next chapter |
| `T` | Toggle table of contents |
| `N` | Toggle highlights & bookmarks panel |
| `F` | Open in-book search |
| `Esc` | Close layer by layer: popovers → search / panels → back to shelf |

## Install

1. Install "书房" from SiYuan → Settings → Marketplace → Plugins; or copy `index.js`, `index.css`, `plugin.json`, `icon.png`, `preview.png` and `i18n/` from this repository into `data/plugins/swc-reader/` in the workspace.
2. SiYuan → Settings → Marketplace → Downloaded, enable "Study"; or call `/api/petal/setPetalEnabled`.
3. Click the book icon in the top bar, or search "Open Study" / "Study: reading notes" in the command palette.

## Data

| Item | Location |
| --- | --- |
| Book files (EPUB / TXT / MD / PDF) | `workspace/data/public/swc-reader/books/` |
| Extracted covers | `workspace/data/public/swc-reader/covers/` |
| Config, books, marks, bookmarks, stats | Plugin storage (`storage/petal/swc-reader/`: `config.json`, `books.json`, `marks.json`, `bookmarks.json`, `stats.json`) |

Book files and reading data both live in the workspace and travel with SiYuan sync; enable the plugin on another device and your library and progress are there.

## Notes

- Highlights are stored as start/end offsets inside each block and re-anchored on the current layout after typography changes.
- Read-aloud uses the system voices; Chinese playback depends on a Chinese voice being installed.
- PDFs are view-only: no highlights or search inside them.
- Exporting notes creates a new document in the target notebook named "读书笔记 · date" or "《Title》读书笔记".