export function setupThemeToggle() {
  const button = document.getElementById('theme-toggle');
  if (!button) return;

  const getTheme = () => document.documentElement.getAttribute('data-theme') || 'dark';

  const syncLabel = () => {
    const next = getTheme() === 'dark' ? 'Light' : 'Dark';
    button.textContent = next;
    button.setAttribute('aria-label', `Включить ${next.toLowerCase()} тему`);
  };

  button.addEventListener('click', () => {
    const next = getTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    syncLabel();
  });

  syncLabel();
}

export function setupYear() {
  const yearNode = document.getElementById('year');
  if (yearNode) {
    yearNode.textContent = String(new Date().getFullYear());
  }
}
