// Share image: the tool's own hero, with the self-test panel and toasts hidden.
(() => {
  document.querySelectorAll('#selftest, .toast').forEach((e) => (e.style.display = 'none'));
  window.scrollTo(0, 0);
  return 'ok';
})()
