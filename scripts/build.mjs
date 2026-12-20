import { readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const source = await readFile(new URL('Book.md', root), 'utf8');
const escapeHtml = (value) => value.replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

const headings = [];
const ids = new Set();
function inline(text) {
  const parts = [];
  const stash = (html) => `\u0000${parts.push(html) - 1}\u0000`;
  let result = text.replace(/`([^`]+)`/g, (_, code) => stash(`<code>${escapeHtml(code)}</code>`));
  result = result.replace(/!\[([^\]]*)\]\((https?:\/\/[^\s)]+|[\w./-]+)\)/g,
    (_, alt, src) => stash(`<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}">`));
  result = result.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|#[^\s)]+|[\w./-]+)\)|https?:\/\/[^\s<>]+/g, (match, label, href) => {
    const url = href || match.replace(/[.,;!?]+$/, '');
    const tail = href ? '' : match.slice(url.length);
    return stash(`<a href="${escapeHtml(url)}">${escapeHtml(label || url)}</a>`) + tail;
  });
  result = escapeHtml(result).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return result.replace(/\u0000(\d+)\u0000/g, (_, index) => parts[Number(index)]);
}

function renderMarkdown(input) {
  const lines = input.replace(/\r\n/g, '\n').split('\n');
  const output = [];
  for (let i = 0; i < lines.length;) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const fence = line.match(/^\s*```/);
    if (fence) {
      const code = [];
      i++;
      while (i < lines.length && !/^\s*```/.test(lines[i])) code.push(lines[i++]);
      if (i < lines.length) i++;
      output.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`);
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      const depth = heading[1].length;
      const text = heading[2];
      const base = text.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '')
        .trim().replace(/\s+/g, '-') || 'section';
      let id = base;
      for (let suffix = 1; ids.has(id); suffix++) id = `${base}-${suffix}`;
      ids.add(id);
      const label = text;
      headings.push({ id, depth, label });
      output.push(`<h${depth} id="${escapeHtml(id)}">${inline(text)}</h${depth}>`);
      i++;
      continue;
    }
    if (/^>\s?/.test(line)) {
      const quote = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) quote.push(lines[i++].replace(/^>\s?/, ''));
      output.push(`<blockquote>${inline(quote.join(' '))}</blockquote>`);
      continue;
    }
    const list = line.match(/^\s*(?:([-*+])|(\d+)\.)\s+(.+)$/);
    if (list) {
      const tag = list[2] ? 'ol' : 'ul';
      const items = [];
      while (i < lines.length) {
        const item = lines[i].match(/^\s*(?:([-*+])|(\d+)\.)\s+(.+)$/);
        if (!item || Boolean(item[2]) !== Boolean(list[2])) break;
        items.push(`<li>${inline(item[3])}</li>`);
        i++;
      }
      output.push(`<${tag}>${items.join('')}</${tag}>`);
      continue;
    }
    const paragraph = [line.trim()];
    i++;
    while (i < lines.length && lines[i].trim() && !/^(?:#{1,6}\s|>\s?|\s*```|\s*(?:[-*+]|\d+\.)\s)/.test(lines[i])) {
      paragraph.push(lines[i++].trim());
    }
    output.push(`<p>${inline(paragraph.join(' '))}</p>`);
  }
  return output.join('\n');
}
const content = renderMarkdown(source);
const title = headings[0]?.label || 'Энтропия в программном обеспечении';
const navigation = headings.map(({ id, depth, label }) =>
  `<li class="level-${depth}"><a href="#${encodeURIComponent(id)}">${escapeHtml(label)}</a></li>`
).join('\n');

const html = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <style>
    :root { color-scheme: light dark; font-family: system-ui, sans-serif; line-height: 1.65; }
    body { margin: 0 auto; max-width: 76rem; padding: 1.5rem; }
    .layout { display: grid; grid-template-columns: 17rem minmax(0, 1fr); gap: 2.5rem; }
    nav { position: sticky; top: 1rem; max-height: 90vh; overflow: auto; }
    nav ul { list-style: none; padding: 0; }
    nav li { margin: .35rem 0; }
    nav .level-2 { padding-left: .75rem; }
    nav .level-3, nav .level-4, nav .level-5, nav .level-6 { padding-left: 1.5rem; }
    main { max-width: 48rem; overflow-wrap: anywhere; }
    h1, h2, h3 { line-height: 1.25; }
    a { color: light-dark(#1659a5, #91bdff); }
    pre { overflow: auto; padding: 1rem; background: light-dark(#f3f4f6, #25272b); }
    img { max-width: 100%; }
    @media (max-width: 48rem) { .layout { display: block; } nav { position: static; max-height: none; } }
  </style>
</head>
<body>
  <div class="layout">
    <aside><nav aria-label="Оглавление"><strong>Оглавление</strong><ul>${navigation}</ul></nav></aside>
    <main>${content}</main>
  </div>
</body>
</html>
`;
await writeFile(new URL('index.html', root), html, 'utf8');
