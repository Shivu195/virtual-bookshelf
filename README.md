# Shivani's virtual bookshelf

A storybook bookcase that shows the books on a public Goodreads profile: this year's reading, the past ten years, every book, and the want-to-read list. Five cats live on it. Hover over or tap one to meet them, or let Moh pick the next read.

## See your own shelf

Press **Change profile** and paste the link to your public Goodreads profile. Your browser asks Goodreads' public shelf widget for your books, and the page shows them under your name. Nothing is sent to me or saved on a server: your shelf stays in your browser until you press "Back to Shivani's shelf".

Goodreads doesn't share reading dates or page counts that way. To see your years too, add the file from Goodreads' [Export Library](https://www.goodreads.com/review/import). It never leaves your browser.

## Run it

It is a plain web page with no build step. To run it on your computer:

```
python3 -m http.server
```

Then open http://localhost:8000.

- `index.html` is the whole page.
- `data/` holds the book list, and `covers/` the cover images.
- `cats/`, `wood/` and `pictures/` hold the artwork.

## License: free to enjoy, not to sell

Copyright 2026 Shivani. You are welcome to look around, learn from this project, and make your own version for fun. **You may not use it to make money.**

- **Code:** [PolyForm Noncommercial License 1.0.0](LICENSE.md). Use, change and share it for any noncommercial purpose, and keep the [notice](NOTICE.md) with it.
- **Original artwork** (`cats/`, `pictures/` and `wood/`): [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), with the full text [here](LICENSE-ARTWORK.txt). Credit Shivani with a link to this page, don't use it commercially, and share your changes under the same license.
- **Not included:** the book covers in `covers/` and the book details in `data/`. They aren't mine to license. See below.

## Copyright and credits

This is a personal website, made just for fun. It is not for sale, runs no ads, and makes no money. I don't intend to steal anybody's work or take credit for it.

- **Book covers** belong to their publishers, authors and artists. They appear here only to show which books I have read or want to read.
- **Book titles, page counts, average ratings and other book details** come from public pages on Goodreads. This site is not connected to, sponsored by or endorsed by Goodreads or Amazon.
- **The wallpaper, bookcase, carpet, cats and stickers** are original artwork, made for this site with Claude.
- **All other names and trademarks** belong to their owners.

Please don't reuse the covers from this repository. I don't own them, so I can't give permission.

**Is something here yours?** If you would like it credited differently or taken down, please [open an issue](https://github.com/Shivu195/virtual-bookshelf/issues) and I will fix it or remove it promptly.
