"""Offline checks for dist-pages. Run from site/ after the build."""
import hashlib
import json
import re
from pathlib import Path
from urllib.parse import unquote, urlsplit

from bs4 import BeautifulSoup

ROOT = Path('dist-pages').resolve()
CANVAS = Path('../book/work/v2')


def parse(path):
    return BeautifulSoup(path.read_text(), 'html.parser')


def compact(text):
    return re.sub(r'\s+', '', text)


def check_link(path, ref):
    if ref == 'data:,':
        return
    url = urlsplit(ref)
    assert not (url.scheme or url.netloc or ref.startswith('/')), (path, ref)
    target = (path.parent / unquote(url.path)).resolve() if url.path else path
    assert target.is_relative_to(ROOT) and target.is_file(), (path, ref)
    if url.fragment:
        assert unquote(url.fragment) in anchors[target], (path, ref)


assert {p.name for p in ROOT.iterdir()} == {
    'index.html', '404.html', 'contents', 'glossary', 'read', 'search-index.json',
    'assets', 'vendor', '.nojekyll', 'review', 'practice', 'offline.html',
    'manifest.webmanifest', 'sw.js'}
assert not (ROOT / '.nojekyll').read_bytes()
manifest = json.loads((ROOT / 'manifest.webmanifest').read_text())
assert manifest['start_url'] == manifest['scope'] == './'
assert manifest['name'] == 'The Trading Handbooks' and manifest['display'] == 'standalone'
for icon in manifest['icons']:
    check_link(ROOT / 'manifest.webmanifest', icon['src'])
    image = (ROOT / icon['src']).read_bytes()
    assert image.startswith(b'\x89PNG\r\n\x1a\n')
    width, height = int.from_bytes(image[16:20], 'big'), int.from_bytes(image[20:24], 'big')
    assert icon['sizes'] == f'{width}x{height}'
assert not (ROOT / 'assets/fonts-src').exists()
assert (ROOT / 'vendor/three.trim.min.js').is_file()
assert not (ROOT / 'vendor/three.module.min.js').exists()
clips = json.loads(Path('content/clips.json').read_text())
clip_dir = ROOT / 'assets/clips'
assert len(clips) == len({c['id'] for c in clips}) == 6
clip_files = {clip_dir / (c['id'] + '.' + ext) for c in clips
              for ext in ('mp4', 'poster.webp', 'poster.jpg', 'vtt')}
assert set(clip_dir.iterdir()) == clip_files
assert all(f.is_file() and f.stat().st_size and f.read_bytes() == Path(f.relative_to(ROOT)).read_bytes()
           for f in clip_files)
clip_bytes = sum(f.stat().st_size for f in clip_files)
assert clip_bytes < 30_000_000
assert 'assets/clips/' not in (ROOT / 'sw.js').read_text()
for path in ROOT.rglob('*'):
    if path.name != '.nojekyll':
        assert not path.name.startswith('.'), path
        if path.is_file():
            assert path.suffix in {'.html', '.js', '.css', '.woff2', '.png', '.webmanifest'} or path in clip_files or path in (ROOT / 'search-index.json', ROOT / 'vendor/LICENSES.txt'), path

pages = {p: parse(p) for p in ROOT.rglob('*.html')}
anchors = {}
for path, doc in pages.items():
    assert doc.select_one('link[rel=manifest]') and doc.select_one('link[rel=apple-touch-icon]')
    assert doc.select_one('meta[name=theme-color]')
    assert len(doc.select('link[rel=preload][as=font]')) <= 2
    assert all(script.has_attr('defer') for script in doc.select('script[src]'))
    for img in doc.select('img'):
        assert img.get('loading') == 'lazy' and img.get('decoding') == 'async'
    ids = [node['id'] for node in doc.select('[id]')]
    assert len(ids) == len(set(ids)), f'Duplicate ID in {path}'
    anchors[path] = set(ids)
for path, doc in pages.items():
    for link in doc.select('[href], [src]'):
        if link.name == 'a' and link.get('href', '').startswith(('https://', 'http://')):
            assert link.get('rel') == ['noopener'] and link.find_parent(class_='prose')
            assert not link.has_attr('ping') and not link.has_attr('src')
        else:
            check_link(path, link.get('href', link.get('src')))
    for label in doc.select('[aria-labelledby], [aria-describedby], [aria-controls]'):
        for attr in ('aria-labelledby', 'aria-describedby', 'aria-controls'):
            assert set(label.get(attr, '').split()) <= anchors[path], (path, attr, label)
for css in ROOT.rglob('*.css'):
    for asset in re.findall(r'(?:@import "|url\()([^")]+)', css.read_text()):
        check_link(css, asset)

records = json.loads((ROOT / 'search-index.json').read_text())
indexed = {r['href'] for r in records}
assert {'practice/index.html#practice', 'review/index.html#review',
        'offline.html#offline', 'contents/index.html#clips'} <= indexed
for item in records:
    check_link(ROOT / 'index.html', item['href'])
    assert item['anchor'] and item['href'].endswith('#' + item['anchor'])
for path, doc in pages.items():
    if not doc.article:
        continue
    entries = [r for r in records if r['href'].split('#')[0] == str(path.relative_to(ROOT))]
    found = {r['anchor'] for r in entries}
    for heading in doc.select('article h1, .prose h3[id], .prose figure'):
        assert heading['id'] in found, (path, heading['id'])
    for figure in doc.select('.prose figure:not(.clip)'):
        for outline in ('.outline', '.compact-outline'):
            link = doc.select_one(f'{outline} [data-anchor="{figure["id"]}"]')
            assert compact(link['title']) == compact(figure.figcaption.text)
            assert link.select_one('.fig-no') and len(link.text) <= 60
    text = compact(' '.join(s for r in entries for s in r['snippets']))
    for p in doc.select('.prose p, .prose li'):
        if p.find_parent(class_='study') or p.find('h3'):
            continue
        assert compact(p.text) in text, (path, p.text)


def check_clips():
    contents = pages[ROOT / 'contents/index.html']
    assert len(contents.select('.clip-list a')) == len(clips)
    assert sum(len(page.select('figure.clip')) for page in pages.values()) == len(clips)
    for clip in clips:
        cid = clip['id']
        anchor = 'clip-' + cid
        path, = [p for p, doc in pages.items() if doc.body.get('data-chapter') == clip['chapter']]
        page = pages[path]
        plate = page.select_one(f'figure.plate.clip#{anchor}')
        previous = plate.find_previous_sibling()
        assert previous is page.select_one('.prose figure') and previous['data-fig'] == clip['afterFigure']
        for outline in ('.outline', '.compact-outline'):
            assert page.select_one(f'{outline} a[href="#{anchor}"]').text == 'Explainer clip'
        href = str(path.relative_to(ROOT)) + '#' + anchor
        entry, = [r for r in records if r['href'] == href]
        assert entry['snippets'] == [line for scene in clip['transcript'] for line in scene]
        link = contents.select_one(f'.clip-list a[href="../{href}"]')
        assert link.span.text == clip['title'] and link.img['src'] == f'../assets/clips/{cid}.poster.webp'
        minutes, seconds = divmod(clip['duration_s'], 60)
        assert link.time.text == plate.time.text == f'{minutes}:{seconds:02d}'
        assert plate.summary.text == 'Transcript'
        assert [[p.text for p in li.select('p')] for li in plate.select('details li')] == clip['transcript']
        base = '../../../assets/clips/' + cid
        assert plate.select_one('img.clip-print')['src'] == base + '.poster.jpg'
        assert page.select_one('meta[property="og:image"]')['content'] == base + '.poster.jpg'
        assert 'poster' not in plate.video
        for video, attr in [(plate.video, 'data-poster'), (plate.noscript.video, 'poster')]:
            assert video[attr] == base + '.poster.webp'
            assert video.has_attr('controls') and video.has_attr('playsinline') and 'autoplay' not in video
            assert (video['preload'], video['width'], video['height']) == ('none', '1280', '720')
            assert video.source['src'] == video.a['href'] == base + '.mp4'
            assert video.source['type'] == 'video/mp4'
            assert video.track['src'] == base + '.vtt' and 'default' not in video.track
            assert (video.track['kind'], video.track['srclang'], video.track['label']) == ('captions', 'en', 'English')
    print(f'Checked {len(clips)} clips, transcripts, posters and captions ({clip_bytes:,} bytes).')


check_clips()
for item in pages[ROOT / 'glossary/index.html'].select('dl > div'):
    assert any(r['href'] == 'glossary/index.html#' + item['id'] for r in records)
for rule in pages[ROOT / 'index.html'].select('#golden-rules li'):
    assert any(r['href'] == 'index.html#' + rule['id'] for r in records)

rules = json.loads(Path('content/golden-rules.json').read_text())['rules']
originals = parse(Path('../playbook.html')).select('ol.rules > li')
for rule, original in zip(rules, originals, strict=True):
    assert (rule['n'], rule['sourceTitle'], rule['text']) == (
        original.select_one('.num').text, original.strong.text, original.div.span.text)
    assert any(item['anchor'] == 'rule-' + rule['n'] and rule['text'] in item['snippets'] for item in records)


def citations(node):
    return [(a['href'], compact(a.text)) for a in node.select('a[href^="https://"], a[href^="http://"]')]


def check_interactions(body, chapter):
    expected = {'p2-ch2': '12345', 'p2-ch7': '1234ABC'}.get(chapter)
    if expected:
        lesson = body.select_one('.lesson')
        assert lesson.select_one('[aria-live="polite"]')
        dots = lesson.select('.timeline button')
        assert [button.text for button in dots] == list(expected)
        for i, (step, dot) in enumerate(zip(lesson.select('.steps li'), dots, strict=True), 1):
            assert step['id'] == f'{lesson["id"]}-step-{i}'
            plate = body.find('figure', attrs={'data-fig': step['data-figure']})
            labels = [t.text for t in plate.svg.select('text')]
            assert step.strong.text in labels
            frame = json.loads(step['data-frame'])
            view = plate.select_one('.narrow-art')
            if 'panel' in frame:
                view, = [panel for panel in view.select('.plot') if panel.div.text == frame['panel']]
                assert dot.text + ' ' + step.p.text in labels
                assert 0 < frame['candles'] <= len(view.select('svg g > rect'))
            if 'points' in frame:
                assert 0 < frame['points'] <= len(view.svg.polyline['points'].split())
            assert set(frame['markers']) <= {t.text for t in view.svg.select('g > text')}
    if chapter == 'p3-ch3':
        lesson = body.select_one('.lesson')
        assert lesson.select_one('[aria-live="polite"]')
        dots = lesson.select('.timeline button')
        assert [button.text for button in dots] == list('1234567')
        chart = body.select_one('[data-layout="pools"] .narrow-art svg')
        boxes = body.select('[data-layout="workflow"] .flow-box')
        assert len(boxes) == 4
        for i, (step, dot) in enumerate(zip(lesson.select('.steps li'), dots, strict=True), 1):
            assert step['id'] == f'{lesson["id"]}-step-{i}'
            frame = json.loads(step['data-frame'])
            assert 0 < frame['candles'] <= len(chart.select('g > rect'))
            if 'levelKey' in frame:
                assert chart.find('line', attrs={'data-level': frame['levelKey']})
            if i == 6:
                assert frame['levelKey'].startswith('Equal lows') and 'Sweep:' in step.text
            if i == 7:
                assert frame['levelKey'].startswith('Equal highs') and 'Break above' in step.text
            if 3 <= i <= 6:
                assert frame['box'] == i - 2
                assert boxes[i-3].get_text(' ', strip=True) == step.strong.text + ' ' + step.p.text
    if chapter == 'p3-ch5':
        figure = body.select_one('[data-layout="profile"]')
        explorer = figure.select_one('[data-explorer]')
        data = json.loads(explorer['data-explorer'])
        assert data['placement'] == 'below' and len(data['rows']) == 15
        groups = [g for g in figure.svg.select('g') if g.rect]
        original = [g for g in figure.svg.select('g') if not g.rect]
        leaders = [line for line in figure.svg.select('line') if line['y1'] == line['y2']]
        assert len(original) == len(leaders) == 3
        for i, (g, row, item) in enumerate(zip(groups, explorer.select('.explorer-row'), data['rows'], strict=True)):
            assert g.find('text').text == row.span.text == item['values'][0]
            assert row.rect['width'] == g.rect['width']
            y = float(g.rect['y'])
            labels = [note for leader, note in zip(leaders, original)
                      if y <= float(leader['y1']) <= y + float(g.rect['height'])]
            assert ' '.join(t.text for note in labels for t in note.select('text')) == item['caption']
            if labels:
                key = explorer.select_one(f'[data-row="{i}"]')
                assert key.get_text(' ', strip=True) == item['caption']
                assert '(' + row.b.text + ')' in item['caption']
        assert '(POC)' in data['rows'][data['initial']]['caption']
    if chapter == 'p2-ch4':
        link = body.select_one('.related')
        assert link.text == 'See the OI and CVD explorer'
        assert link['href'] == '../../pb/price-cvd-oi/index.html#explorer'
        assert any(r['href'] == 'read/pb/price-cvd-oi/index.html#explorer' for r in records)
        explorer = body.select_one('[data-explorer]')
        data = json.loads(explorer['data-explorer'])
        assert len(data['rows']) == 10
        for row, item in zip(explorer.select('.explorer-row'), data['rows'], strict=True):
            assert [s.text for s in row.select('span')] == item['values']
            assert item['caption'] in explorer.stripped_strings
    if chapter == 'p2-ch7':
        table = body.select_one('table[data-compare-columns]')
        assert [th.text for th in table.thead.select('th')][1:] == ['Tight stop', 'Structural stop']


def check_book(key, expected_chapters, expected_diagrams, expected_links):
    canvas = parse(CANVAS / f'{key}-light.dom.html')
    chapters = sorted(Path(f'content/books/{key[1:]}-{key}/chapters').glob('*.html'))
    sections = [s for s in canvas.select('section[id]') if s.find('h2', recursive=False)]
    assert len(chapters) == len(sections) == expected_chapters
    diagrams = links = 0
    for path, source in zip(chapters, sections, strict=True):
        _, header, _ = path.read_text().split('---\n', 2)
        meta = json.loads(header)
        assert source['id'] == meta['section']
        page = pages[ROOT / 'read' / key / meta['slug'] / 'index.html']
        assert page.h1.text == source.h2.text
        assert len(page.select('.flashcard')) in range(2, 5)
        minimum = 2 if meta['id'] in ('p2-ch9', 'p2-ch10') else 3
        assert len(page.select('.questions > li')) in range(minimum, 6)
        assert not page.select('.front svg text')
        body = page.select_one('.prose')
        check_interactions(body, meta['id'])
        assert citations(source) == citations(body), path
        links += len(citations(body))
        for plate in body.select('figure[data-layout]'):
            labels = [t.text for t in plate.svg.select('text')]
            strings = list(plate.select_one('.narrow-art').stripped_strings)
            for label in labels:
                assert label in strings, (path, label)
                strings.remove(label)
        for node in body.select('.study, .narrow-art, figcaption, .related, .clip'):
            node.decompose()
        assert compact(page.h1.text + body.text) == compact(source.text), path
        for cell, original in zip(body.select('th,td'), source.select('[data-table-col]'), strict=True):
            assert cell.text == original.text, cell
        for svg, original in zip(body.select('svg'), source.select('svg[aria-label]'), strict=True):
            assert svg['aria-label'] == original['aria-label']
            assert svg['viewbox'] == original['viewbox']
            assert [t.text for t in svg.select('text')] == [t.text for t in original.select('text')]
            diagrams += 1
    assert (diagrams, links) == (expected_diagrams, expected_links)
    print(f'{key}: {len(chapters)} chapters, {diagrams} source diagrams, {links} source links.')


check_book('p1', 9, 10, 8)
check_book('p2', 10, 13, 6)
check_book('p3', 6, 10, 0)

def coordinates(value):
    return [round(float(v), 8) for v in re.findall(r'-?\d+(?:\.\d+)?', value)]


def check_playbook():
    original = parse(Path('../book/work/chapters.html'))
    figures = []
    chapters = json.loads(Path('content/books/4-pb/book.json').read_text())['chapters']
    assert len(chapters) == 13
    for chapter in chapters:
        n = chapter['n']
        source = original.select_one(f'#ch-{n} .chapter-body')
        slug = Path(chapter['file']).stem.split('-', 1)[1]
        page = pages[ROOT / 'read/pb' / slug / 'index.html']
        assert page.h1.text == chapter['title']
        body = page.select_one('.prose')
        assert len(page.select('.flashcard')) in range(2, 5)
        assert len(page.select('.questions > li')) in range(2 if n == 13 else 3, 6)
        for sentence in page.select('.questions blockquote, .back-face p'):
            assert sentence.text.endswith(('.', '?', '!')) and compact(sentence.text) in compact(source.text)
        original_quiz = json.loads(Path(f'content/quizzes/pb-ch{n}.json').read_text())['questions']
        for q, raw in zip(page.select('.questions > li'), original_quiz, strict=True):
            answer = raw['options'][int(q['data-answer'])]
            assert answer in q.blockquote.text
        if n == 8:
            data = json.loads(body.select_one('[data-explorer]')['data-explorer'])
            assert len(data['rows']) == 8
            assert compact(''.join(data['headers']) + ''.join(
                ''.join(r['values']) + r['read'] + r['caption'] for r in data['rows']
            )) == compact(source.select_one('#fig-oi').text)
        for extra in body.select('.study, .fig-no, .clip'):
            extra.decompose()
        assert citations(body) == citations(source)
        for cell, expected in zip(body.select('th,td'), source.select('th,td'), strict=True):
            assert cell.text == expected.text
        for frame, expected in zip(body.select('.frame'), source.select('.frame'), strict=True):
            assert frame['id'] == expected['id']
            assert frame['aria-label'] == expected['aria-label']
            figures.append(frame['id'])
            if n == 2:
                assert [t.text for t in frame.select('text')] == [t.text for t in expected.select('text')]
                continue
            narrow = frame.select_one('.pb-small')
            assert frame.svg['viewbox'] == expected.svg['viewbox']
            for view, width in [(frame.svg, 490), (narrow, 326)]:
                assert [t.text for t in view.select('text')] == [t.text for t in expected.select('text')]
                scale = width / int(view['viewbox'].split()[2])
                assert min(float(t['font-size']) for t in view.select('text')) * scale >= 12
            # Labels can move for legibility. Compare full-size source plots and bars.
            for tag, attrs in [('rect', ['x','y','width','height']), ('line', ['x1','x2','y1','y2']),
                               ('path', ['d']), ('polygon', ['points'])]:
                for mark, ref in zip(frame.svg.select(tag), expected.svg.select(tag), strict=True):
                    for attr in attrs:
                        assert coordinates(mark[attr]) == coordinates(ref[attr]), (frame['id'], attr, mark, ref)
            narrow.decompose()
        assert compact(body.text) == compact(source.text), slug
    assert figures == ['fig-' + name for name in 'rr be prop entries tp compound oi flow scores'.split()]
    print(f'pb: {len(chapters)} chapters, {len(figures)} source diagrams, 8 explorer combinations.')


check_playbook()
contents = pages[ROOT / 'contents/index.html']
assert [c.text for c in contents.select('.count')] == ['9', '10', '6', '13', '1']
assert len(contents.select('.toc-row[href]')) == 39
for link in contents.select('.toc-row'):
    page = pages[(ROOT / 'contents' / link['href']).resolve()]
    targets = {a['href'] for a in link.parent.select('.topics a')}
    for heading in page.select('.prose h3[id]'):
        assert link['href'] + '#' + heading['id'] in targets
assert pages[ROOT / 'index.html'].select_one('.kicker').text == 'Four VOLUMES · ONE DESK'
lesson = pages[ROOT / 'read/ll/fib-live-btc/index.html']
assert lesson.body['data-chapter'] == 'll-ch1'
assert len(lesson.select('.prose figure:not(.clip)')) == 3
fib = lesson.select_one('figure[data-fig="L.2"]')
for outline in ('.outline', '.compact-outline'):
    link = lesson.select_one(f'{outline} [data-anchor="{fib["id"]}"]')
    assert link.get_text(' ', strip=True) == 'Fig. L.2 Afternoon fib drawn from the 45,850 high'
assert len(lesson.select('[data-fib-lab] .fib-steps li')) == 5
assert lesson.select('.quiz .questions > li') and lesson.select('.deck .flashcard')
overview = lesson.select_one('[data-fig="L.1"] .fib-narrow')
assert set('45,885 43,652 46,150 44,620 45,850 44,100 45,222'.split()) <= {t.text for t in overview.select('text')}
assert len(pages[ROOT / 'index.html'].select('.hud .volumes li')) == 4
assert 'Live lessons' in contents.select_one('#book-ll').text
print('Four volumes (38 chapters) + Live lessons (1 chapter, 3 figures and a lab).')
assert not any(re.search(r'\bpending\b', doc.get_text(), re.I) for doc in pages.values())
assert (ROOT / 'vendor/LICENSES.txt').read_bytes() == Path('vendor/LICENSES.txt').read_bytes()
order = []
for path in sorted(Path('content/books').glob('*/book.json')):
    manifest = json.loads(path.read_text())
    key = manifest['key']
    routes = [Path(c['file']).stem.split('-', 1)[1] for c in manifest['chapters'] if c.get('file')]
    assert set(routes) == {p.name for p in (ROOT / 'read' / key).iterdir()}
    order.extend(ROOT / 'read' / key / slug / 'index.html' for slug in routes)
for i, page in enumerate(order):
    for rel, j in [('prev', i-1), ('next', i+1)]:
        link = pages[page].select_one(f'.pager [rel="{rel}"]')
        if 0 <= j < len(order):
            assert (page.parent / link['href']).resolve() == order[j]
        else:
            assert link is None
print(f'Checked {len(pages)} pages, {len(records)} search targets and {len(rules)} Golden Rules.')

review = pages[ROOT / 'review/index.html']
cards = json.loads(review.select_one('#review-data').string)
assert len(review.select('.flashcard')) == len(cards)
assert len({c['id'] for c in cards}) == len(cards)
for item in cards:
    digest = hashlib.sha256(item['statement'].encode()).hexdigest()[:16]
    assert item['id'] == item['chapter'] + ':' + digest
    check_link(ROOT / 'review/index.html', item['href'])
practice = pages[ROOT / 'practice/index.html']
by_chapter = {doc.body['data-chapter']: doc for doc in pages.values() if doc.article}
for chapter, page in by_chapter.items():
    raw = json.loads(Path(f'content/flashcards/{chapter}.json').read_text())['cards']
    deck = [c for c in cards if c['chapter'] == chapter]
    for card, expected in zip(deck, raw, strict=True):
        assert all(card[k] == v for k, v in expected.items())
    questions = json.loads(Path(f'content/quizzes/{chapter}.json').read_text())['questions']
    for li, q in zip(page.select('.questions > li'), questions, strict=True):
        initial_case = {o.text[0].isupper() for o in li.select('ol li') if o.text[0].isalpha()}
        assert len(initial_case) <= 1, (chapter, q)
        assert q['answer'] == int(li['data-answer']) and q['quote'] == li.blockquote.text
        for option, source in zip(li.select('ol li'), q['options'], strict=True):
            assert option.text in (source, source[:1].upper() + source[1:])
assert len(practice.select('.questions > li')) == sum(len(doc.select('.questions > li')) for doc in by_chapter.values())
print(f"Review has {len(cards)} cards. Practice has {len(practice.select('.questions > li'))} questions.")
