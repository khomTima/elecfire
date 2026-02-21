export class Lightbox {
  constructor(series, options = {}) {
    this.series = series;
    this.photos = series.photos || [];
    this.index = 0;
    this.isOpen = false;
    this.autoplayId = null;
    this.dimTimer = null;
    this.onClose = options.onClose || (() => {});
    this.onChange = options.onChange || (() => {});

    this.touchStartX = 0;
    this.touchDeltaX = 0;

    this.build();
  }

  build() {
    this.el = document.createElement('div');
    this.el.className = 'lightbox';
    this.el.hidden = true;
    this.el.innerHTML = `
      <div class="lightbox-backdrop" data-action="close"></div>
      <div class="lightbox-ui">
        <div class="lightbox-topbar dimmable-ui">
          <p class="lightbox-series">${this.series.title}</p>
          <div class="lightbox-controls">
            <button type="button" data-action="toggle-play" aria-label="Play slideshow">Play</button>
            <button type="button" data-action="close" aria-label="Close">Close</button>
          </div>
        </div>

        <button class="lightbox-nav dimmable-ui" data-action="prev" aria-label="Предыдущее фото">&#8592;</button>
        <figure class="lightbox-figure">
          <img class="lightbox-image" alt="" draggable="false" />
          <figcaption class="lightbox-caption dimmable-ui"></figcaption>
        </figure>
        <button class="lightbox-nav dimmable-ui" data-action="next" aria-label="Следующее фото">&#8594;</button>
      </div>
    `;

    document.body.appendChild(this.el);

    this.image = this.el.querySelector('.lightbox-image');
    this.caption = this.el.querySelector('.lightbox-caption');
    this.playButton = this.el.querySelector('[data-action="toggle-play"]');

    this.el.addEventListener('click', (event) => {
      const actionNode = event.target.closest('[data-action]');
      if (!actionNode) return;
      const action = actionNode.getAttribute('data-action');
      if (action === 'close') this.close();
      if (action === 'next') this.next();
      if (action === 'prev') this.prev();
      if (action === 'toggle-play') this.togglePlay();
    });

    this.el.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault();
      },
      { passive: false }
    );

    this.el.addEventListener('mousemove', () => this.wakeUi());
    this.el.addEventListener('touchstart', (event) => this.onTouchStart(event), { passive: true });
    this.el.addEventListener('touchmove', (event) => this.onTouchMove(event), { passive: true });
    this.el.addEventListener('touchend', () => this.onTouchEnd());

    this.keyHandler = (event) => {
      if (!this.isOpen) return;
      if (event.key === 'Escape') this.close();
      if (event.key === 'ArrowRight') this.next();
      if (event.key === 'ArrowLeft') this.prev();
      this.wakeUi();
    };
  }

  onTouchStart(event) {
    this.touchStartX = event.touches[0].clientX;
    this.touchDeltaX = 0;
    this.wakeUi();
  }

  onTouchMove(event) {
    const currentX = event.touches[0].clientX;
    this.touchDeltaX = currentX - this.touchStartX;
  }

  onTouchEnd() {
    const swipeThreshold = 44;
    if (this.touchDeltaX > swipeThreshold) this.prev();
    if (this.touchDeltaX < -swipeThreshold) this.next();
    this.touchDeltaX = 0;
  }

  open(index = 0) {
    if (!this.photos.length) return;
    this.index = Math.max(0, Math.min(index, this.photos.length - 1));
    this.isOpen = true;
    this.el.hidden = false;
    document.body.classList.add('lightbox-open');
    document.addEventListener('keydown', this.keyHandler);
    this.render();
    this.wakeUi();
  }

  close() {
    this.isOpen = false;
    this.stopPlay();
    this.el.hidden = true;
    this.el.classList.remove('is-idle');
    document.body.classList.remove('lightbox-open');
    document.removeEventListener('keydown', this.keyHandler);
    this.clearDimTimer();
    this.onClose();
  }

  render() {
    const photo = this.photos[this.index];
    if (!photo) return;

    this.image.src = photo.full;
    this.image.alt = photo.alt || photo.title || this.series.title;

    const label = photo.title ? `${photo.title} · ${this.index + 1}/${this.photos.length}` : `${this.index + 1}/${this.photos.length}`;
    this.caption.textContent = label;

    this.onChange(this.index);
    this.preloadNearby();
  }

  next() {
    this.index = (this.index + 1) % this.photos.length;
    this.render();
    this.wakeUi();
  }

  prev() {
    this.index = (this.index - 1 + this.photos.length) % this.photos.length;
    this.render();
    this.wakeUi();
  }

  preloadNearby() {
    const total = this.photos.length;
    const nextIdx = (this.index + 1) % total;
    const prevIdx = (this.index - 1 + total) % total;

    [nextIdx, prevIdx].forEach((idx) => {
      const photo = this.photos[idx];
      if (!photo) return;
      const img = new Image();
      img.src = photo.full;
    });
  }

  togglePlay() {
    if (this.autoplayId) {
      this.stopPlay();
      return;
    }
    this.playButton.textContent = 'Pause';
    this.autoplayId = window.setInterval(() => this.next(), 6000);
  }

  stopPlay() {
    if (this.autoplayId) {
      window.clearInterval(this.autoplayId);
      this.autoplayId = null;
    }
    if (this.playButton) this.playButton.textContent = 'Play';
  }

  wakeUi() {
    if (!this.isOpen) return;
    this.el.classList.remove('is-idle');
    this.clearDimTimer();
    this.dimTimer = window.setTimeout(() => {
      if (this.isOpen) this.el.classList.add('is-idle');
    }, 2000);
  }

  clearDimTimer() {
    if (this.dimTimer) {
      window.clearTimeout(this.dimTimer);
      this.dimTimer = null;
    }
  }
}
