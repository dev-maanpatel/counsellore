/* A small, safe Markdown renderer for posts written in the admin portal.
   Supports: ## heading, ### subheading, paragraphs, - bullets, 1. numbered lists, **bold**, *italic*,
   [link](https://...), > short answer box, ! note box, and | tables | with a header row.
   All text is escaped first, so a post can never inject HTML or scripts. Requires core.js. */
(function (CL) {
  'use strict';
  const inline = t => CL.esc(t)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|[a-z0-9-]+\.html[^\s)]*)\)/gi, (m, label, url) => '<a href="' + url + '"' + (/^https?:/.test(url) ? ' target="_blank" rel="noopener"' : '') + '>' + label + '</a>');
  const slug = (t, used) => {
    let base = t.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'section', s = base, n = 2;
    while (used.has(s)) s = base + '-' + n++;
    used.add(s); return s;
  };
  CL.md = function (src) {
    const lines = String(src || '').replace(/\r\n/g, '\n').split('\n');
    const out = [], used = new Set();
    let i = 0;
    while (i < lines.length) {
      const l = lines[i];
      if (!l.trim()) { i++; continue; }
      let m;
      if ((m = l.match(/^###\s+(.*)/))) { out.push('<h3 id="' + slug(m[1], used) + '">' + inline(m[1]) + '</h3>'); i++; continue; }
      if ((m = l.match(/^##\s+(.*)/))) { out.push('<h2 id="' + slug(m[1], used) + '">' + inline(m[1]) + '</h2>'); i++; continue; }
      if (/^\s*[-*]\s+/.test(l)) {
        const items = []; while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) items.push(inline(lines[i++].replace(/^\s*[-*]\s+/, '')));
        out.push('<ul>' + items.map(x => '<li>' + x + '</li>').join('') + '</ul>'); continue;
      }
      if (/^\s*\d+[.)]\s+/.test(l)) {
        const items = []; while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) items.push(inline(lines[i++].replace(/^\s*\d+[.)]\s+/, '')));
        out.push('<ol>' + items.map(x => '<li>' + x + '</li>').join('') + '</ol>'); continue;
      }
      if (/^\|/.test(l)) {
        const rows = []; while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]);
        const cells = r => r.replace(/^\||\|$/g, '').split('|').map(c => inline(c.trim()));
        const body = rows.filter(r => !/^\|\s*:?-{2,}/.test(r));
        out.push('<div class="table-scroll"><table><thead><tr>' + cells(body[0]).map(c => '<th scope="col">' + c + '</th>').join('') + '</tr></thead><tbody>' +
          body.slice(1).map(r => '<tr>' + cells(r).map(c => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>'); continue;
      }
      if (/^>\s?/.test(l)) {
        const para = []; while (i < lines.length && /^>\s?/.test(lines[i])) para.push(lines[i++].replace(/^>\s?/, ''));
        out.push('<div class="answer"><b>The short answer</b><p>' + inline(para.join(' ')) + '</p></div>'); continue;
      }
      if (/^!\s?/.test(l)) {
        const para = []; while (i < lines.length && /^!\s?/.test(lines[i])) para.push(lines[i++].replace(/^!\s?/, ''));
        out.push('<div class="callout">' + inline(para.join(' ')) + '</div>'); continue;
      }
      const para = []; while (i < lines.length && lines[i].trim() && !/^(#{2,3}\s|\s*[-*]\s|\s*\d+[.)]\s|\||>|!)/.test(lines[i])) para.push(lines[i++].trim());
      out.push('<p>' + inline(para.join(' ')) + '</p>');
    }
    return out.join('\n');
  };
  /** Rough reading time in minutes. */
  CL.readMinutes = src => Math.max(1, Math.round(String(src || '').split(/\s+/).filter(Boolean).length / 200));
})(window.CL);
