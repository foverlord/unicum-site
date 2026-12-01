/* Карта «Как нас найти»: Leaflet (локально, vendor/leaflet) + плитки OpenStreetMap. Грузится, когда блок подъезжает к экрану. */
(() => {
  const box = document.getElementById('map');
  if (!box) return;
  const load = () => new Promise((res, rej) => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'vendor/leaflet/leaflet.css'; document.head.appendChild(l);
    const s = document.createElement('script'); s.src = 'vendor/leaflet/leaflet.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s);
  });
  const init = () => {
    const t = (k) => I18N.t(k);
    const lat = +box.dataset.lat, lng = +box.dataset.lng, z = +box.dataset.z;
    const coarse = matchMedia('(pointer: coarse)').matches;
    const map = L.map(box, {
      center: [lat, lng], zoom: z, minZoom: 12, maxZoom: 19,
      attributionControl: false,
      dragging: !coarse,            // на телефоне один палец — скролл страницы, два пальца — карта
      touchZoom: true, tap: false, scrollWheelZoom: false, keyboard: true,
      zoomControl: false
    });
    L.control.zoom({ position: 'topright', zoomInTitle: t('app.map.zoomIn'), zoomOutTitle: t('app.map.zoomOut') }).addTo(map);
    L.control.attribution({ position: 'bottomleft', prefix: false }).addAttribution('&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>').addTo(map);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' }).addTo(map);
    // метка: капля в фирменном navy, белая рамка, круглый логотип
    const label = t('app.map.pin').replace(/"/g, '&quot;');
    const icon = L.divIcon({
      className: 'map-pin', iconSize: [56, 72], iconAnchor: [28, 70],
      html: `<div class="pin" role="img" aria-label="${label}"><svg viewBox="0 0 56 72" aria-hidden="true"><path d="M28 70C28 70 3 44 3 27a25 25 0 1 1 50 0C53 44 28 70 28 70Z" fill="#02293B" stroke="#fff" stroke-width="2"/><circle cx="28" cy="27" r="20" fill="#fff"/></svg><img src="img/map-logo.webp" width="36" height="36" alt="" aria-hidden="true"></div>`
    });
    L.marker([lat, lng], { icon, interactive: false, keyboard: false }).addTo(map);
    box.classList.add('ready');
    // колесо мыши зумит карту только после клика по ней
    map.on('click', () => map.scrollWheelZoom.enable());
    box.addEventListener('mouseleave', () => map.scrollWheelZoom.disable());
    // подсказка при одном пальце на телефоне
    if (coarse) {
      const hint = document.createElement('div'); hint.className = 'map-hint'; hint.setAttribute('aria-hidden', 'true'); hint.textContent = t('app.map.hint'); box.appendChild(hint);
      let tm; box.addEventListener('touchstart', e => { if (e.touches.length === 1) { hint.classList.add('show'); clearTimeout(tm); tm = setTimeout(() => hint.classList.remove('show'), 1400); } else hint.classList.remove('show'); }, { passive: true });
    }
    window.__unicumMap = map;
  };
  const start = () => I18N.ready.then(load).then(init).catch(() => {});
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: '400px 0px' });
    io.observe(box);
  } else start();
})();
