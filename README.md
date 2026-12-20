# Entropy Book

Generate the GitHub Pages entry point from `Book.md` using Node.js.

```sh
npm run build
```

The command writes `index.html` in the repository root. Commit the generated file alongside changes to `Book.md` when publishing from a branch.

The built-in renderer supports headings, paragraphs, links, images, emphasis, inline code, fenced code blocks, simple lists and block quotes. The table of contents is generated from headings.
