export function setupHeader() {
  setupThemeToggle();

  const body = document.body;
  const menu = document.getElementById('mobile-menu');
  const openButton = document.querySelector('.mobile-toggle');
  const closeButton = document.querySelector('.mobile-menu__close');

  requestAnimationFrame(() => {
    body.classList.add('header-ready');
  });

  if (!menu || !openButton) return;

  const setOpen = (isOpen) => {
    body.classList.toggle('menu-open', isOpen);
    menu.classList.toggle('is-active', isOpen);
    menu.hidden = !isOpen;
    openButton.setAttribute('aria-expanded', String(isOpen));
  };

  const closeMenu = () => setOpen(false);

  openButton.addEventListener('click', () => {
    const willOpen = !body.classList.contains('menu-open');
    setOpen(willOpen);
  });

  if (closeButton) {
    closeButton.addEventListener('click', closeMenu);
  }

  menu.addEventListener('click', (event) => {
    const link = event.target.closest('.mobile-menu__link');
    if (link) closeMenu();
    if (event.target === menu) closeMenu();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && body.classList.contains('menu-open')) {
      closeMenu();
    }
  });
}

function setupThemeToggle() {
  const root = document.documentElement;
  const savedTheme = localStorage.getItem('theme');
  const initialTheme = savedTheme === 'dark' ? 'dark' : 'light';
  root.setAttribute('data-theme', initialTheme);

  let button = document.querySelector('.theme-corner');
  if (!button) {
    button = document.createElement('button');
    button.className = 'theme-corner';
    button.type = 'button';
    button.setAttribute('aria-label', 'Toggle theme');
    document.body.appendChild(button);
  }

  const syncLabel = () => {
    const theme = root.getAttribute('data-theme') || 'light';
    button.textContent = theme === 'dark' ? 'L' : 'D';
    button.setAttribute('title', theme === 'dark' ? 'Switch to light' : 'Switch to dark');
  };

  button.addEventListener('click', () => {
    const current = root.getAttribute('data-theme') || 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    syncLabel();
  });

  syncLabel();
}
