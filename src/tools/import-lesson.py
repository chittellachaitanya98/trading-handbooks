#!/usr/bin/env python3
"""Convert a lesson Markdown file to a chapter file. Text is copied character for character."""
import re, json, html, sys
src = sys.argv[1]; out = sys.argv[2]; meta = json.loads(sys.argv[3])
lines = open(src, encoding='utf8').read().split('\n')
def inline(t):
    t = html.escape(t, quote=False)
    t = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', t)
    return t
body = []; i = 0; title = None
while i < len(lines):
    ln = lines[i]
    if not ln.strip(): i += 1; continue
    if ln.startswith('# '):
        title = ln[2:].strip(); i += 1; continue
    if ln.startswith('## '):
        body.append('<h3>%s</h3>' % inline(ln[3:].strip())); i += 1; continue
    if ln.startswith('|'):
        rows = []
        while i < len(lines) and lines[i].startswith('|'):
            cells = [c.strip() for c in lines[i].strip().strip('|').split('|')]
            if not all(re.fullmatch(r':?-+:?', c) for c in cells): rows.append(cells)
            i += 1
        t = '<div class="table-scroll" tabindex="0" role="region" aria-label="%s"><table><thead><tr>%s</tr></thead><tbody>%s</tbody></table></div>' % (
            html.escape(rows[0][0] + ' table'), ''.join('<th scope="col">%s</th>' % inline(c) for c in rows[0]),
            ''.join('<tr>%s</tr>' % ''.join(('<th scope="row">%s</th>' if j == 0 else '<td>%s</td>') % inline(c) for j, c in enumerate(r)) for r in rows[1:]))
        body.append(t); continue
    m = re.match(r'^(-|\d+\.) (.*)', ln)
    if m:
        ordered = m.group(1) != '-'
        items = []
        while i < len(lines) and re.match(r'^(-|\d+\.) ', lines[i]):
            items.append(inline(re.match(r'^(?:-|\d+\.) (.*)', lines[i]).group(1))); i += 1
        tag = 'ol' if ordered else 'ul'
        body.append('<%s>%s</%s>' % (tag, ''.join('<li>%s</li>' % x for x in items), tag)); continue
    cls = ' class="lede"' if not body else ''
    body.append('<p%s>%s</p>' % (cls, inline(ln.strip()))); i += 1
meta['title'] = meta.get('title') or title
open(out, 'w', encoding='utf8').write('---\n' + json.dumps(meta, ensure_ascii=False, indent=1) + '\n---\n' + '\n'.join(body) + '\n')
print(title)
