#!/usr/bin/env python3
"""Build content/books/5-ll/chapters/01-fib-live-btc.html from lesson.md plus generated figures.
The lesson text is copied character for character. Figures and the lab are marked data-ours."""
import json, subprocess, sys, csv, html
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
L = ROOT / 'content/lessons'
OUT = ROOT / 'content/books/5-ll/chapters/01-fib-live-btc.html'
meta = {"id": "ll-ch1", "book": "ll", "n": 1, "slug": "fib-live-btc", "source": "/workspace/trading-lessons/fib-lesson/lesson.md"}
subprocess.run([sys.executable, str(ROOT / 'tools/import-lesson.py'), str(L / 'lesson.md'), str(OUT), json.dumps(meta)], check=True, stdout=subprocess.DEVNULL)
subprocess.run([sys.executable, str(ROOT / 'tools/fib-figures.py')], check=True, stdout=subprocess.DEVNULL)
figs = json.loads((L / 'figures.json').read_text(encoding='utf8'))
lesson = (L / 'lesson.md').read_text(encoding='utf8')
E = lambda s: html.escape(s, quote=True)
def need(s):
    if s not in lesson: raise SystemExit('Not in lesson: ' + s)
    return s

rows = list(csv.DictReader(open(L / 'btc_15m_okx_dec12-15.csv', encoding='utf8')))
start = next(i for i, r in enumerate(rows) if r['time_et'] == '2026-12-15 11:00')
data = dict(
  candles=[[r['time_et'], float(r['open']), float(r['high']), float(r['low']), float(r['close'])] for r in rows[start:]],
  high=dict(t='2026-12-15 13:00', p=45850), low=dict(t='2026-12-15 19:00', p=44100), rej=dict(t='2026-12-15 23:00', p=45222),
  levels=[dict(label=need(s), price=p) for s, p in (('23.6% = 44,513', 44513), ('38.2% = 44,769', 44769), ('50% = 44,975', 44975), ('61.8% = 45,182', 45182), ('65% = 45,238', 45238), ('78.6% = 45,476', 45476))],
  gp=[45182, 45238],
  bounce=[
    dict(name='Overnight', ret=100, retLabel=need('~100%+ (full)'), peak=46150, mean=need('Strong bounce. Buyers fully reclaimed the drop')),
    dict(name='Morning', ret=80, retLabel='~80%', peak=45850, mean=need('Still strong, but it stopped short of a full retrace')),
    dict(name='Afternoon', ret=64, retLabel='~64%', peak=45222, mean=need('Weaker. Rejected inside the golden pocket.')),
  ])
need('~80%'); need('~64%')
steps = [
  ('Find the swing', need('Find a clear, completed swing. One big move with an obvious start and end.'), need('Anchor on the wick tips, not the candle bodies.'), 'Look at the two ringed points. They are the 45,850 high and the 44,100 low.'),
  ('Draw from high to low', need('Downtrend: drag the fib tool from the swing HIGH to the swing LOW.'), need('Uptrend: from the swing LOW to the swing HIGH.'), 'Drag the dot at 45,850 down to the dot at 44,100. You can start at either dot. You can also press Next.'),
  ('Levels appear', need('Read the levels as zones, not exact lines.'), need('Formula (downtrend bounce): level = low + (high - low) × ratio.'), 'Each line shows the price that the lesson states.'),
  ('Golden pocket', need('61.8%–65% = the "golden pocket", the most-watched zone'), need('61.8% = 45,182'), 'The band runs from 45,182 to 45,238.'),
  ('Price reacts', need('Weaker. Rejected inside the golden pocket. Price ~44,933 at 11:45 PM'), need('Rejection: long upper wicks, shooting star or bearish engulfing at the level means sellers are defending it.'), 'Press Replay. Or move the slider. Watch the candles after the low.'),
]
li = ''.join(f'<li id="fib-step-{i+1}" data-step="{i+1}"><strong>{E(a)}</strong><p>{E(b)}</p><p class="note">{E(c)}</p><p class="hint">{E(d)}</p></li>' for i, (a, b, c, d) in enumerate(steps))
lab = (f'<h3 id="fib-lab" data-ours>Try it: draw the afternoon fib</h3>'
       f'<section class="fib-lab" data-fib-lab data-ours aria-labelledby="fib-lab">'
       f'<noscript><p class="hint">This step-through needs JavaScript. Fig. L.2 shows the finished fib.</p></noscript>'
       f'<ol class="fib-steps">{li}</ol>'
       f'<div class="fib-ui" hidden><div class="fib-chart-box"></div>'
       f'<div class="fib-panel"><div aria-live="polite" aria-atomic="true"><p class="label"></p><h4></h4><p class="line"></p><p class="note"></p><p class="hint"></p></div>'
       f'<div class="fib-replay" hidden><button type="button" class="replay">Replay</button>'
       f'<label>Candles after the low <input type="range" min="0" max="18" value="0" aria-label="Candles after the low"></label></div>'
       f'<div class="controls"><button type="button" class="back">Back</button><button type="button" class="next primary">Next</button></div></div>'
       f'<div class="timeline" role="group" aria-label="Fib steps">' + ''.join(f'<button type="button" aria-label="Step {i+1}: {E(s[0])}"><span>{i+1}</span></button>' for i, s in enumerate(steps)) + '</div>'
       f'<p class="step-help">Use the left and right arrow keys to change the step.</p></div>'
       f'<script type="application/json" id="fib-data">{json.dumps(data, ensure_ascii=False).replace("</", "<\\/")}</script></section>')
bounce_extra = ('<div class="fib-toggle" role="group" aria-label="Chart view" hidden><button type="button" aria-pressed="true" data-view="ret">Retracement</button>'
                '<button type="button" aria-pressed="false" data-view="peak">Peak price</button></div>'
                '<p class="fib-readout" aria-live="polite" hidden></p>')
import re
fig_l3 = figs['L.3'].replace('</div><figcaption>', '</div>' + bounce_extra + '<figcaption>', 1)
fig_l3 = fig_l3.replace('<figure class="plate fib-plate"', '<figure class="plate fib-plate" data-fib-bounce', 1)

body = OUT.read_text(encoding='utf8')
def put_before(marker, add):
    global body
    assert body.count(marker) == 1, marker
    body = body.replace(marker, add + marker)
def put_after(marker, add):
    global body
    assert body.count(marker) == 1, marker
    body = body.replace(marker, marker + add)
put_before('<div class="table-scroll"', figs['L.1'])
put_after('<li>78.6% = 45,476</li></ul>', figs['L.2'] + lab)
put_before('<h3>6. ', fig_l3)
OUT.write_text(body, encoding='utf8')
print('chapter written', len(body))
