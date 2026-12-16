#!/usr/bin/env python3
"""Build the static (JS-off) figures of the Fibonacci live lesson from the CSV and the lesson values.
Every candle comes from btc_15m_okx_dec12-15.csv. Level labels are the lesson's own strings."""
import csv, json, html, re
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
L = ROOT / 'content/lessons'
rows = list(csv.DictReader(open(L / 'btc_15m_okx_dec12-15.csv', encoding='utf8')))
for r in rows:
    for k in ('open', 'high', 'low', 'close'): r[k] = float(r[k])
idx = {r['time_et']: i for i, r in enumerate(rows)}
lesson = (L / 'lesson.md').read_text(encoding='utf8')

def need(s):
    if s not in lesson: raise SystemExit('Not in lesson: ' + s)
    return s

# Swing anchors: lesson price, time, CSV field. Prices in the lesson are rounded to whole dollars.
SWINGS = [
  dict(n=1, name='Overnight', hi=('2026-12-14 19:00', 45885), lo=('2026-12-15 01:45', 43652), pk=('2026-12-15 07:30', 46150)),
  dict(n=2, name='Morning',   hi=('2026-12-15 07:30', 46150), lo=('2026-12-15 10:15', 44620), pk=('2026-12-15 13:00', 45850)),
  dict(n=3, name='Afternoon', hi=('2026-12-15 13:00', 45850), lo=('2026-12-15 19:00', 44100), pk=('2026-12-15 23:00', 45222)),
]
LEVELS = [('23.6% = 44,513', 44513), ('38.2% = 44,769', 44769), ('50% = 44,975', 44975),
          ('61.8% = 45,182', 45182), ('65% = 45,238', 45238), ('78.6% = 45,476', 45476)]
for s, _ in LEVELS: need(s)
GP = ('45,182', '45,238'); REJ = '45,222'; LAST = '~44,933'
for s in GP + (REJ,): need(s)

def fmt(n): return f'{n:,.0f}'
E = html.escape
INK, INK2, COB, LINE = 'var(--ink)', 'var(--ink-2)', 'var(--cobalt)', 'var(--line)'

def candles(out, rows_, x0, x1, y, i_from, i_to, minw=1.2):
    n = i_to - i_from + 1
    step = (x1 - x0) / n
    w = max(minw, step * 0.62)
    for i in range(i_from, i_to + 1):
        r = rows_[i]; x = x0 + (i - i_from + 0.5) * step
        up = r['close'] >= r['open']
        col = COB if up else INK
        out.append(f'<line x1="{x:.1f}" x2="{x:.1f}" y1="{y(r["high"]):.1f}" y2="{y(r["low"]):.1f}" stroke="{col}" stroke-width="1"/>')
        top, bot = y(max(r['open'], r['close'])), y(min(r['open'], r['close']))
        h = max(1.0, bot - top)
        fill = COB if up else INK
        out.append(f'<rect x="{x - w/2:.1f}" y="{top:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{fill}"/>')
    return step

def badge(out, x, y, n, r=11):
    out.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{COB}"/>')
    out.append(f'<text x="{x:.1f}" y="{y + 4.5:.1f}" fill="var(--card)" font-size="{max(13, getattr(text, 'minsize', 13))}" font-weight="700" text-anchor="middle">{n}</text>')

def text(out, x, y, s, fill=INK, size=13, anchor='start', weight=500, mono=True, extra=''):
    size = max(size, getattr(text, 'minsize', 0))
    fam = ' style="font-family:var(--mono)"' if mono else ''
    out.append(f'<text x="{x:.1f}" y="{y:.1f}" fill="{fill}" font-size="{size}" font-weight="{weight}" text-anchor="{anchor}"{fam}{extra}>{E(s)}</text>')

def price_axis(out, y, ticks, x_axis, x_right, small):
    for p in ticks:
        out.append(f'<line x1="{x_axis}" x2="{x_right}" y1="{y(p):.1f}" y2="{y(p):.1f}" stroke="{LINE}" stroke-width="1"/>')
        text(out, x_axis - 6, y(p) + 4, fmt(p), INK2, 12, 'end')

def time_axis(out, i_from, i_to, x0, step, yb, every_hours=6, small=False):
    for i in range(i_from, i_to + 1):
        t = rows[i]['time_et']; hh, mm = t[11:13], t[14:16]
        if mm != '00': continue
        h = int(hh)
        if small and h != 0: continue
        if not small and h % every_hours: continue
        x = x0 + (i - i_from + 0.5) * step
        lab = f'{int(t[8:10])} Dec' if h == 0 else f'{h:02d}:00'
        text(out, x, yb, lab, INK2, 12, 'middle')

def overview(small=False):
    text.minsize = 17 if small else 17
    W, H = (420, 640) if small else (960, 560)
    L_, R = (66, 372) if small else (84, 876)
    T, B = 46, H - 44
    pmin, pmax = 43000, 49000
    y = lambda p: B - (p - pmin) / (pmax - pmin) * (B - T)
    o = [f'<svg class="fib-chart" viewBox="0 0 {W} {H}" role="img" aria-label="BTC 15-minute candles from Dec 12 to Dec 15 with the three drop-and-bounce swings numbered 1 to 3">']
    price_axis(o, y, range(43000, 49001, 1000), L_, R, small)
    step = candles(o, rows, L_, R, y, 0, len(rows) - 1, 0.8)
    time_axis(o, 0, len(rows) - 1, L_, step, H - 16, 6 if not small else 12, small)
    text(o, L_, 24, 'OKX BTC-USDT perpetual · 15-minute · ET', INK2, 13)
    for s in SWINGS:
        ih, il, ip = idx[s['hi'][0]], idx[s['lo'][0]], idx[s['pk'][0]]
        X = lambda i: L_ + (i + 0.5) * step
        pts = f'{X(ih):.1f},{y(s["hi"][1]):.1f} {X(il):.1f},{y(s["lo"][1]):.1f} {X(ip):.1f},{y(s["pk"][1]):.1f}'
        o.append(f'<polyline points="{pts}" fill="none" stroke="{COB}" stroke-width="1.6" stroke-dasharray="5 4" opacity=".9"/>')
        for i, p, lab, dy in ((ih, s['hi'][1], fmt(s['hi'][1]), -9), (il, s['lo'][1], fmt(s['lo'][1]), 18), (ip, s['pk'][1], fmt(s['pk'][1]), -9)):
            o.append(f'<circle cx="{X(i):.1f}" cy="{y(p):.1f}" r="3.2" fill="{COB}"/>')
        # numbered badge at the drop low
        badge(o, X(il), y(s['lo'][1]) + (34 if not small else 36), s['n'])
        text(o, X(il), y(s['lo'][1]) + (62 if not small else 64), s['name'], INK, 13, 'middle', 700)
        # price labels
        pass
    lab_pos = [
        ('45,885', '2026-12-14 19:00', 45885, -14, 'end'),
        ('46,150', '2026-12-15 07:30', 46150, -16, 'middle'),
        ('45,850', '2026-12-15 13:00', 45850, -16, 'middle'),
        ('43,652', '2026-12-15 01:45', 43652, 20, 'end'),
        ('44,620', '2026-12-15 10:15', 44620, 22, 'middle'),
        ('44,100', '2026-12-15 19:00', 44100, 6, 'end'),
        ('45,222', '2026-12-15 23:00', 45222, -16, 'end'),
    ]
    if small:
        lab_pos = []
    if False:
        lab_pos = [
            ('45,885', '2026-12-14 19:00', 45885, -14, 'end'),
            ('46,150', '2026-12-15 07:30', 46150, -34, 'middle'),
            ('45,850', '2026-12-15 13:00', 45850, -32, 'start'),
            ('43,652', '2026-12-15 01:45', 43652, -14, 'end'),
            ('44,620', '2026-12-15 10:15', 44620, 24, 'start'),
            ('44,100', '2026-12-15 19:00', 44100, 6, 'start'),
            ('45,222', '2026-12-15 23:00', 45222, -14, 'middle'),
        ]
    step_all = (R - L_) / len(rows)
    for lab, t, p, dy, anc in lab_pos:
        xx = L_ + (idx[t] + 0.5) * step_all
        dx = {'start': 8, 'end': -8, 'middle': 0}[anc]
        text(o, xx + dx, y(p) + dy, lab, COB if lab in ('43,652', '44,620', '44,100') else INK, 13, anc, 700)
    # last price
    last = rows[-1]; xl = L_ + (len(rows) - 0.5) * step
    pass
    o.append('</svg>')
    return ''.join(o)

def afternoon(small=False, interactive=False):
    i0 = idx['2026-12-15 11:00']; i1 = len(rows) - 1
    text.minsize = 17
    if small:
        W = 420; L_, R = 66, 404; T = 44
        plot_b = 420; H = plot_b + 40 + 4 * 26 + 10
    else:
        W, H = 960, 580; L_, R = 84, 740; T = 40; plot_b = H - 44
    B = plot_b
    pmin, pmax = 43900, 46050
    y = lambda p: B - (p - pmin) / (pmax - pmin) * (B - T)
    lab = 'Afternoon fib: high 45,850, low 44,100, golden pocket 45,182 to 45,238, rejection at 45,222'
    o = [f'<svg class="fib-chart" viewBox="0 0 {W} {H}" role="img" aria-label="{lab}">']
    o.append(f'<rect class="gp-band" x="{L_}" y="{y(45238):.1f}" width="{R - L_}" height="{y(45182) - y(45238):.1f}" fill="var(--cobalt-soft)"/>')
    for s_, p in LEVELS:
        gp = p in (45182, 45238)
        o.append(f'<line class="fib-level" x1="{L_}" x2="{R}" y1="{y(p):.1f}" y2="{y(p):.1f}" stroke="{COB if gp else INK2}" stroke-width="{1.4 if gp else 1}" stroke-dasharray="{"" if gp else "4 4"}"/>')
        if not small:
            dy = {45238: -3, 45182: 17}.get(p, 5)
            text(o, R + 8, y(p) + dy, s_, COB if gp else INK, 12, 'start', 700 if gp else 500)
    if not small:
        text(o, R - 8, y(45182) + 24, 'golden pocket', COB, 12, 'end', 700)
    for p in (45850, 44100):
        o.append(f'<line x1="{L_}" x2="{R}" y1="{y(p):.1f}" y2="{y(p):.1f}" stroke="{INK}" stroke-width="1"/>')
    step = candles(o, rows, L_, R, y, i0, i1, 2.0)
    X = lambda i: L_ + (i - i0 + 0.5) * step
    time_axis(o, i0, i1, L_, step, B + 26, 3, False)
    ih, il, ip = idx['2026-12-15 13:00'], idx['2026-12-15 19:00'], idx['2026-12-15 23:00']
    o.append(f'<polyline points="{X(ih):.1f},{y(45850):.1f} {X(il):.1f},{y(44100):.1f} {X(ip):.1f},{y(45222):.1f}" fill="none" stroke="{COB}" stroke-width="1.6" stroke-dasharray="5 4"/>')
    for i, p in ((ih, 45850), (il, 44100)):
        o.append(f'<circle cx="{X(i):.1f}" cy="{y(p):.1f}" r="4.5" fill="var(--card)" stroke="{COB}" stroke-width="2"/>')
    text(o, X(ih) + 8, y(45850) - 10, '45,850', INK, 13, 'start', 700)
    text(o, X(il) + 10, y(44100) + 20, '44,100', INK, 13, 'start', 700)
    o.append(f'<circle class="rej" cx="{X(ip):.1f}" cy="{y(45222):.1f}" r="7" fill="none" stroke="{COB}" stroke-width="2"/>')
    text(o, X(ip) - 12, y(45222) - (26 if small else 16), REJ, COB, 13, 'end', 700)
    text(o, L_, 24, 'Afternoon swing · 15-minute · ET', INK2, 13)
    if small:
        # level key under the chart, two columns
        yy = B + 62
        text(o, L_, yy - 26, 'golden pocket', COB, 12, 'start', 700)
        order = [LEVELS[5], LEVELS[4], LEVELS[3], LEVELS[2], LEVELS[1], LEVELS[0]]
        for k, (s_, p) in enumerate(order):
            col, rown = divmod(k, 3)
            gp = p in (45182, 45238)
            text(o, L_ + col * 180, yy + rown * 26, s_, COB if gp else INK, 12, 'start', 700 if gp else 500)
    o.append('</svg>')
    return ''.join(o)

def bounce(small=False):
    text.minsize = 17 if small else 17
    W, H = (420, 490) if small else (900, 450)
    base = H - 90; top = 100 if small else 70
    cols = [dict(name='Overnight', pct=100, lab='~100%+ (full)', peak='46,150', low='43,652'),
            dict(name='Morning', pct=80, lab='~80%', peak='45,850', low='44,620'),
            dict(name='Afternoon', pct=64, lab='~64%', peak='45,222', low='44,100')]
    for c in cols: need(c['lab']) if c['lab'] != '~80%' else need('~80%')
    o = [f'<svg class="fib-chart" viewBox="0 0 {W} {H}" role="img" aria-label="Bounce retracement by swing: ~100%+ (full), ~80%, ~64%, with lower highs 46,150, 45,850, 45,222">']
    left = 40; right = W - 30
    cw = (right - left) / 3
    maxh = base - top
    o.append(f'<line x1="{left}" x2="{right}" y1="{base}" y2="{base}" stroke="{INK2}" stroke-width="1"/>')
    # 100% reference
    o.append(f'<line x1="{left}" x2="{right}" y1="{base - maxh}" y2="{base - maxh}" stroke="{LINE}" stroke-width="1" stroke-dasharray="4 4"/>')
    pts = []
    for k, c in enumerate(cols):
        cx = left + cw * (k + 0.5); bw = min(96, cw * 0.42)
        h = maxh * c['pct'] / 100
        shade = [COB, COB, COB][k]
        op = [1, .72, .45][k]
        o.append(f'<rect x="{cx - bw/2:.1f}" y="{base - h:.1f}" width="{bw:.1f}" height="{h:.1f}" rx="6" fill="{shade}" opacity="{op}"/>')
        text(o, cx, base - h - 14, c['lab'], INK, 18 if not small else 15, 'middle', 800, False)
        badge(o, cx, base + 24, k + 1)
        text(o, cx, base + 52, c['name'], INK, 14, 'middle', 700)
        text(o, cx, base + 72, 'peak ' + c['peak'], INK2, 13, 'middle')
        pts.append((cx + bw / 2 + 6, base - h))
    # lower highs line across bar tops
    o.append(f'<polyline points="{" ".join(f"{x:.1f},{yy:.1f}" for x, yy in pts)}" fill="none" stroke="{INK}" stroke-width="1.2" stroke-dasharray="3 4" opacity=".6"/>')
    if small:
        text(o, left, 26, 'Retracement of each bounce', INK2, 13)
        text(o, left, 50, 'Lower highs: 46,150, 45,850, 45,222', INK2, 13)
    else:
        text(o, left, 30, 'Retracement of each bounce · lower highs: 46,150, then 45,850, then 45,222', INK2, 13)
    o.append('</svg>')
    return ''.join(o)

def figure(n, title, wide, narrow=None, extra=''):
    cap = f'<figcaption><span class="fig-no">Fig. {n}</span> {E(title)}</figcaption>'
    nw = f'<div class="fib-narrow">{narrow}</div>' if narrow else ''
    return f'<figure class="plate fib-plate" data-fig="{n}"><div class="plate-art">{wide}{nw}</div>{extra}{cap}</figure>'

def pair(fn):
    return fn(False), fn(True)

figs = {}
w, n = pair(overview); figs['L.1'] = figure('L.1', 'BTC 15-minute candles, Dec 12 to Dec 15, with the three drop-and-bounce swings', w, n)
w, n = pair(lambda s: afternoon(s)); figs['L.2'] = figure('L.2', 'Afternoon fib drawn from the 45,850 high and the 44,100 low, with the golden pocket and the 45,222 rejection', w, n)
w, n = pair(bounce); figs['L.3'] = figure('L.3', 'Bounce size by swing and the lower highs', w, n)
(L / 'figures.json').write_text(json.dumps(figs, ensure_ascii=False, indent=1), encoding='utf8')

# data for the interactive charts
data = dict(candles=[[r['time_et'], r['open'], r['high'], r['low'], r['close']] for r in rows], swings=SWINGS,
            levels=[dict(label=s, price=p) for s, p in LEVELS], gp=[45182, 45238], rejection=dict(time='2026-12-15 23:00', price=45222),
            afternoonFrom='2026-12-15 11:00')
(L / 'chart-data.json').write_text(json.dumps(data, ensure_ascii=False), encoding='utf8')
print('figures', list(figs), 'candles', len(rows))
