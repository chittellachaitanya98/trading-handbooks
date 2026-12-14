#!/usr/bin/env python3
"""Convert rendered canvas sections to canonical chapter HTML. Run from site/."""
import argparse
import json
import re
import sys
from html import escape
from pathlib import Path

from bs4 import BeautifulSoup, NavigableString

sys.dont_write_bytecode = True
from narrow import narrow

BOOKS = Path(__file__).resolve().parents[1] / 'content/books'
SLUGS = {'candles': 'candlesticks', 'sr': 'support-and-resistance',
         'flip': 'sr-flip', 'map': 'overview-map', 'pretrade': 'pretrade',
         'quotes': 'trader-quotes', 'zoom': 'zoom-out'}
LAYOUTS = {'map': ['flow'], 'candles': ['anatomy', 'stories'], 'sr': ['zones'],
           'flip': ['flip', 'flip'], 'macd': ['formula', 'momentum'],
           'rsi': ['regimes', 'divergence']}
BOOK_III = {
    'overview': ['workflow'], 's01': ['depth', 'workflow'], 's02': ['pools', 'workflow'],
    's03': ['heatmap'], 's04': ['quadrants', 'patterns', 'profile'], 's05': ['workflow'],
}
BOOK_II = {
    'overview-map': ['flow'],
    '01-chart-patterns-drawing-rules-and-breakout-odds': ['pattern'] * 8,
    '03-order-flow': ['ladder'],
    '04-option-chain': ['chain'],
    '05-breakout-trading': ['comparison'],
    '06-liquidity-sweeps-and-smart-stop-loss-placement': ['comparison'],
}


def clean_svg(svg):
    for node in [svg, *svg.find_all()]:
        for attr in list(node.attrs):
            if attr in ('style', 'class', 'font-family') or attr.startswith(('data-', 'on')):
                del node[attr]
    for attr in ('width', 'height'):
        svg.attrs.pop(attr, None)
    svg['viewBox'] = svg.attrs.pop('viewbox')
    return str(svg)


def table(grid):
    cells = grid.find_all(recursive=False)
    headers = [c.text for c in cells if c.has_attr('data-table-header')]
    n = len(headers)
    if not n or len(cells) % n:
        raise ValueError('Incomplete canvas table')
    rows = []
    for i in range(0, len(cells), n):
        row = []
        for j, cell in enumerate(cells[i:i+n]):
            text = escape(cell.text, quote=False)
            if not i or not j:
                scope = 'row' if i else 'col'
                label = f' data-label="{escape(headers[0])}"' if i else ''
                row.append(f'<th scope="{scope}"{label}>{text}</th>')
            else:
                row.append(f'<td data-label="{escape(headers[j])}">{text}</td>')
        rows.append('<tr>' + ''.join(row) + '</tr>')
    toggle = ' data-compare-columns' if headers[1:] == ['Tight stop', 'Structural stop'] else ''
    return (f'<table class="matrix cols-{n}"{toggle}><thead>{rows[0]}</thead><tbody>'
            + '\n'.join(rows[1:]) + '</tbody></table>')


def convert(section, book, links, first):
    layouts = {'p1': LAYOUTS, 'p2': BOOK_II, 'p3': BOOK_III}.get(book['key'], {}).get(section['id'], [])
    diagrams = iter(enumerate(section.select('svg[aria-label]')))

    def render(t):
        if isinstance(t, NavigableString):
            return escape(t, quote=False)
        name = t.name
        children = t.find_all(recursive=False)
        def inner():
            return ''.join(render(c) for c in t.children)
        if name == 'h2':
            return ''
        if name == 'svg':
            if not t.has_attr('aria-label'):
                return ''
            i, diagram = next(diagrams)
            assert t is diagram
            t['role'] = 'img'
            number = f"{book['order']}.{first+i}"
            label = escape(t['aria-label'], quote=False)
            layout = f' data-layout="{layouts[i]}"' if i < len(layouts) else ''
            return (f'<figure class="plate" data-fig="{number}"{layout}>'
                    f'<div class="plate-art">{clean_svg(t)}</div>'
                    f'<figcaption><span class="fig-no">Fig. {number}</span> {label}</figcaption></figure>\n')
        if t.has_attr('data-table-grid'):
            return table(t) + '\n'
        if name == 'div':
            if (section['id'] == 'overview-map' and len(children) == 2
                    and children[0].name == 'span' and children[0].text.isdigit()):
                targets = [slug for key, slug in links.items() if key.startswith(children[0].text + '-')]
                if len(targets) != 1:
                    return inner()
                target = targets[0]
                return f'<a class="map-row" href="../{target}/index.html">{inner()}</a>\n'
            if len(children) == 2 and all(c.h4 and c.ul for c in children) and 'Trade-off' in children[1].h4.text:
                return ('<div class="proscons">' + ''.join(
                    f'<section class="pc pc-{kind}">{render(c)}</section>'
                    for c, kind in zip(children, ('use', 'risk'))) + '</div>\n')
            if t.get('dir') == 'auto' and 'border-radius' in t.get('style', '') and t.p:
                return '<aside class="remember">' + inner() + '</aside>\n'
            if len(children) == 3 and children[1].span:
                width = re.search(r'\bwidth: ([\d.]+)%;', children[1].span.get('style', ''))
                if width:
                    return (f'<div class="order-bar">{render(children[0])}'
                            f'<meter value="{width[1]}" max="100" aria-label="{escape(children[0].text)}"></meter>'
                            f'{render(children[2])}</div>\n')
            if t.get('role') == 'math':
                expression = inner().replace('</span><span', '</span> <span')
                return f'<p class="formula" role="math">{expression}</p>\n'
            return inner()
        if name == 'a':
            target = t.get('href', '').removeprefix('#')
            if target in links:
                return f'<a href="../{links[target]}/index.html">{inner()}</a>\n'
            if target.startswith('https://'):
                return f'<a class="citation" href="{escape(target)}" rel="noopener">{inner()}</a>\n'
            return f'<span class="citation">{inner()}</span>'
        is_heading = name in ('h3', 'h4')
        if name == 'p':
            pair = t.parent.find_all('p', recursive=False)
            if t.find_parent('a'):
                return f'<span>{inner()}</span>\n'
            in_box = 'border-radius' in t.parent.parent.get('style', '')
            grid = 'grid-template-columns: minmax(0px, 1fr);' in t.parent.parent.get('style', '')
            is_heading = t.parent.name == 'nav' or (
                len(pair) == 2 and pair[0] is t and (t.find_parent('li') or in_box or grid))
        if is_heading:
            return f'<h3>{inner()}</h3>\n'
        if name == 'br':
            return '<br>'
        if name == 'ol':
            return f'<ol class="sequence">{inner()}</ol>\n'
        if name == 'span':
            if t.find('span', attrs={'aria-hidden': 'true'}, recursive=False) and t.find_parent(role='math'):
                return f'<span class="fraction">{inner()}</span>'
            return f'<span>{inner()}</span>' if t.text else ''
        if name in ('p', 'ul', 'li', 'dl', 'dt', 'dd', 'blockquote', 'nav', 'em', 'strong'):
            return f'<{name}>{inner()}</{name}>\n'
        return inner()

    body = ''.join(render(t) for t in section.children).strip()
    # Fail loudly if a new canvas widget loses text, including SVG labels.
    result = BeautifulSoup(body, 'html.parser')
    for caption in result.select('figcaption'):
        caption.decompose()
    compact = lambda text: re.sub(r'\s+', '', text)
    if compact(section.h2.text + result.text) != compact(section.text):
        raise ValueError(f"Text changed in {section['id']}")
    return body


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('dump', type=Path)
    parser.add_argument('--book', help='Book key, inferred from pN-light.dom.html by default')
    parser.add_argument('--section', action='append', help='Import only this section ID. Repeat as needed.')
    parser.add_argument('--first-figure', type=int, help='First figure suffix for an incomplete dump')
    parser.add_argument('--check', action='store_true', help='Check the conversion without writing files')
    args = parser.parse_args()
    key = args.book or args.dump.name.split('-')[0]
    directory, = [d for d in BOOKS.iterdir() if d.name.partition('-')[2] == key]
    book = json.loads((directory / 'book.json').read_text())
    dom = BeautifulSoup(args.dump.read_text(), 'html.parser')
    sections = [s for s in dom.select('section[id]') if s.find('h2', recursive=False)]
    # Manifest filenames keep the public URLs independent of canvas IDs.
    chapters = {c['title']: c for c in book['chapters']}
    links = {}
    for section in sections:
        sid = section['id']
        chapter = chapters[section.h2.text.strip()]
        links[sid] = (Path(chapter['file']).stem.partition('-')[2] if chapter.get('file')
                      else SLUGS.get(sid, sid))
    if not sections or set(args.section or []) - links.keys():
        parser.error('Missing chapter section')
    first = args.first_figure
    if first is None:
        first = 1
        if key == 'p1':
            first = 0
            for sid, layouts in LAYOUTS.items():
                if sid == sections[0]['id']:
                    break
                first += len(layouts)
    for section in sections:
        sid = section['id']
        count = len(section.select('svg[aria-label]'))
        if not args.section or sid in args.section:
            title = section.h2.text.strip()
            chapter = chapters[title]
            slug = links[sid]
            if not re.fullmatch('[a-zA-Z0-9_-]+', slug):
                raise ValueError(slug)
            meta = dict(id=chapter['id'], book=key, n=chapter['n'], slug=slug,
                        title=title, source=book['source'], section=sid)
            body = convert(section, book, links, first)
            target = directory / 'chapters' / f"{chapter['n']:02d}-{slug}.html"
            plates = BeautifulSoup(body, 'html.parser').select('figure[data-layout]')
            views = {f['data-fig']: narrow(f['data-layout'], str(f.svg)) for f in plates}
            if not args.check:
                if views:
                    compact = BOOKS.parent / 'plates' / (chapter['id'] + '.json')
                    compact.parent.mkdir(exist_ok=True)
                    compact.write_text(json.dumps(dict(chapter=chapter['id'], views=views),
                                                  indent=2, ensure_ascii=False) + '\n')
                target.parent.mkdir(exist_ok=True)
                target.write_text('---\n' + json.dumps(meta, indent=1, ensure_ascii=False) + '\n---\n' + body + '\n')
            print(sid, count, target.name)
        first += count


if __name__ == '__main__':
    main()
