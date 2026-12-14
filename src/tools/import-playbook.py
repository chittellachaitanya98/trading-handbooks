"""Import the rendered playbook, preserving the existing R:R chapter."""
import json
from pathlib import Path

from bs4 import BeautifulSoup

book = Path('content/books/4-pb')
manifest = json.loads((book / 'book.json').read_text())
source = BeautifulSoup(Path('../book/work/chapters.html').read_text(), 'html.parser')
slugs = ('golden-rules risk-versus-reward prop-firm-risk position-building selling-and-take-profit '
         'plan-your-trade degen-accounts price-cvd-oi missing-rules pre-trade-checklist scorecard '
         'conditions-strengths-gaps sources').split()


def dump(data):
    return json.dumps(data, ensure_ascii=False, indent=2) + '\n'


for chapter, slug in zip(manifest['chapters'], slugs, strict=True):
    n = chapter['n']
    if n == 2:
        continue
    body = source.select_one(f'#ch-{n} .chapter-body')
    chapter['file'] = f'chapters/{n:02}-{slug}.html'
    meta = dict(id=chapter['id'], book='pb', n=n, slug=slug, title=chapter['title'], source=manifest['source'])
    for link in body.select('a'):
        link['rel'] = 'noopener'
    for table in body.select('table'):
        table['class'] = ['matrix', *table.get('class', [])]
        headers = table.select('thead th')
        for th in headers:
            th['scope'] = 'col'
        for tr in table.select('tbody tr'):
            for header, cell in zip(headers, tr.select('td'), strict=True):
                cell['data-label'] = header.text
            tr.td['scope'] = 'row'
            tr.td.name = 'th'
    for li in body.select('.rules li'):
        li.strong.insert_after(' ')
        li.div.insert_before(' ')
    for svg in body.select('.frame svg'):
        # The chapter stores the original geometry. The build uses its labels
        # for both sizes of the SVG.js drawing and the static fallback.
        svg['viewBox'] = svg.attrs.pop('viewbox')
        for text in svg.select('text'):
            text.string = text.text
    if n == 8:
        labels = [t.text for t in body.select('#fig-oi text')]
        rows = []
        for label in labels[1:]:
            if label.startswith(('↑', '↓')):
                rows.append(dict(values=label.split()))
            elif 'read' not in rows[-1]:
                rows[-1]['read'] = label
            else:
                rows[-1]['caption'] = (rows[-1].get('caption', '') + ' ' + label).strip()
        explorer = dict(chapter=chapter['id'], title='OI and CVD explorer', layout='grid',
                        headers=labels[0].split(), rows=rows)
        Path('content/explorers/pb-ch8.json').write_text(dump(explorer))
    (book / chapter['file']).write_text('---\n' + dump(meta) + '---\n' + body.decode_contents().strip() + '\n')
(book / 'book.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n')
