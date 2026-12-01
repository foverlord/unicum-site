/* i18n: ru.json (ключ → русский текст) — источник строк; kk.json — перевод с теми же ключами.
   Статический HTML и data/*.json ищутся по русскому тексту (обратная таблица), шаблоны в app.js — по ключу app.* через I18N.t(). */
(() => {
  const CYR = /[А-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі]/;
  const norm = s => s.replace(/\s+/g, ' ').trim();
  const ATTRS = ['alt', 'aria-label', 'title', 'content', 'data-wa-text', 'data-wa-request', 'placeholder'];
  const SKIP = new Set(['SCRIPT', 'STYLE', 'SVG', 'svg', 'NOSCRIPT']);
  const DATA_SKIP = new Set(['id', 'v', 'source', 'quoteLang', 'note', 'langs', 'noSchedule']);
  const I = window.I18N = { lang: 'ru', ru: {}, dict: {}, rev: new Map() };

  const params = new URLSearchParams(location.search);
  // язык: ?lang=kk|ru → сохранённый выбор (localStorage) → русский
  const KEY = 'unicum-lang';
  const store = { get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }, set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} } };
  const q = params.get('lang');
  if (q === 'kk' || q === 'ru') store.set(q);
  I.lang = (q === 'kk' || q === 'ru' ? q : store.get()) === 'kk' ? 'kk' : 'ru';
  // переключатель РУ / ҚАЗ в шапке
  const initSwitch = () => {
    const box = document.getElementById('lang'); if (!box) return;
    box.setAttribute('aria-label', 'Тіл / Язык');
    box.querySelectorAll('button[data-lang]').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.lang === I.lang));
      b.addEventListener('click', () => {
        if (b.dataset.lang === I.lang) return;
        store.set(b.dataset.lang);
        const u = new URL(location.href); u.searchParams.delete('lang'); history.replaceState(null, '', u.toString()); location.reload();
      });
    });
  };

  I.t = (key, vars) => {
    let s = I.dict[key] ?? I.ru[key] ?? key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
    return s;
  };
  // перевод статичного русского текста по значению
  I.tr = s => { const k = I.rev.get(norm(s)); return k !== undefined && I.dict[k] !== undefined ? I.dict[k] : s; };

  const isRich = el => {
    let txt = false, child = false;
    for (const n of el.childNodes) {
      if (n.nodeType === 3 && CYR.test(n.nodeValue)) txt = true;
      else if (n.nodeType === 1 && !SKIP.has(n.nodeName) && CYR.test(n.textContent)) child = true;
    }
    return txt && child;
  };
  // единицы перевода статичной разметки: text / html (смешанный контент) / attr
  I.collect = root => {
    const out = [];
    const walk = el => {
      if (SKIP.has(el.nodeName)) return;
      for (const a of ATTRS) { const v = el.getAttribute && el.getAttribute(a); if (v && CYR.test(v)) out.push({ type: 'attr', el, attr: a, value: norm(v) }); }
      if (isRich(el)) { out.push({ type: 'html', el, value: norm(el.innerHTML) }); return; }
      for (const n of [...el.childNodes]) {
        if (n.nodeType === 3 && CYR.test(n.nodeValue)) out.push({ type: 'text', node: n, value: norm(n.nodeValue) });
        else if (n.nodeType === 1) walk(n);
      }
    };
    walk(root);
    return out;
  };
  I.apply = root => {
    if (I.lang === 'ru') return;
    for (const u of I.collect(root)) {
      const k = I.rev.get(u.value); if (k === undefined || I.dict[k] === undefined) continue;
      const v = I.dict[k];
      if (u.type === 'attr') u.el.setAttribute(u.attr, v);
      else if (u.type === 'html') u.el.innerHTML = v;
      else { const m = u.node.nodeValue.match(/^(\s*)[\s\S]*?(\s*)$/); u.node.nodeValue = m[1] + v + m[2]; }
    }
  };
  // локализация данных (data/*.json): все строки с кириллицей, кроме служебных полей и имён
  const want = (x, key, parent, file) => CYR.test(x) && !DATA_SKIP.has(key) && !(file === 'teachers' && key === 'name') && !(file === 'teachers' && key === 'quote' && parent.quoteLang === 'kk');
  I.loc = (o, file) => {
    if (I.lang === 'ru') return o;
    const go = (x, key, parent) => {
      if (typeof x === 'string') return want(x, key, parent, file) ? I.tr(x) : x;
      if (Array.isArray(x)) return x.map(v => go(v, key, parent));
      if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, go(v, k, x)]));
      return x;
    };
    return go(o, '', {});
  };
  I.dataStrings = (o, file) => {
    const out = [];
    const go = (x, key, parent, path) => {
      if (typeof x === 'string') { if (want(x, key, parent, file)) out.push({ path, value: norm(x) }); }
      else if (Array.isArray(x)) x.forEach((v, i) => go(v, key, parent, path + '.' + ((v && (v.id || v.v)) || i)));
      else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) go(v, k, x, path ? path + '.' + k : k);
    };
    go(o, '', {}, '');
    return out;
  };

  const load = n => fetch(`i18n/${n}.json`).then(r => r.json());
  I.ready = (async () => {
    I.ru = await load('ru');
    for (const [k, v] of Object.entries(I.ru)) if (!k.startsWith('app.')) I.rev.set(norm(v), k);
    if (I.lang === 'kk') {
      try { I.dict = await load('kk'); } catch (e) { I.lang = 'ru'; }
    }
    document.documentElement.lang = I.lang === 'kk' ? 'kk' : 'ru';
    I.apply(document.documentElement);
    initSwitch();
  })();
})();
