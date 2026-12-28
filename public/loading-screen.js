// A separate file, not an inline script: the CSP blocks inline scripts.
// Hide loading screen and show app after content is loaded.
window.addEventListener('DOMContentLoaded', () => {
  // Inside someone else's frame the app stays hidden (clickjacking). Fallback
  // for hosts that do not send X-Frame-Options / frame-ancestors.
  if (window.self !== window.top) return;

  document.getElementById('loading-screen').style.display = 'none';
  document.getElementById('root').style.display = 'block';
});
