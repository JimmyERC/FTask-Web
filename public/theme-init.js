// Applies the theme before the app loads, so the page never flashes. An external
// file on purpose: the CSP does not allow inline scripts.
(function () {
  try {
    var saved = localStorage.getItem('ftask.theme');
    var dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    if (dark) document.documentElement.classList.add('dark');
  } catch (e) {}
})();
