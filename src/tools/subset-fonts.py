"""Run after the HTML build, then rebuild to refresh the service worker hash."""
from pathlib import Path
from html import unescape
import subprocess
import sys
import types

# pyftsubset needs Brotli for WOFF2. Use Node's bundled codec on offline
# machines that have FontTools but lack the optional Python extension.
try:
    import brotli
except ImportError:
    def codec(data, mode=None):
        operation = ('brotliDecompressSync(data)' if mode is None else
                     'brotliCompressSync(data, {params:{[z.constants.BROTLI_PARAM_MODE]:%d}})' % mode)
        code = "const z=require('node:zlib'),data=require('node:fs').readFileSync(0);process.stdout.write(z." + operation + ")"
        return subprocess.check_output(['node', '-e', code], input=data)

    sys.modules['brotli'] = types.SimpleNamespace(
        decompress=codec, compress=codec, MODE_FONT=2, MODE_TEXT=1)

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
AXIS_LIMITS = {
    'Newsreader': {'wght': (300, 700), 'opsz': (12, 36)},
    'BricolageGrotesque': {'wght': (400, 800)},
}
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

root = Path(__file__).resolve().parents[1]
dist = root / 'dist-pages'
dest = root / 'assets/fonts'
if not (dist / 'index.html').exists():
    raise SystemExit('Run node tools/build.mjs first.')
chars = set(range(32, 127))
chars.update(map(ord, ' ‘’“”„…–—·•‹›«»©®™€£¥¢±×÷−'))
for path in dist.rglob('*'):
    if path.suffix in ('.html', '.json', '.css', '.js', '.webmanifest') and 'vendor' not in path.parts:
        chars.update(ord(c) for c in unescape(path.read_text()) if c.isprintable())
for path in sorted((root / 'assets/fonts-src').glob('*.woff2')):
    source = TTFont(path)
    out = dest / path.name
    subset.main([str(path), '--flavor=woff2', '--output-file=' + str(out),
                 '--unicodes=' + ','.join('%04X' % c for c in sorted(chars)),
                 '--layout-features=*', '--no-recalc-timestamp'])
    result = TTFont(out)
    assert set(source.getBestCmap()) & chars <= set(result.getBestCmap())
    # Limit variable axes to the ranges the CSS uses (L4 instancing keeps
    # rendering identical inside the range and drops unused deltas).
    limits = AXIS_LIMITS.get(path.name.split('-')[0])
    if limits and 'fvar' in result:
        result = instancer.instantiateVariableFont(result, limits)
        result.flavor = 'woff2'
        result.save(out)
        result = TTFont(out)
        assert set(source.getBestCmap()) & chars <= set(result.getBestCmap())
    print(path.name, path.stat().st_size, '->', out.stat().st_size)

# The source Latin fonts lack these marks. Draw the four simple UI symbols
# locally so readers need no system symbol fonts.
arrow = [(60, 405), (720, 405), (487, 638), (564, 715), (930, 350),
         (564, -15), (487, 62), (720, 295), (60, 295)]
shapes = {
    '→': arrow, '←': [(1000-x, y) for x, y in reversed(arrow)],
    '✓': [(65, 330), (160, 425), (395, 190), (840, 710), (940, 620), (400, -10)]
}
pen = TTGlyphPen(None)
glyphs = {'.notdef': pen.glyph()}
for mark, path in shapes.items():
    pen.moveTo(path[0])
    for point in path[1:]:
        pen.lineTo(point)
    pen.closePath()
    glyphs['uni%04X' % ord(mark)] = pen.glyph()
pen.moveTo((500, 690))
pen.qCurveTo((840, 690), (840, 350))
pen.qCurveTo((840, 10), (500, 10))
pen.qCurveTo((160, 10), (160, 350))
pen.qCurveTo((160, 690), (500, 690))
pen.closePath()
glyphs['uni25CF'] = pen.glyph()
fb = FontBuilder(1000, isTTF=True)
fb.setupGlyphOrder(list(glyphs))
fb.setupCharacterMap({int(k[3:], 16): k for k in list(glyphs)[1:]})
fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics({k: (1000, getattr(g, 'xMin', 0)) for k, g in glyphs.items()})
fb.setupHorizontalHeader(ascent=850, descent=-150)
fb.setupNameTable({'familyName': 'Desk Symbols', 'styleName': 'Regular'})
fb.setupOS2(sTypoAscender=850, sTypoDescender=-150, usWinAscent=850, usWinDescent=150)
fb.setupPost()
fb.font['head'].created = fb.font['head'].modified = 3700000000
fb.font.recalcTimestamp = False
fb.font.flavor = 'woff2'
fb.save(dest / 'DeskSymbols.woff2')
coverage = set().union(*(TTFont(p).getBestCmap() for p in dest.glob('*.woff2')))
missing = chars - coverage
if missing:
    raise SystemExit('Missing characters: ' + ''.join(chr(c) for c in sorted(missing)))
print(f'Checked {len(chars)} characters.')
