# Shivani's virtual bookshelf

A storybook bookcase that shows the books on a public Goodreads profile: this year's reading, the past ten years, every book, and the want-to-read list. Five cats live on it. Hover over or tap one to meet them, or let Moh pick the next read.

## See your own shelf

Press **Change profile** and paste the link to your public Goodreads profile. Your browser asks Goodreads' public shelf widget for your books, and the page shows them under your name. Nothing is sent to me or saved on a server: your shelf stays in your browser until you press "Back to Shivani's shelf".

Goodreads doesn't share reading dates or page counts that way. To see your years too, add the file from Goodreads' [Export Library](https://www.goodreads.com/review/import). It never leaves your browser.

## What's in here

Built with **HTML**, **CSS** and **JavaScript**, with no frameworks. A **Python** script refreshes the book list from Goodreads each night.

- `index.html` is the page itself.
- `css/style.css` is how everything looks.
- `js/` is how everything works, one file per job: `books.js`, `cats.js`, `views.js` (the four tabs and the journal), `choose.js` (Moh picks a book), `profile.js` and `visitor.js` (loading a shelf), with `base.js` first and `start.js` last.
- `data/` holds the book list.
- `images/` holds every picture: `covers/` for the book covers, and `cats/`, `wood/` and `pictures/` for the artwork.
- `scripts/load.py` reads a public Goodreads profile and writes the files in `data/` and `images/covers/`. `scripts/genres.json` holds the genres, which Goodreads doesn't share.

The script needs Python 3 and the Pillow package. It uses no password or Goodreads key, and only reads public pages:

```
python3 scripts/load.py 44118652
```

The nightly run happens outside GitHub.

## All rights reserved

Copyright 2026 Shivani. You are welcome to visit the website and load your own shelf there. Please don't copy, change, share or reuse the code or the artwork. This project has no open source license, and the full notice is [here](LICENSE.md).

To ask for permission, [open an issue](https://github.com/Shivu195/virtual-bookshelf/issues).

## Copyright and credits

This is a personal website, made just for fun. It is not for sale, runs no ads, and makes no money. I don't intend to steal anybody's work or take credit for it.

- **Book covers** belong to their publishers, authors and artists. They appear here only to show which books I have read or want to read.
- **Book titles, page counts, average ratings and other book details** come from public pages on Goodreads. This site is not connected to, sponsored by or endorsed by Goodreads or Amazon.
- **The wallpaper, bookcase, carpet, cats and stickers** are original artwork, made for this site with Claude.
- **All other names and trademarks** belong to their owners.

Please don't reuse the covers from this repository. I don't own them, so I can't give permission.

**Is something here yours?** If you would like it credited differently or taken down, please [open an issue](https://github.com/Shivu195/virtual-bookshelf/issues) and I will fix it or remove it promptly.
