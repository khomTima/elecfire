export function setupHeader() {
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
