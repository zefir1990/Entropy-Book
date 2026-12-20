# Repository guidance

- Edit `Book.md` for book content. Preserve the author's Russian text and existing changes.
- `References.md` contains research notes and source excerpts.
- The static site generator lives in `scripts/build.mjs`. Keep it dependency-free unless the project explicitly adopts a Markdown library.
- Run `npm run build` after changing the book or generator. Commit the resulting `index.html` with source changes.
- Do not edit `index.html` by hand. Verify generator changes with `node --check scripts/build.mjs` and a successful build.
