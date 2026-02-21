export class Lightbox {
  constructor(series, options = {}) {
    this.series = series;
    this.photos = series.photos || [];
    this.index = 0;
    this.isOpen = false;
    this.dimTimer = null;
    this.onClose = options.onClose || (() => {});
    this.onChange = options.onChange || (() => {});

    this.touchStartX = 0;
    this.touchStartY = 0;
    this.touchDeltaX = 0;
    this.touchDeltaY = 0;
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.isDragging = false;
    this.dragStartX = 0;
    this.dragStartY = 0;
    this.dragBaseX = 0;
    this.dragBaseY = 0;
    this.lastTapTime = 0;
    this.lastTapX = 0;
    this.lastTapY = 0;
    this.pointerStartX = 0;
    this.pointerStartY = 0;
    this.isPointerDown = false;
    this.isPinching = false;
    this.pinchStartDistance = 0;
    this.pinchStartZoom = 1;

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
          <div class="lightbox-controls">
            <button type="button" data-action="close" aria-label="Close">&#10005;</button>
          </div>
        </div>

        <button class="lightbox-nav dimmable-ui" data-action="prev" aria-label="Previous photo">&#8592;</button>
        <figure class="lightbox-figure">
          <img class="lightbox-image" alt="" draggable="false" />
        </figure>
        <button class="lightbox-nav dimmable-ui" data-action="next" aria-label="Next photo">&#8594;</button>
      </div>
    `;

    document.body.appendChild(this.el);

    this.image = this.el.querySelector('.lightbox-image');
    this.figure = this.el.querySelector('.lightbox-figure');
    this.image.addEventListener('dblclick', () => {
      if (!this.isOpen) return;
      this.animateDoubleTapZoom();
      this.wakeUi();
    });
    this.figure.addEventListener('pointerdown', (event) => this.onPointerDown(event));
    window.addEventListener('pointermove', (event) => this.onPointerMove(event));
    window.addEventListener('pointerup', (event) => this.onPointerUp(event));

    this.el.addEventListener('click', (event) => {
      const actionNode = event.target.closest('[data-action]');
      if (!actionNode) return;
      const action = actionNode.getAttribute('data-action');
      if (action === 'close') this.close();
      if (action === 'next') this.next();
      if (action === 'prev') this.prev();
    });

    this.el.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault();
        if (!this.isOpen) return;
        this.zoomAtPoint(event.deltaY < 0 ? 1 : -1, event.clientX, event.clientY);
      },
      { passive: false }
    );

    this.el.addEventListener('mousemove', () => this.wakeUi());
    this.el.addEventListener('touchstart', (event) => this.onTouchStart(event), { passive: false });
    this.el.addEventListener('touchmove', (event) => this.onTouchMove(event), { passive: false });
    this.el.addEventListener('touchend', (event) => this.onTouchEnd(event));

    this.keyHandler = (event) => {
      if (!this.isOpen) return;
      if (event.key === 'Escape') this.close();
      if (event.key === 'ArrowRight') this.next();
      if (event.key === 'ArrowLeft') this.prev();
      if (event.key === '+' || event.key === '=') this.zoomIn();
      if (event.key === '-' || event.key === '_') this.zoomOut();
      if (event.key === '0') this.resetZoom();
      this.wakeUi();
    };
  }

  onTouchStart(event) {
    if (event.touches.length >= 2) {
      event.preventDefault();
      this.isPinching = true;
      this.pinchStartDistance = this.getTouchDistance(event.touches[0], event.touches[1]);
      this.pinchStartZoom = this.zoom;
      this.touchDeltaX = 0;
      this.touchDeltaY = 0;
      this.wakeUi();
      return;
    }

    this.touchStartX = event.touches[0].clientX;
    this.touchStartY = event.touches[0].clientY;
    this._lastTouchY = this.touchStartY;
    this.touchDeltaX = 0;
    this.touchDeltaY = 0;
    this.wakeUi();
  }

  onTouchMove(event) {
    if (event.touches.length >= 2) {
      this.isPinching = true;
      event.preventDefault();

      const distance = this.getTouchDistance(event.touches[0], event.touches[1]);
      if (!this.pinchStartDistance) {
        this.pinchStartDistance = distance;
        this.pinchStartZoom = this.zoom;
      }

      const center = this.getTouchCenter(event.touches[0], event.touches[1]);
      const targetZoom = this.pinchStartZoom * (distance / this.pinchStartDistance);
      this.setZoomAtPoint(targetZoom, center.x, center.y);
      this.wakeUi();
      return;
    }

    if (this.isPinching) return;

    const currentX = event.touches[0].clientX;
    const currentY = event.touches[0].clientY;
    this._lastTouchY = currentY;
    this.touchDeltaX = currentX - this.touchStartX;
    this.touchDeltaY = currentY - this.touchStartY;
  }

  onTouchEnd(event) {
    if (event.touches && event.touches.length >= 2) {
      this.pinchStartDistance = this.getTouchDistance(event.touches[0], event.touches[1]);
      this.pinchStartZoom = this.zoom;
      return;
    }

    if (this.isPinching) {
      this.isPinching = false;
      this.pinchStartDistance = 0;
      this.pinchStartZoom = this.zoom;
      this.touchDeltaX = 0;
      this.touchDeltaY = 0;
      return;
    }

    const now = Date.now();
    const isTap = Math.max(Math.abs(this.touchDeltaX), Math.abs(this.touchDeltaY)) < 16;
    const tappedX = this.touchStartX;
    const tappedY = this._lastTouchY || this.touchStartY || 0;

    if (isTap) {
      const dt = now - this.lastTapTime;
      const dx = Math.abs(tappedX - this.lastTapX);
      const dy = Math.abs(tappedY - this.lastTapY);
      const isDoubleTap = this.zoom > 1 ? dt < 450 : dt < 420 && dx < 48 && dy < 48;

      if (isDoubleTap) {
        this.animateDoubleTapZoom(tappedX, tappedY);
        this.lastTapTime = 0;
        this.touchDeltaX = 0;
        this.touchDeltaY = 0;
        return;
      }

      this.lastTapTime = now;
      this.lastTapX = tappedX;
      this.lastTapY = tappedY;
    }

    if (this.zoom > 1) {
      this.touchDeltaX = 0;
      this.touchDeltaY = 0;
      return;
    }

    const swipeThreshold = 44;
    if (this.touchDeltaX > swipeThreshold) this.prev();
    if (this.touchDeltaX < -swipeThreshold) this.next();
    this.touchDeltaX = 0;
    this.touchDeltaY = 0;
  }

  onPointerDown(event) {
    if (event.pointerType === 'touch') return;

    this.pointerStartX = event.clientX;
    this.pointerStartY = event.clientY;
    this.isPointerDown = true;

    if (!this.isOpen || this.zoom <= 1) return;
    this.dragStartX = event.clientX;
    this.dragStartY = event.clientY;
    this.dragBaseX = this.panX;
    this.dragBaseY = this.panY;
  }

  onPointerMove(event) {
    if (event.pointerType === 'touch') return;
    if (!this.isPointerDown || this.zoom <= 1) return;
    const dx = event.clientX - this.dragStartX;
    const dy = event.clientY - this.dragStartY;

    if (!this.isDragging) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 3) return;
      this.isDragging = true;
      this.el.classList.add('is-panning');
      this.image.style.cursor = 'grabbing';
      this.figure.setPointerCapture(event.pointerId);
    }

    event.preventDefault();
    this.panX = this.clampPan(this.dragBaseX + dx, this.zoom);
    this.panY = this.clampPan(this.dragBaseY + dy, this.zoom);
    this.applyTransform();
  }

  onPointerUp(event) {
    if (event && event.pointerType === 'touch') return;
    this.isPointerDown = false;

    if (this.isDragging) {
      this.isDragging = false;
      this.el.classList.remove('is-panning');
      this.image.style.cursor = this.zoom > 1 ? 'grab' : 'default';
      return;
    }

    if (!this.isOpen || !event) return;

    if (event.pointerType === 'mouse' && event.detail === 2) {
      this.animateDoubleTapZoom(event.clientX, event.clientY);
      return;
    }

    if (event.pointerType !== 'touch') return;

    const moveX = Math.abs(event.clientX - this.pointerStartX);
    const moveY = Math.abs(event.clientY - this.pointerStartY);
    const isTap = Math.max(moveX, moveY) < 16;
    if (!isTap) return;

    const now = Date.now();
    const tappedX = event.clientX;
    const tappedY = event.clientY;
    const dt = now - this.lastTapTime;
    const dx = Math.abs(tappedX - this.lastTapX);
    const dy = Math.abs(tappedY - this.lastTapY);
    const isDoubleTap = this.zoom > 1 ? dt < 450 : dt < 420 && dx < 48 && dy < 48;

    if (isDoubleTap) {
      this.animateDoubleTapZoom(tappedX, tappedY);
      this.lastTapTime = 0;
      return;
    }

    this.lastTapTime = now;
    this.lastTapX = tappedX;
    this.lastTapY = tappedY;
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
    this.isDragging = false;
    this.el.classList.remove('is-panning');
    this.image.style.cursor = 'default';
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
    this.resetZoom();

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

  setZoom(value) {
    const clamped = Math.max(1, Math.min(value, 8));
    this.zoom = clamped;
    if (clamped <= 1) {
      this.panX = 0;
      this.panY = 0;
    } else {
      this.panX = this.clampPan(this.panX, clamped);
      this.panY = this.clampPan(this.panY, clamped);
    }
    this.applyTransform();
    this.image.style.cursor = clamped > 1 ? 'grab' : 'default';
  }

  zoomIn() {
    this.setZoom(this.zoom + 0.4);
    this.wakeUi();
  }

  zoomOut() {
    this.setZoom(this.zoom - 0.4);
    this.wakeUi();
  }

  zoomAtPoint(direction, clientX, clientY) {
    const beforeZoom = this.zoom;
    const nextZoom = Math.max(1, Math.min(beforeZoom + direction * 0.25, 8));
    if (nextZoom === beforeZoom) return;

    const rect = this.image.getBoundingClientRect();
    const pointX = clientX - rect.left - rect.width / 2;
    const pointY = clientY - rect.top - rect.height / 2;

    const scaleRatio = nextZoom / beforeZoom;
    this.panX = this.clampPan((this.panX - pointX) * scaleRatio + pointX, nextZoom);
    this.panY = this.clampPan((this.panY - pointY) * scaleRatio + pointY, nextZoom);
    this.zoom = nextZoom;
    this.applyTransform();
    this.image.style.cursor = nextZoom > 1 ? 'grab' : 'default';
    this.wakeUi();
  }

  setZoomAtPoint(nextZoom, clientX, clientY) {
    const beforeZoom = this.zoom;
    const clampedNext = Math.max(1, Math.min(nextZoom, 8));
    if (clampedNext === beforeZoom) return;

    const rect = this.image.getBoundingClientRect();
    const pointX = clientX - rect.left - rect.width / 2;
    const pointY = clientY - rect.top - rect.height / 2;
    const scaleRatio = clampedNext / beforeZoom;

    this.panX = this.clampPan((this.panX - pointX) * scaleRatio + pointX, clampedNext);
    this.panY = this.clampPan((this.panY - pointY) * scaleRatio + pointY, clampedNext);
    this.zoom = clampedNext;
    this.applyTransform();
    this.image.style.cursor = clampedNext > 1 ? 'grab' : 'default';
    this.wakeUi();
  }

  clampPan(value, zoom) {
    const rect = this.figure.getBoundingClientRect();
    const maxPan = Math.max(0, ((zoom - 1) * Math.min(rect.width, rect.height)) / 2);
    return Math.max(-maxPan, Math.min(maxPan, value));
  }

  getTouchDistance(t1, t2) {
    const dx = t1.clientX - t2.clientX;
    const dy = t1.clientY - t2.clientY;
    return Math.hypot(dx, dy);
  }

  getTouchCenter(t1, t2) {
    return {
      x: (t1.clientX + t2.clientX) / 2,
      y: (t1.clientY + t2.clientY) / 2
    };
  }

  resetZoom() {
    this.setZoom(1);
  }

  animateDoubleTapZoom(clientX = null, clientY = null) {
    this.image.classList.add('zoom-anim');
    window.setTimeout(() => this.image.classList.remove('zoom-anim'), 190);

    if (this.zoom > 1) {
      this.resetZoom();
      return;
    }

    if (typeof clientX === 'number' && typeof clientY === 'number') {
      this.setZoomAtPoint(2, clientX, clientY);
      return;
    }

    this.setZoom(2);
  }

  applyTransform() {
    this.image.style.setProperty('--zoom', String(this.zoom));
    this.image.style.setProperty('--pan-x', `${this.panX}px`);
    this.image.style.setProperty('--pan-y', `${this.panY}px`);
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
