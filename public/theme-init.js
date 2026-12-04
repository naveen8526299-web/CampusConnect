(function () {
  try {
    var theme = localStorage.getItem('campusverse_theme') === 'light' ? 'light' : 'dark';
    var root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (theme === 'light') {
      root.classList.remove('dark');
    } else {
      root.classList.add('dark');
    }
  } catch (e) {}

  function activateFonts() {
    var fontLink = document.getElementById('cv-fonts');
    if (fontLink && fontLink.media !== 'all') {
      fontLink.media = 'all';
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', activateFonts, { once: true });
  } else {
    activateFonts();
  }
})();
