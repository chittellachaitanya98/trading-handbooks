"""Build narrow views from a canonical plate. Keep the original label strings."""
from collections import Counter
from html import escape

from bs4 import BeautifulSoup
from liquidity import VIEWS


def art(box, *nodes):
    return f'<svg viewBox="{box}" aria-hidden="true">' + ''.join(map(str, nodes)) + '</svg>'


def lines(labels):
    return ''.join(f'<div>{escape(t.text)}</div>' for t in labels)


def panel(content):
    return f'<div class="panel">{content}</div>'


def flow(svg):
    result = ''
    for group in svg.find_all('g', recursive=False):
        n, title, *detail = group.select('text')
        y = int(group.circle['cy'])
        x = int(group.circle['cx'])
        half = max(16, int(group.circle['r']) + 1)
        badge = art(f'{x-half} {y-half} {2*half} {2*half}', group.circle, n)
        result += panel(badge + '<div>' + lines([title, *detail]) + '</div>')
        if group.path:
            if svg['viewbox'].split()[2] == '460':
                result += art(f'238 {y+35} 30 30', group.path)
            else:
                result += art(f'265 {y+40} 30 24', group.path)
    return result


def anatomy(svg):
    return ''.join(art(f'{x} 0 304 280', group)
                   for x, group in zip((18, 248), svg.find_all('g', recursive=False))) + lines(
                       svg.find_all('text', recursive=False))


def stories(svg):
    result = ''
    for i, group in enumerate(svg.find_all('g', recursive=False)):
        candle = art(f'18 {i*140} 64 140', group.line, group.rect)
        result += panel(candle + '<div>' + lines(group.select('text')) + '</div>')
    return result


def chart(svg, layout):
    # Keep numbered markers at their data coordinates. Let the long keys wrap.
    labels = svg.find_all('text', recursive=False)
    before, after = lines(labels[:1]), ''
    if layout == 'momentum':
        before += lines(labels[1:2])
        labels[2]['font-size'] = '23'
        labels[2]['y'] = '296'
        for group in svg.find_all('g', recursive=False):
            if len(group.select('text')) > 1:
                after += panel(lines(group.select('text')))
                group.extract()
        remove = labels[:2]
        box = '0 22 560 374'
    elif layout == 'zones':
        after = lines(labels[1:])
        remove = labels
        for rect in svg.select('rect[width="14"]'):
            rect.extract()
        box = '0 32 560 286'
    else:
        before += '<div class="levels">' + lines(labels[1:3]) + '</div>'
        after = lines(labels[3:])
        remove = labels
        box = '0 28 560 260'
    for node in remove:
        node.extract()
    for badge in svg.select('g > text'):
        badge['font-size'] = '23'
        badge['y'] = str(float(badge.parent.circle['cy']) + 8)
        badge.parent.circle['r'] = '16'
    return before + art(box, svg.decode_contents()) + after


def formula(svg):
    # Expand the lower three boxes while keeping the two incoming arrows.
    title = svg.find('text')
    before = lines([title])
    title.extract()
    for group in svg.select('g'):
        if group.rect['width'] == '320':
            group.rect['width'], group.rect['x'] = '422', '69'
        for label in group.select('text'):
            label['font-size'] = '23'
    # Route the bypass arrow around the wider boxes.
    svg.select('path')[-2]['d'] = 'M491 173 H530 V371'
    svg.select('path')[-1]['d'] = 'M530 371 H493 M502 365 L493 371 L502 377'
    return before + art('0 21 560 390', svg.decode_contents())


def regimes(svg):
    axis = ''.join(str(g) for g in svg.find_all('g', recursive=False))
    result = ''
    for i in range(3):
        x = 56 + 160*i
        marks = [t for t in svg.find_all(recursive=False) if t.get('x') in (str(x), str(x+70))]
        result += art('0 10 222 410', axis, f'<g transform="translate({-160*i} 0)">', *marks, '</g>')
    return result + lines(svg.select('text')[-1:])


def divergence(svg):
    result = ''
    for i, group in enumerate(svg.find_all('g', recursive=False)):
        title, price, rsi, note = group.find_all('text', recursive=False)
        result += lines([title])
        for node in (title, price, rsi, note):
            node.extract()
        for label in group.select('text'):
            label['font-size'] = '14'
        for x, label in [(0, price), (280, rsi)]:
            # Crop each half separately so the price and RSI labels stay legible.
            result += lines([label]) + art(f'{x} {26+i*218} 280 160', group)
        result += lines([note])
    return result


def badges(svg, size):
    for badge in svg.select('circle'):
        label = badge.parent.find('text')
        label['font-size'] = str(size)
        label['y'] = str(float(badge['cy']) + size * .35)
        badge['r'] = str(round(size * .73))


def pattern(svg):
    badges(svg, 23)
    labels = svg.find_all('text', recursive=False)
    # Keep the shoulder and bottom names next to their swing points.
    local = {'Left shoulder': 88, 'Head': 23, 'Right shoulder': 88,
             'Low 1': 259, 'Low 2': 259, 'Neckline': None}
    key = ''
    for label in labels:
        if label.text in local:
            label['font-size'] = '23'
            if local[label.text]:
                label['y'] = str(local[label.text])
        else:
            key += lines([label.extract()])
    return art('0 -6 560 312', svg.decode_contents()) + '<div class="pattern-key">' + key + '</div>'


def comparison(svg):
    badges(svg, 20)
    sides = [[], []]
    side = 0
    for node in svg.find_all(recursive=False):
        if node.name == 'text' and node['x'] == '470' and node['y'] == '22':
            side = 1
        sides[side].append(node)
    result = ''
    for i, nodes in enumerate(sides):
        title = nodes.pop(0)
        graphics, notes, keys = [], [], {}
        for node in nodes:
            if node.name != 'text':
                graphics.append(node)
            elif int(node['y']) >= 360:
                notes.append(node)
            elif node.get('font-size') == '13':
                keys[graphics[-1].find('text').text] = node
            else:
                node['font-size'] = '20'
                if node.text == 'Stop orders':
                    node['x'], node['y'] = '12', '303'
                graphics.append(node)
        body = lines([title]) + art(f'{460*i} 4 450 345', *graphics)
        for note in notes:
            key = keys.get(note.text.split()[0])
            body += '<div class="plot-note">' + (lines([key]) if key else '') + lines([note]) + '</div>'
        result += '<div class="plot">' + body + '</div>'
    return result


def ladder(svg):
    asks, spread, bids, buy, sell, absorbs, title, price, wall, cvd, *notes = svg.find_all('text', recursive=False)
    rows = lines([asks])
    for i, group in enumerate(svg.find_all('g', recursive=False)):
        if i == 5:
            rows += '<div class="spread">' + lines([spread]) + '</div>'
        level, amount = group.select('text')
        rect = group.rect
        rect['x'] = str(110 - float(rect['width'])) if i >= 5 else '0'
        rect['y'] = '0'
        bar = art('0 0 110 22', rect)
        side = 'bid' if i >= 5 else 'ask'
        values = f'<span>{escape(level.text)}</span>{bar}<span>{escape(amount.text)}</span>'
        if i == 4:
            values += lines([buy])
        if i == 7:
            values += lines([sell, absorbs])
        rows += f'<div class="explorer-row {side}">{values}</div>'
    traces = svg.select('polyline')
    detail = (lines([title, price]) + art('585 70 306 104', traces[0], svg.line)
              + lines([wall, cvd]) + art('585 235 306 127', traces[1]) + lines(notes))
    return '<div class="ladder">' + rows + lines([bids]) + '</div><div class="traces">' + detail + '</div>'


def chain(svg):
    call, strike, put, call_oi, put_oi, resistance, support, *notes = svg.find_all('text', recursive=False)
    header = '<div>' + lines([call, call_oi]) + '</div>' + lines([strike]) + '<div>' + lines([put, put_oi]) + '</div>'
    result = '<div class="strikes"><div>' + header + '</div>'
    for group in svg.find_all('g', recursive=False):
        level, a, b, left, right, *mp = group.select('text')
        calls, puts, _ = group.select('rect')
        top = calls['y']
        # The original horizontal bars share the same 260-unit scale.
        def leg(rect, value, status, wall, x):
            label = lines([wall]) if int(wall['y']) == int(top) + 16 else ''
            return ('<div><span>' + escape(value.text) + '</span> ' + escape(status.text)
                    + art(f'{x} {top} 260 22', rect) + label + '</div>')
        result += ('<div>' + leg(calls, a, left, resistance, 80) +
                   '<div>' + lines([level, *mp]) + '</div>' + leg(puts, b, right, support, 480) + '</div>')
    return result + '</div>' + lines(notes)


def narrow(layout, markup):
    svg = BeautifulSoup(markup, 'html.parser').svg
    original = Counter(t.text for t in svg.select('text'))
    if layout in VIEWS:
        content = VIEWS[layout](svg)
    elif layout in ('zones', 'flip', 'momentum'):
        content = chart(svg, layout)
    else:
        content = dict(pattern=pattern, comparison=comparison, ladder=ladder, chain=chain,
                       flow=flow, anatomy=anatomy, stories=stories, formula=formula,
                       regimes=regimes, divergence=divergence)[layout](svg)
    rendered = BeautifulSoup(content, 'html.parser')
    if original - Counter(rendered.stripped_strings):
        raise ValueError(f'Missing narrow label in {layout}')
    role = 'group' if layout in VIEWS or layout in ('chain', 'comparison', 'ladder') else 'img'
    return f'<div class="narrow-art" role="{role}" aria-label="{escape(svg["aria-label"])}">{content}</div>'
