"""Responsive views for the 770-unit Book III plates."""
import json
import re
from html import escape


def art(box, *nodes, attrs='aria-hidden="true"'):
    return f'<svg viewBox="{box}" {attrs}>' + ''.join(map(str, nodes)) + '</svg>'


def words(labels):
    # Keep each source label intact, but let the browser wrap between words.
    return ' '.join(f'<span>{escape(t.text)}</span>' for t in labels)


def workflow(svg):
    boxes = []
    decisions = []
    for group in svg.find_all('g', recursive=False):
        labels = group.select('text')
        if len(labels) == 3:
            decisions.append(f'<div><strong>{words(labels[:1])}</strong> {words(labels[1:])}</div>')
            continue
        badge = ''
        if group.circle or len(labels) == 5:
            badge = f'<b>{escape(labels.pop(0).text)}</b>'
        arrow = ''
        if group.path:
            x, y = map(float, re.findall(r'[\d.]+', group.path['d'])[:2])
            arrow = art(f'{x-2} {y-14} 28 28', group.path)
        boxes.append(f'<div class="flow-box">{badge}<strong>{words(labels[:2])}</strong> '
                     f'{words(labels[2:])}{arrow}</div>')
    note = svg.find_all('text', recursive=False)
    result = f'<div class="flow-steps boxes-{len(boxes)}">{"".join(boxes)}</div>'
    if decisions:
        result += f'<strong>{words(note[:1])}</strong><div class="decisions">{"".join(decisions)}</div>'
    return result + (f'<div>{words(note[-1:])}</div>' if note else '')


def depth(svg):
    labels = svg.select('text')
    bars = svg.select('rect')
    result = ''
    for i, (a, b) in enumerate([(0, 2), (2, 4), (5, 6), (6, 8)]):
        if i == 2:
            result += f'<strong>{words(labels[4:5])}</strong> '
        bar = bars[i]
        result += (f'<div><strong>{words(labels[a:a+1])}</strong> '
                   + art(f'14 {int(bar["y"])-1} 742 36', bar) + words(labels[a+1:b]) + '</div>')
    return result + f'<div>{words(labels[8:])}</div>'


def pools(svg):
    labels = [t.extract() for t in svg.select('text')]
    for level, start in zip(svg.find_all('line', recursive=False), (3, 4, 5, 8), strict=True):
        level['data-level'] = labels[start].text
    # Keep the two rings on the source wicks. Show the keys above and below the plot.
    return (f'<div>{words(labels[11:])}</div><strong>{words(labels[1:3])}</strong> '
            + art('10 0 540 360', svg.decode_contents()) + f'<strong>{words(labels[:1])}</strong> '
            + '<div class="pool-key">' + ''.join(f'<div>{words(labels[i:j])}</div>'
                for i, j in [(3, 4), (4, 5), (5, 8), (8, 11)]) + '</div>')


def heatmap(svg):
    above, price, below, *legend = svg.find_all('text', recursive=False)
    background, *scale = svg.find_all('rect', recursive=False)
    *bands, candles, one, two, three, notes = svg.find_all('g', recursive=False)
    # Compress only the time axis. Keep leverage labels at their exact band heights.
    plot = [background, *(g.rect for g in bands), svg.line, candles]
    keys = [g.find('text') for g in bands] + [price]
    for label in keys:
        label['x'], label['font-size'] = '239', '15'
    for group in (one, two, three):
        circle, label = group.circle, group.find('text')
        label['x'] = circle['cx'] = str(float(circle['cx']) * .36)
        circle['r'], circle['fill'] = '11', '#fcfcfc'
        label['font-size'], label['y'] = '15', str(float(circle['cy']) + 5)
    chart = art('0 29 346 370', '<g transform="scale(.36 1)">', *plot, '</g>', *keys, one, two, three,
                attrs='role="img" aria-label="' + escape(' · '.join(t.text for t in keys)) + '"')
    return (f'<strong>{words([above])}</strong>' + chart + f'<strong>{words([below])}</strong> '
            + '<div class="heat-key">' + art('19 429 140 16', *scale) + words(legend) + '</div>'
            + ''.join(f'<div>{escape(t.text)}</div>' for t in notes.select('text')))


def quadrants(svg):
    high, low, up, down = svg.find_all('text', recursive=False)
    result = ''
    for i, group in enumerate(svg.find_all('g', recursive=False)):
        title, *detail, action = group.select('text')
        box, *bars = group.select('rect')
        icon = art(f'{int(box["x"])+240} {box["y"]} 70 134', *bars, group.path)
        direction = up if i < 2 else down
        volume = high if i % 2 == 0 else low
        result += (f'<div>{icon}<div>{words([direction])} · {words([volume])}</div>'
                   f'<strong>{words([title])}</strong> {words(detail)}<div>{words([action])}</div></div>')
    return result


def patterns(svg):
    result = ''
    for group in svg.find_all('g', recursive=False):
        box = group.rect.extract()
        title, level, volume, *notes = [t.extract() for t in group.select('text')]
        # Put the dashed level key outside the candles and keep price and volume aligned.
        graphic = art(f'{box["x"]} {int(box["y"])+26} 360 186', group)
        result += (f'<div><strong>{words([title])}</strong><div class="chart-key">{words([level, volume])}</div>'
                   + graphic + words(notes) + '</div>')
    return result


def profile(svg):
    groups = svg.find_all('g', recursive=False)
    bars = [g for g in groups if g.rect]
    notes = [g for g in groups if not g.rect]
    leaders = [line for line in svg.select('line') if line['y1'] == line['y2']]
    keys = {}
    legend = ''
    for line, note in zip(leaders, notes, strict=True):
        # Only the bars intersected by a source leader have a named node.
        y = float(line['y1'])
        index, = [i for i, group in enumerate(bars)
                  if float(group.rect['y']) <= y <= float(group.rect['y']) + float(group.rect['height'])]
        labels = note.select('text')
        keys[index] = ' '.join(t.text for t in labels)
        short = labels[0].text.split('(')[1].rstrip(')')
        legend += (f'<div data-row="{index}"><strong>{words(labels[:1])}</strong> '
                   f'{words(labels[1:])}</div>')
        bars[index]['data-key'] = short
    width = max(float(group.rect['width']) for group in bars)
    rows, chart = [], ''
    for i, group in enumerate(bars):
        rect = group.rect
        price = group.find('text').text
        rows.append(dict(values=[price], caption=keys.get(i, '')))
        bar = art(f'{rect["x"]} {rect["y"]} {width} {rect["height"]}', rect,
                  attrs='aria-hidden="true" preserveAspectRatio="none"')
        chart += (f'<div class="explorer-row"><span>{escape(price)}</span>{bar}'
                  f'<b>{escape(group.get("data-key", ""))}</b></div>')
    data = dict(rows=rows, initial=next(iter(keys)), placement='below')
    return (f'<div data-explorer="{escape(json.dumps(data))}" class="profile">'
            f'<div class="profile-bars">{chart}</div><div class="profile-key">{legend}</div></div>'
            + words(svg.find_all('text', recursive=False)))


VIEWS = dict(workflow=workflow, depth=depth, pools=pools, heatmap=heatmap,
             quadrants=quadrants, patterns=patterns, profile=profile)
