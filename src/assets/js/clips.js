(() => {
  function loadPoster(figure) {
    const video = figure.querySelector('video[data-poster]');
    video.poster = video.dataset.poster;
  }
  const observer = window.IntersectionObserver && new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      loadPoster(target);
    }
  }, { rootMargin: '400px 0px' });
  for (const figure of document.querySelectorAll('figure.clip')) {
    if (observer) observer.observe(figure);
    else loadPoster(figure);
  }
})();
