export function head(prefix, page, chapter) {
  const html = chapter?.html ?? '';
  const lesson = html.includes('data-fib-lab');
  const stages = html.includes('data-stage=');
  const rr = html.includes('class="rr-controls"');
  const figures = html.includes('<figure');
  const scripts = ['assets/js/install'];
  const fonts = [page === 'index' ? 'BricolageGrotesque-normal-400_800' : 'Newsreader-normal-300_700'];
  if (page !== '404') {
    if (chapter || page === 'index' || page === 'review') scripts.push('vendor/motion.min', 'assets/js/motion');
    if (page !== 'glossary') scripts.push('assets/js/progress');
    if (figures || stages || rr) scripts.push('vendor/svg.min');
    if (rr) scripts.push('assets/js/rr-math');
    if (stages || rr) scripts.push('assets/js/study');
    if (chapter?.cards || page === 'review') scripts.push('assets/js/cards');
    if (/data-explorer=|data-compare-columns/.test(html)) scripts.push('assets/js/explorer');
    if (figures) scripts.push('assets/js/plates');
    if (chapter?.clips.length) scripts.push('assets/js/clips');
    if (lesson) scripts.push('assets/js/fib-lesson');
    if (chapter?.quiz || page === 'practice') scripts.push('assets/js/quiz');
    scripts.push('assets/js/book');
    if (page === 'index') scripts.push('assets/js/cover');
  }
  return `${chapter?.clips.length ? `<meta property="og:image" content="${prefix}assets/clips/${chapter.clips[0].id}.poster.jpg">` : ''}
  <meta name="theme-color" media="(prefers-color-scheme: light)" content="#F6F5F1">
  <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0E1320">
  <link rel="manifest" href="${prefix}manifest.webmanifest">
  <link rel="icon" href="${prefix}assets/icons/icon-192.png">
  <link rel="apple-touch-icon" href="${prefix}assets/icons/icon-192.png">
  ${fonts.map(font => `<link rel="preload" href="${prefix}assets/fonts/${font}.woff2" as="font" type="font/woff2" crossorigin>`).join('')}
  <link rel="stylesheet" href="${prefix}assets/css/book.css">
  ${lesson ? `<link rel="stylesheet" href="${prefix}assets/css/fib.css">` : ''}
  <link rel="stylesheet" media="print" href="${prefix}assets/css/print.css">
  ${scripts.map(file => `<script defer src="${prefix}${file}.js"></script>`).join('\n  ')}`;
}
