(() => {
  const C = window.UNICUM_CONFIG, _ = (k, v) => I18N.t(k, v);
  const wa = t => `https://api.whatsapp.com/send?phone=${C.waPhone}&text=${encodeURIComponent(t)}`;
  const fmt = n => n.toLocaleString('ru-RU').replace(/\u00a0/g, ' ');
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const T_GENERAL = () => _('app.wa.general');
  const T_REQ = n => _('app.wa.req', { n });
  const DAT = id => _('app.req.' + id);
  const linkWa = (root = document) => {
    root.querySelectorAll('[data-wa="general"]').forEach(a => { a.href = wa(T_GENERAL()); a.target = '_blank'; a.rel = 'noopener'; });
    root.querySelectorAll('[data-wa-request]').forEach(a => { a.href = wa(T_REQ(a.dataset.waRequest)); a.target = '_blank'; a.rel = 'noopener'; });
    root.querySelectorAll('[data-wa-text]').forEach(a => { a.href = wa(a.dataset.waText); a.target = '_blank'; a.rel = 'noopener'; });
  };
  const share = t => `https://api.whatsapp.com/send?text=${encodeURIComponent(t + '\n' + location.origin + '/' + (I18N.lang === 'kk' ? '?lang=kk' : ''))}`;

  const NAMES = ['prices', 'schedule', 'quiz-rules', 'teachers'];
  const get = n => fetch(`data/${n}.json`).then(r => r.json());
  const dataP = Promise.all(NAMES.map(get));
  Promise.all([I18N.ready, dataP]).then(([, raw]) => {
    linkWa();
  // меню
  const burger = $('#burger'), nav = $('#nav');
  burger.addEventListener('click', () => { const o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
  nav.addEventListener('click', e => { if (e.target.tagName === 'A') { nav.classList.remove('open'); burger.setAttribute('aria-expanded', false); } });
  const navLinks = [...nav.querySelectorAll('a[href^="#"]')];
  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
  navLinks.forEach(a => { const s = document.querySelector(a.getAttribute('href')); if (s) io.observe(s); });
    const [P, S, Q, TE] = raw.map((d, i) => I18N.loc(d, NAMES[i]));
    const club = id => P.clubs.find(c => c.id === id);
    $('#clubChips').innerHTML = P.clubs.map(c => `<li>${esc(c.name.replace(/ \(.*\)$/, ''))}</li>`).join('');

    /* ---------- расписание ---------- */
    const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri'].map(k => [k, _('app.day.' + k)]);
    const jsDay = new Date().getDay(); const todayIdx = jsDay >= 1 && jsDay <= 5 ? jsDay - 1 : -1;
    let gId = 'g34', dIdx = todayIdx >= 0 ? todayIdx : 0;
    const groups = [...S.groups.map(g => ({ id: g.id, name: g.name })), { id: 'clubs', name: _('app.grp.clubs') }, { id: 'other', name: _('app.grp.otherShort'), full: _('app.grp.otherFull') }];
    const SHORT = { prep: _('app.grp.prepShort') };
    const gTabs = $('#groupTabs'), dTabs = $('#dayTabs'), body = $('#schedBody');
    gTabs.innerHTML = groups.map(g => `<button role="tab" id="gt-${g.id}" data-g="${g.id}" aria-controls="schedBody"${SHORT[g.id] || g.full ? ` title="${esc(g.full || g.name)}" aria-label="${esc(g.full || g.name)}"` : ''}>${esc(SHORT[g.id] || g.name)}</button>`).join('');
    dTabs.innerHTML = DAYS.map(([k, l], i) => `<button role="tab" data-d="${i}" aria-controls="schedBody" class="${i === todayIdx ? 'today' : ''}" data-today="${esc(_('app.today'))}">${l}</button>`).join('');
    const tabKeys = (wrap, attr, set) => wrap.addEventListener('keydown', e => {
      if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
      const bs = [...wrap.querySelectorAll('button')]; const i = bs.indexOf(document.activeElement); if (i < 0) return;
      const n = bs[(i + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length]; n.focus(); n.click();
    });
    tabKeys(gTabs); tabKeys(dTabs);
    const segHint = () => gTabs.classList.toggle('more', gTabs.scrollLeft + gTabs.clientWidth < gTabs.scrollWidth - 4);
    gTabs.addEventListener('scroll', segHint, { passive: true }); addEventListener('resize', segHint); requestAnimationFrame(segHint);
    gTabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { gId = b.dataset.g; renderS(); } });
    dTabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { dIdx = +b.dataset.d; renderS(); } });
    function renderS() {
      gTabs.querySelectorAll('button').forEach(b => { const on = b.dataset.g === gId; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
      const isGroup = S.groups.some(g => g.id === gId);
      dTabs.hidden = !isGroup;
      dTabs.querySelectorAll('button').forEach(b => { const on = +b.dataset.d === dIdx; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
      if (gId === 'other') { body.innerHTML = `<div class="empty">${esc(_('app.sched.other'))} <a href="${wa(_('app.wa.otherSched'))}" target="_blank" rel="noopener">${esc(_('app.ask'))}</a></div>`; return; }
      if (gId === 'clubs') {
        const ASK = ['english', 'dance', 'logoped', 'tutor'];
        const pr = c => c.price ? fmt(c.price) + ' ₸' : esc(c.priceText || _('app.onRequest'));
        body.innerHTML = `<div style="overflow-x:auto"><table class="clubs-t"><thead><tr><th>${esc(_('app.tbl.club'))}</th><th class="d-col">${esc(_('app.tbl.days'))}</th><th>${esc(_('app.tbl.time'))}</th><th>${esc(_('app.tbl.price'))}</th></tr></thead><tbody>${P.clubs.map(c => `<tr><td><b>${esc(c.name)}</b><small class="d-m nw">${esc(c.days)}</small>${c.lessons ? `<small class="blk">${esc(_('app.lessons', { n: c.lessons }))}</small>` : ''}</td><td class="nw d-col">${esc(c.days)}</td><td class="nw">${c.time.join('<br>')}${ASK.includes(c.id) && c.time.length ? '<br>' : ''}${ASK.includes(c.id) ? `<small class="ask">${esc(_('app.askTime'))}</small>` : ''}</td><td class="nw">${pr(c)}</td></tr>`).join('')}</tbody></table></div><p class="note">${esc(_('app.tbl.age'))}</p>`;
        return;
      }
      const g = S.groups.find(x => x.id === gId), dk = DAYS[dIdx][0];
      const list = `<div class="chips-only">${g.slots.map(s => `<div class="slot"><div class="slot-h"><b>${s.time}</b><span>${esc(s.label)}</span></div>${s.days[dk].length > 1 ? `<ol>${s.days[dk].map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : s.days[dk][0] === s.label ? '' : `<p style="margin:0">${esc(s.days[dk][0])}</p>`}</div>`).join('')}</div>`;
      const week = `<div class="week" role="table" aria-label="${esc(_('app.week.aria', { name: g.name }))}"><div class="wh">${esc(_('app.tbl.time'))}</div>${DAYS.map(([k, l], i) => `<div class="wh${i === todayIdx ? ' today' : ''}">${l}</div>`).join('')}${g.slots.map(s => `<div class="wt">${s.time}<br><small>${esc(s.label)}</small></div>${DAYS.map(([k], i) => `<div class="wd${i === todayIdx ? ' today' : ''}">${s.days[k].length > 1 ? `<ol>${s.days[k].map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : esc(s.days[k][0])}</div>`).join('')}`).join('')}</div>`;
      body.innerHTML = list + week;
    }
    renderS();
    const fab = $('.fab');
    if (fab && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => fab.classList.toggle('off', e.isIntersecting && innerWidth < 1024), { rootMargin: '0px 0px 20px 0px' }).observe(body);
    document.querySelectorAll('[data-group]').forEach(a => a.addEventListener('click', () => { gId = a.dataset.group; renderS(); }));

    /* ---------- калькулятор ---------- */
    const mainOpts = [...P.main.map(m => ({ id: m.id, name: m.name, price: m.price, sub: m.period })), { id: 'none', name: _('app.calc.noMain'), price: 0, sub: _('app.calc.onlyClubs') }];
    $('#mainOpts').innerHTML = mainOpts.map((m, i) => `<label class="opt"><input type="radio" name="main" value="${m.id}" ${i === 1 ? 'checked' : ''}><span class="box"></span><span class="nm">${esc(m.name)}<small>${esc(m.sub)}</small></span><span class="pr">${m.price ? fmt(m.price) + ' ₸' : '—'}</span></label>`).join('');
    $('#clubOpts').innerHTML = P.clubs.filter(c => c.price).map(c => `<label class="opt"><input type="checkbox" name="club" value="${c.id}"><span class="box"></span><span class="nm">${esc(c.name)}<small>${esc(c.days)}${c.lessons ? ` · ${esc(_('app.lessons', { n: c.lessons }))}` : ''}</small></span><span class="pr">${fmt(c.price)} ₸</span></label>`).join('');
    $('#reqOpts').innerHTML = [...P.onRequest, ...P.clubs.filter(c => !c.price)].map(o => `<div class="opt" aria-disabled="true"><span class="nm">${esc(o.name)}</span><span class="pr">${esc(o.priceText || _('app.onRequest'))}</span><a href="${wa(T_REQ(DAT(o.id)))}" target="_blank" rel="noopener">${esc(_('app.ask'))}</a></div>`).join('');
    const form = $('#calcForm');
    function calc() {
      const m = mainOpts.find(x => x.id === form.main.value);
      const items = []; if (m.price) items.push([m.name, m.price]);
      form.querySelectorAll('input[name=club]:checked').forEach(i => { const c = club(i.value); items.push([c.name, c.price]); });
      const sum = items.reduce((a, b) => a + b[1], 0);
      $('#calcSum').textContent = fmt(sum);
      $('#calcList').innerHTML = items.map(([n, p]) => `<li><span>${esc(n)}</span><b>${fmt(p)} ₸</b></li>`).join('') || `<li>${esc(_('app.calc.empty'))}</li>`;
      const btn = $('#calcWa');
      btn.href = items.length ? wa(_('app.wa.calc', { items: items.map(x => x[0]).join(', '), sum: fmt(sum) })) : wa(T_GENERAL());
      btn.target = '_blank'; btn.rel = 'noopener';
      const sh = $('#calcShare'); sh.hidden = !items.length; sh.href = share(_('app.share.calc', { items: items.map(x => `${x[0]} — ${fmt(x[1])} ₸`).join(', '), sum: fmt(sum) }));
    }
    form.addEventListener('change', calc); calc();

    /* ---------- педагоги ---------- */
    $('#teacherGrid').innerHTML = TE.map(t => `<article class="teacher"><div class="av" aria-hidden="true">${esc(t.name.split(' ').map(w => w[0]).slice(0, 2).join(''))}</div><h3>${esc(t.name)}</h3><p class="role">${esc(t.role)}</p><div class="facts">${t.facts.map(f => `<p class="fact">${esc(f)}</p>`).join('')}</div><blockquote lang="${I18N.lang === 'kk' ? 'kk' : t.quoteLang}">«${esc(t.quote)}»${t.tr && I18N.lang !== 'kk' ? `<small lang="ru">${esc(t.tr)}</small>` : ''}</blockquote></article>`).join('');

    /* ---------- квиз ---------- */
    const card = $('#quizCard'); let step = 0; const A = {};
    const opt = (sid, v) => Q.steps.find(s => s.id === sid).options.find(o => o.v === v);
    const langOpts = Q.steps[2].extra;
    function stepValid() { const s = Q.steps[step]; if (!A[s.id]) return false; if (step === 2 && A.goal === 'prep' && !A.lang) return false; return true; }
    function renderQ() {
      if (step > 2) return renderRes();
      const s = Q.steps[step];
      const optsHtml = (list, key) => `<div class="q-opts" role="group">${list.map(o => `<button type="button" class="q-opt${o.wide ? ' wide' : ''}" data-k="${key}" data-v="${o.v}" aria-pressed="${A[key] === o.v}"><b>${esc(o.t)}</b>${o.s ? `<small>${esc(o.s)}</small>` : ''}</button>`).join('')}</div>`;
      card.innerHTML = `<div class="q-top"><span>${esc(_('app.quiz.step', { n: step + 1 }))}</span><span>${esc(s.label)}</span></div><div class="bar"><i style="width:${(step + 1) / 3 * 100}%"></i></div>
        <p class="q-title">${esc(s.title)}</p>${optsHtml(s.options, s.id)}
        ${step === 2 && A.goal === 'prep' ? `<p class="q-sub">${esc(langOpts.title)}</p>${optsHtml(langOpts.options, 'lang')}` : ''}
        <div class="q-nav"><button type="button" class="btn ghost" id="qBack" ${step === 0 ? 'disabled' : ''}>${esc(_('app.quiz.back'))}</button><button type="button" class="btn main" id="qNext" ${stepValid() ? '' : 'disabled'}>${esc(step === 2 ? _('app.quiz.show') : _('app.quiz.next'))}</button></div>`;
    }
    card.addEventListener('click', e => {
      const o = e.target.closest('.q-opt');
      if (o) { A[o.dataset.k] = o.dataset.v; if (o.dataset.k === 'age' && o.dataset.v === '7-12' && ['minisad', 'prep'].includes(A.goal)) delete A.goal; renderQ(); return; }
      if (e.target.id === 'qBack') { step--; renderQ(); }
      if (e.target.id === 'qNext' && stepValid()) { step++; renderQ(); card.scrollIntoView({ block: 'nearest' }); }
      if (e.target.closest('.again')) { for (const k in A) delete A[k]; step = 0; renderQ(); }
    });
    function decide() {
      const { age, goal, time } = A;
      if (age === '7-12') return goal === 'prodlenka' ? 'prodlenka' : goal === 'club' ? 'clubs' : 'school';
      if (goal === 'club') return 'clubs';
      if (goal === 'prodlenka') return 'prodlenka';
      if (goal === 'prep') return age === '5-7' ? 'prep' : 'minisad';
      if (goal === 'minisad') return 'minisad';
      return age === '5-7' ? 'prep' : 'minisad';
    }
    function renderRes() {
      const key = decide(), R = Q.results[key]; const t = A.time;
      let title = R.title, items = [...R.items], price = R.price, period = R.period, slot = '', clubs = '';
      if (key === 'prep') title = _(A.lang === 'kk' ? 'app.res.prepKk' : 'app.res.prepRu', { title });
      if (key === 'minisad') {
        const g = A.age === '3-4' ? 'g34' : A.age === '4-5' ? 'g45' : null;
        title = _('app.res.age' + A.age.replace('-', ''), { title });
        slot = g ? `${esc(_('app.res.slotMini'))} <a href="#schedule" data-group="${g}">${esc(_('app.res.slotMiniLink'))}</a>` : esc(_('app.res.slotOther'));
        if (t === 'evening') slot += ' ' + esc(_('app.res.miniEvening'));
      }
      if (key === 'prep') { slot = `${esc(_('app.res.slotPrep'))} <a href="#schedule" data-group="prep">${esc(_('app.res.slotPrepLink'))}</a>`; if (t === 'evening') slot += ' ' + esc(_('app.res.prepEvening')); }
      if (key === 'clubs' || key === 'school') {
        const ids = Q.clubsByTime[t] || Q.clubsByTime.any;
        const h = x => +x.slice(0, 2) + +x.slice(3, 5) / 60;
        const timeFilter = c => t === 'evening' ? c.time.filter(x => h(x) >= 17.5) : t === 'morning' ? c.time.filter(x => h(x) < 13) : t === 'day' ? c.time.filter(x => h(x) >= 13 && h(x) < 17.5) : c.time;
        clubs = `<ul class="res-clubs">${ids.map(club).map(c => `<li><b>${esc(c.name)}</b><span>${timeFilter(c)[0] || c.time[0] || esc(_('app.timeAskShort'))} · ${c.price ? fmt(c.price) + ' ₸' : esc(c.priceText || _('app.onRequest'))}</span></li>`).join('')}</ul><p class="note">${esc(Q.clubsNote)}.</p>`;
      }
      if (key === 'school') clubs += `<p class="res-slot">${esc(_('app.res.prodlenka'))}</p>`;
      const ageT = opt('age', A.age).t, goalT = opt('goal', A.goal).t, timeO = opt('time', A.time), timeT = timeO.t + (timeO.s ? ` (${timeO.s})` : '');
      const msg = _('app.wa.quiz', { age: ageT, goal: goalT, time: timeT, title });
      card.innerHTML = `<div class="res"><div class="q-top"><span>${esc(_('app.res.done'))}</span><span>${esc(ageT)} · ${esc(goalT.toLowerCase())} · ${esc(timeO.t.toLowerCase())}</span></div><div class="bar"><i style="width:100%"></i></div>
        <span class="tag">${esc(_('app.res.recommend'))}</span><h3>${esc(title)}</h3>
        ${items.length ? `<ul class="ticks">${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}${clubs}
        ${price ? `<div class="res-price"><span>${esc(period)}</span><b>${fmt(price)} ₸</b></div><p class="res-note">${esc(_('app.res.priceNote'))}</p>` : key === 'prodlenka' ? `<div class="res-price"><span>${esc(period)}</span><b>${esc(_('app.onRequest'))}</b></div>` : ''}
        ${slot ? `<p class="res-slot">${slot}</p>` : ''}
        <a class="btn main" href="${wa(msg)}" target="_blank" rel="noopener">${esc(_('app.res.enroll'))}</a>
        <a class="btn sec" href="#prices" id="toCalc">${esc(_('app.res.toCalc'))}</a>
        <a class="share" href="${share(price ? _('app.share.resPrice', { title, price: fmt(price), period }) : _('app.share.res', { title }))}" target="_blank" rel="noopener">${esc(_('app.res.share'))}</a>
        <button type="button" class="again">${esc(_('app.res.again'))}</button></div>`;
      card.querySelectorAll('[data-group]').forEach(a => a.addEventListener('click', () => { gId = a.dataset.group; renderS(); }));
      $('#toCalc').addEventListener('click', () => {
        const m = key === 'prep' ? 'prep' : key === 'minisad' ? 'minisad' : 'none';
        form.querySelector(`input[name=main][value=${m}]`).checked = true; calc();
      });
    }
    renderQ();
  }).catch(() => { $('#quizCard').innerHTML = `<p>${esc(_('app.err.load'))} <a data-wa="general" href="#">${esc(_('app.err.wa'))}</a></p>`; linkWa($('#quizCard')); });
})();
