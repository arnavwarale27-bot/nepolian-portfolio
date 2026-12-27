// Set the intro state before the first paint, with a fallback if loading stalls.
if ((!location.hash || location.hash === '#home') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('opening')
  window.openingTimeout = setTimeout(() => document.documentElement.classList.remove('opening'), 14000)
}
