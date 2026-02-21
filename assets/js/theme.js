export function setupThemeToggle() {
  const button = document.getElementById('theme-toggle');
  if (!button) return;

  const getTheme = () => document.documentElement.getAttribute('data-theme') || 'light';

  const syncLabel = () => {
    const next = getTheme() === 'dark' ? 'Light' : 'Dark';
    button.textContent = next;
    button.setAttribute('aria-label', `Switch to ${next.toLowerCase()} theme`);
  };

  button.addEventListener('click', () => {
    const next = getTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    syncLabel();
  });

  syncLabel();
}
