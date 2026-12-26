/* Choose, zoom and position a profile photo. Used by the professional dashboard and the admin portal.
   done(jpegDataUrl) gets a 320 x 320 picture. */
(function (CL) {
  'use strict';
  const OUT = 320;
  function crop(img, done) {
    const d = document.createElement('dialog');
    d.className = 'dialog'; d.setAttribute('aria-labelledby', 'crop-h');
    d.innerHTML = '<div class="dialog__head"><div><h2 id="crop-h">Adjust your photo</h2><p>Drag to position your face in the circle. Use the slider to zoom.</p></div><button type="button" class="icon-btn" data-close aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="dialog__body crop"><div class="crop-frame"><canvas width="' + OUT + '" height="' + OUT + '" aria-label="Photo crop area" role="img"></canvas></div>' +
      '<label class="crop-zoom" for="crop-z">Zoom <input type="range" id="crop-z" min="1" max="3" step="0.01" value="1"></label></div>' +
      '<div class="dialog__foot"><button type="button" class="btn btn-ghost" data-close>Cancel</button><button type="button" class="btn btn-primary" id="crop-ok">Use this photo</button></div>';
    document.body.appendChild(d);
    const cv = d.querySelector('canvas'), ctx = cv.getContext('2d'), zoom = d.querySelector('#crop-z');
    const base = Math.max(OUT / img.width, OUT / img.height);
    let z = 1, x = 0, y = 0;
    const clamp = () => {
      const w = img.width * base * z, h = img.height * base * z;
      x = Math.min(0, Math.max(OUT - w, x)); y = Math.min(0, Math.max(OUT - h, y));
    };
    const draw = () => { clamp(); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, OUT, OUT); ctx.drawImage(img, x, y, img.width * base * z, img.height * base * z); };
    x = (OUT - img.width * base) / 2; y = (OUT - img.height * base) / 2; draw();
    zoom.addEventListener('input', () => {
      const nz = Number(zoom.value), cx = OUT / 2, cy = OUT / 2;
      x = cx - (cx - x) * nz / z; y = cy - (cy - y) * nz / z; z = nz; draw();
    });
    let drag = null;
    const frame = d.querySelector('.crop-frame'), scale = () => OUT / frame.getBoundingClientRect().width;
    frame.addEventListener('pointerdown', e => { drag = { px: e.clientX, py: e.clientY, x, y }; frame.setPointerCapture(e.pointerId); });
    frame.addEventListener('pointermove', e => { if (!drag) return; const k = scale(); x = drag.x + (e.clientX - drag.px) * k; y = drag.y + (e.clientY - drag.py) * k; draw(); });
    frame.addEventListener('pointerup', () => { drag = null; });
    frame.addEventListener('keydown', e => {
      const step = { ArrowLeft: [8, 0], ArrowRight: [-8, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[e.key];
      if (step) { e.preventDefault(); x += step[0]; y += step[1]; draw(); }
    });
    frame.tabIndex = 0; frame.setAttribute('aria-label', 'Photo position. Use the arrow keys to move it.');
    d.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => d.close()));
    d.addEventListener('close', () => d.remove());
    d.querySelector('#crop-ok').addEventListener('click', () => {
      const next = cv.toDataURL('image/jpeg', 0.85); d.close(); done(next);
    });
    d.showModal();
  }

  /** Check a chosen file, then open the cropper. onImage(img) receives the original, so it can be adjusted again. */
  function pick(input, done, onImage) {
    const file = input.files[0]; input.value = '';
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { CL.toast('Choose a JPG, PNG or WebP image', 'error'); return; }
    if (file.size > 8 * 1024 * 1024) { CL.toast('Choose an image under 8 MB', 'error'); return; }
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); if (img.width < 120 || img.height < 120) { CL.toast('That image is too small. Use one at least 300 pixels wide.', 'error'); return; } if (onImage) onImage(img); crop(img, done); };
    img.onerror = () => { URL.revokeObjectURL(url); CL.toast('That image could not be read', 'error'); };
    img.src = url;
  }
  CL.photo = { crop, pick };
})(window.CL);
