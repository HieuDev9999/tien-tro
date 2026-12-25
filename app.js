/* app.js: giao diện Tiền Trọ. Mọi chữ người dùng nhập đều đi qua textContent. MIT. */
(function () {
  'use strict';
  const C = window.TienTroCore, A = window.TienTroArt, M = window.Motion, Img = window.TienTroBillImage, X = window.XlsxLite, VietQR = window.VietQR, KEY = 'tien-tro-v1';
  const $ = (id) => document.getElementById(id), app = $('app'), panel = $('panel'), house = $('house'), scene = $('scene');
  const money = C.money, num = C.num, wide = () => window.innerWidth >= 1000;

  /* ---------- Dựng phần tử ---------- */
  function h(tag, props, ...kids) {
    const [name, ...cls] = tag.split('.'), el = document.createElement(name || 'div'); if (cls.length) el.className = cls.join(' ');
    if (props && (typeof props !== 'object' || props.nodeType || Array.isArray(props))) { kids.unshift(props); props = null; }
    for (const k in props || {}) { const v = props[k]; if (v == null || v === false) continue; if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'value') el.value = v; else if (k === 'svg') el.innerHTML = v; else el.setAttribute(k, v === true ? '' : v); }
    kids.flat(3).forEach((k) => { if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(k)); });
    if (name === 'button' && !el.hasAttribute('type')) el.type = 'button';
    return el;
  }
  const fill = (el, ...kids) => el.replaceChildren(...kids.flat(3).filter((k) => k != null && k !== false && k !== ''));
  const I = { // biểu tượng 24x24, một nét 1,8
    left: 'M14.5 6 8.5 12l6 6', right: 'M9.5 6l6 6-6 6', plus: 'M12 5v14M5 12h14', close: 'M6 6l12 12M18 6 6 18', check: 'M5 12.5 10 17.5 19 7', house: 'M4 20V9l8-5 8 5v11M9.5 20v-6h5v6M4 20h16', meter: 'M5 4h14v16H5zM8 8h8v4H8zM12 15.5h.01', book: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM9 9h6M9 13h6', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5', share: 'M12 15V4M8 8l4-4 4 4M5 13v6h14v-6', down: 'M12 4v11M8 11l4 4 4-4M5 19h14', copy: 'M9 9h10v11H9zM15 9V4H5v11h4', bulb: 'M9 17h6M10 20h4M12 4a5.5 5.5 0 0 0-3 10.1V17h6v-2.9A5.5 5.5 0 0 0 12 4z', pen: 'M5 19l1-4L16 5l3 3L9 18z', note: 'M6 4h12v16l-3-2-3 2-3-2-3 2zM9 9h6M9 13h4', warn: 'M12 5 3.5 19h17zM12 11v3.5M12 16.9h.01', trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', undo: 'M8 6 4 10l4 4M4 10h10a5 5 0 0 1 0 10h-3', drop: 'M12 4c4 5 6 7.5 6 10.5a6 6 0 0 1-12 0C6 11.5 8 9 12 4z', bolt: 'M13 3 6 13.5h5L10 21l8-11h-5.5z', key: 'M8 15.5a3.5 3.5 0 1 1 3.2-5H20v3h-2v2.5h-3v-2.5h-3.8A3.5 3.5 0 0 1 8 15.5z' };
  const icon = (n, size) => h('span.i', { svg: `<svg viewBox="0 0 24 24" width="${size || 20}" height="${size || 20}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[n]}"/></svg>` });
  const btn = (cls, label, onclick, ic, more) => h('button.btn' + (cls ? '.' + cls : ''), Object.assign({ onclick }, more), ic && icon(ic), h('span', label));
  const STATE_ICON = { paid: 'check', billed: 'note', unread: 'meter', read: 'pen', vacant: 'key' };
  const chip = (row) => { const debt = row.debt && row.status !== 'paid'; return h('span.chip', { 'data-s': debt ? 'debt' : row.status }, icon(debt ? 'warn' : STATE_ICON[row.status], 16), C.statusText(row)); };

  let uid = 0;
  /** Ô nhập có nhãn, tự đọc "2tr8", "850k" và báo lỗi ngay dưới ô. */
  function field(label, o) {
    const id = 'f' + ++uid, t = o.type || 'text', isNum = t !== 'text', show = (v) => (v == null || (v === 0 && o.blank0) ? '' : t === 'money' ? num(v) : String(v)), err = h('p.err', { id: id + 'e', hidden: true });
    const inp = h('input', { id, value: show(o.value), inputmode: t === 'money' ? 'text' : isNum ? 'numeric' : null, autocomplete: 'off', placeholder: o.placeholder, maxlength: o.max || (isNum ? 16 : 60), 'aria-describedby': id + 'e', enterkeyhint: o.enter || 'done' });
    const read = () => { const s = inp.value.trim(); if (t === 'text') return { v: s }; if (s === '') return { v: null }; const v = t === 'money' ? C.parseMoney(s, o.neg) : /^\d[\d.]*$/.test(s) ? +s.replace(/\./g, '') : null; if (v == null) return { bad: t === 'money' ? 'Chỉ nhập số tiền, ví dụ 2.800.000 hoặc 2tr8.' : 'Chỉ nhập chữ số.' }; if ((o.lo != null && v < o.lo) || (o.hi != null && v > o.hi)) return { bad: `Nhập số từ ${num(o.lo || 0)} đến ${num(o.hi)}.` }; return { v }; };
    const say = (m) => { err.textContent = m || ''; err.hidden = !m; inp.toggleAttribute('aria-invalid', !!m); if (m) inp.setAttribute('aria-invalid', 'true'); };
    inp.addEventListener('input', () => { const r = read(); if (!r.bad) { say(''); o.oninput && o.oninput(r.v); } });
    inp.addEventListener('blur', () => { const r = read(); say(r.bad); if (!r.bad && t === 'money') inp.value = show(r.v); }); inp.addEventListener('change', () => { const r = read(); say(r.bad); });
    const el = h('div.field' + (o.cls ? '.' + o.cls : ''), h('label', { for: id }, label), h('div.inp', inp, o.unit && h('span.unit', { 'aria-hidden': 'true' }, o.unit)), err, o.hint && h('p.hint', o.hint));
    return Object.assign(el, { input: inp, read, say, set: (v) => { inp.value = show(v); say(''); } });
  }
  function choice(legend, value, opts, on) {
    const name = 'c' + ++uid; return h('fieldset.choice', h('legend', legend), opts.map(([v, title, sub]) => h('label', h('input', { type: 'radio', name, value: v, checked: v === value, onchange: () => on(v) }), h('span', h('b', title), sub && h('small', sub)))));
  }

  /* ---------- Số lăn như công tơ ---------- */
  const strip = '0123456789'.split('').map((d) => `<i>${d}</i>`).join('');
  function setOdo(el, text, dim) {
    const ch = [...text], old = el.children;
    while (old.length > ch.length) el.firstChild.remove();
    while (old.length < ch.length) el.prepend(document.createElement('span'));
    ch.forEach((c, i) => {
      let d = old[i]; const dig = /\d/.test(c), fromRight = ch.length - 1 - i;
      if (!dig) { if (!d.className.startsWith('od-sep') || d.textContent !== c) { const n = h('span.od-sep', c); d.replaceWith(n); } return; }
      if (d.className.indexOf('od-d') !== 0) { const n = h('span.od-d', { svg: `<span class="od-s" style="transform:translateY(0%)">${strip}</span>` }); d.replaceWith(n); d = n; if (!M.reduced) void n.offsetWidth; }
      const s = d.firstChild; s.style.transitionDelay = Math.min(fromRight, 9) * 35 + 'ms'; s.style.transform = `translateY(-${+c * 10}%)`; d.classList.toggle('dim', !!dim && i < dim);
    });
  }

  /* ---------- Trạng thái ---------- */
  let state, R, cur, view = 'home', arg = null, live = null, readId = null, storageOk = true;
  const today = () => { const d = new Date(); return C.monthOf(d) + '-' + String(d.getDate()).padStart(2, '0'); };
  function load() { let t = null; try { t = localStorage.getItem(KEY); } catch (e) { storageOk = false; } if (t) try { return C.restore(t); } catch (e) { /* bản lưu hỏng thì mở dữ liệu mẫu */ } return C.sampleState(C.monthOf(new Date())); }
  function save() { try { localStorage.setItem(KEY, C.backup(state)); storageOk = true; } catch (e) { if (storageOk) toast('Trình duyệt không cho lưu dữ liệu. Hãy vào Cài đặt, bấm Sao lưu trước khi đóng trang.'); storageOk = false; } }
  const res = () => R[cur], mon = () => state.months[cur], rowOf = (id) => res() && res().rows.find((r) => r.id === id), isLast = () => cur === C.lastMonth(state);
  function commit(o) { save(); R = C.compute(state); if (!state.months[cur]) cur = C.lastMonth(state); paint(o); }
  /** Làm một việc có thể hoàn tác. */
  function act(text, fn) { const snap = JSON.stringify(state), was = cur; live = null; fn(); commit(); show(view, arg, { still: true }); toast(text, () => back(snap, was)); }
  function back(snap, was) { live = null; state = JSON.parse(snap); cur = was; commit(); show(view === 'room' && !rowOf(arg) ? 'home' : view, arg, { still: true }); }

  function toast(text, undo) {
    const box = $('toasts'); while (box.children.length > 1) box.firstChild.remove();
    const t = h('div.toast', h('span', text), undo && h('button', { onclick: () => { t.remove(); undo(); } }, icon('undo', 18), 'Hoàn tác'), h('button.x', { 'aria-label': 'Đóng thông báo', onclick: () => t.remove() }, icon('close', 18)));
    box.append(t); M.run(t, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 320 }); setTimeout(() => t.remove(), undo ? 9000 : 6000);
  }

  /* ---------- Ngôi nhà ---------- */
  let sig = '', bays = new Map();
  const seedOf = (id) => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);
  const bayState = (r) => (r.status === 'read' ? 'read' : r.status);
  function sizeHouse() {
    if (!house.dataset.cols) return; const cols = +house.dataset.cols, n = +house.dataset.floors, w = wide() ? Math.min(window.innerWidth * 0.46, 760) - 72 : window.innerWidth - 24, units = cols * A.BAY + A.STAIR;
    let u = Math.min(w / units, 1.45); if (wide()) u = Math.min(u, Math.max(0.78, (window.innerHeight - 236 - 27 * n) / (A.ROOF_H + n * A.BAY_H + A.GROUND_H)));
    house.style.width = Math.floor(units * u) + 'px'; house.style.setProperty('--bay', (A.BAY / units) * 100 + '%'); house.classList.toggle('tight', u * A.BAY < 86);
  }
  function drawBay(b, r) {
    const key = [bayState(r), r.debt && r.status !== 'paid', r.name].join('|'); b.el.setAttribute('aria-label', `${C.roomTitle(r.name)}${r.tenant ? ', ' + r.tenant : ''}, ${C.statusText(r).toLowerCase()}${r.left > 0 ? ', còn ' + money(r.left) : ''}. Mở phòng này`);
    if (b.key === key) return false; const was = b.key; b.key = key; b.art.innerHTML = A.bay(b.seed, bayState(r), r.debt && r.status !== 'paid'); b.plate.textContent = r.name; b.el.dataset.s = r.debt && r.status !== 'paid' ? 'debt' : r.status; b.tag.replaceChildren(icon(r.debt && r.status !== 'paid' ? 'warn' : STATE_ICON[r.status], 14), h('span', r.status === 'read' ? 'Đã ghi' : C.statusText(r)));
    return was != null;
  }
  /** Bật đèn: chớp hai nhịp như đèn tuýp, ánh sáng loang ra tường, bóng mèo hay chậu cây nhô lên. */
  function lightUp(b, delay) {
    const d = delay || 0, q = (s) => b.el.querySelector(s); M.run(q('.a-lit'), [{ opacity: 0 }, { opacity: 0.8, offset: 0.12 }, { opacity: 0.1, offset: 0.24 }, { opacity: 0.9, offset: 0.36 }, { opacity: 0.35, offset: 0.46 }, { opacity: 1, offset: 0.62 }, { opacity: 1 }], { duration: 620, delay: d, easing: 'linear' });
    M.run(b.glow, [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 700, delay: d + 260 }); M.run(q('.a-sil'), [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 560, delay: d + 380, easing: M.ease.spring });
  }
  function paintHouse(o) {
    const rows = res() ? res().rows : []; house.dataset.empty = rows.length ? '' : '1';
    if (!rows.length) { if (sig !== 'lot') { sig = 'lot'; bays.clear(); house.style.width = ''; delete house.dataset.cols; house.className = 'house'; house.replaceChildren(h('div.lot', { svg: A.lot() }), h('p.lot-say', 'Đất còn trống. Nhập số tầng và số phòng để dựng nhà.')); } return; }
    const f = C.floorsOf(rows), top = f.floors.length - 1, bikes = C.countBikes(rows), s = JSON.stringify([f.floors.map((x) => [x.no, x.rooms.map((r) => r.id)]), bikes, state.house]);
    if (s !== sig) {
      sig = s; bays.clear(); const parts = [h('div.roof', { svg: A.roof(f.cols, 3, f.cols - f.floors[top].rooms.length) })];
      for (let i = top; i >= 0; i--) {
        const fl = f.floors[i], el = h('div.floor', { role: 'group', 'aria-label': 'Tầng ' + fl.no });
        fl.rooms.forEach((r) => { const b = { seed: seedOf(r.id), key: null, art: h('span.art'), glow: h('span.glow'), plate: h('span.plate'), tag: h('span.tag') }; b.el = h('button.bay', { onclick: () => show('room', r.id, { from: b.el }) }, b.art, b.glow, b.plate, b.tag); bays.set(r.id, b); el.append(b.el); });
        const miss = f.cols - fl.rooms.length; if (miss) el.append(h('div.gap', { svg: A.gap(miss, i === top, i), style: `width:calc(var(--bay)*${miss})`, 'data-top': i === top ? '1' : null }));
        el.append(h('div.stair', { svg: A.stair(118) }, h('span', fl.no))); parts.push(el);
      }
      parts.push(h('div.ground', { svg: A.ground(f.cols, bikes, rows.length) }, h('p.sign', state.house || 'Nhà trọ'))); house.replaceChildren(...parts); house.dataset.cols = f.cols; house.dataset.floors = f.floors.length; sizeHouse(); o = Object.assign({ fresh: true }, o);
    }
    rows.forEach((r) => { const b = bays.get(r.id), was = b.el.dataset.s, changed = drawBay(b, r); if (changed && r.status === 'paid' && was !== 'paid') lightUp(b, o && o.lightDelay); else if (changed) M.run(b.el.querySelector('.a-dim'), [{ opacity: 0 }, { opacity: 1 }], { duration: 420 }); b.el.toggleAttribute('data-open', view === 'room' && arg === r.id); });
    return o;
  }
  let odoTimer = 0;
  function paint(o) {
    paintHouse(o); const r = res(), has = !!r && r.rows.length > 0; app.toggleAttribute('data-none', !has); $('house-name').textContent = state.house || 'Tiền Trọ';
    $('month').textContent = cur ? 'Tháng ' + C.monthLabel(cur) : ''; $('prev').disabled = !cur || C.months(state)[0] === cur; $('prev').setAttribute('aria-label', 'Xem tháng trước');
    if (cur) { const last = isLast(); $('next').replaceChildren(icon(last ? 'plus' : 'right')); $('next').setAttribute('aria-label', (last ? 'Mở tháng ' : 'Xem tháng ') + C.monthLabel(C.shift(cur, 1))); $('next').title = $('next').getAttribute('aria-label'); }
    if (has) {
      const wait = r.unread + r.waiting, roll = () => { setOdo($('odo'), num(Math.max(0, r.paid)) + ' đ'); };
      $('till-label').textContent = 'Đã thu tháng ' + +cur.slice(5); $('odo-sr').textContent = money(r.paid); clearTimeout(odoTimer); if (o && o.odoDelay && !M.reduced) odoTimer = setTimeout(roll, o.odoDelay); else roll();
      $('till-sub').textContent = r.allPaid ? `Đủ ${r.live} phòng. Cả nhà sáng đèn.` : [r.left > 0 && `Còn ${money(r.left)}`, wait && `${wait} phòng chưa có phiếu`].filter(Boolean).join(', ') || 'Chưa có phiếu nào';
      scene.toggleAttribute('data-night', r.allPaid); if (r.allPaid && o && o.pay) M.stagger(scene.querySelectorAll('.star'), [{ opacity: 0, transform: 'scale(0)' }, { opacity: 1, transform: 'scale(1)' }], { each: 26, delay: 500, duration: 700 });
    } else scene.removeAttribute('data-night');
    paintSample(); [...$('dock').children].forEach((b) => b.toggleAttribute('aria-current', b.dataset.v === view)); [...$('dock').children].forEach((b) => { if (b.dataset.v === view) b.setAttribute('aria-current', 'page'); });
    if (live) live.forEach((f) => f());
  }
  function paintSample() {
    const el = $('sample'); if (!state.sample) { el.replaceChildren(); el.hidden = true; return; } if (el.children.length) return; el.hidden = false;
    el.append(h('span', 'Đây là dữ liệu mẫu'), h('button', { onclick: startOwn }, 'Xóa mẫu, nhập nhà của tôi'));
  }
  function startOwn() { act('Đã xóa dữ liệu mẫu.', () => { state = C.emptyState(); cur = null; view = 'home'; arg = null; }); panel.querySelector('input') && focusOn(panel.querySelector('input')); }
  const focusOn = (el) => { try { el.focus({ preventScroll: wide() }); } catch (e) { el.focus(); } };

  /* ---------- Đã nhận tiền ---------- */
  function pay(id, amount) {
    const row = rowOf(id), snap = JSON.stringify(state), at = cur; if (!row || !(amount > 0)) return;
    mon().rooms[id].pays.push({ amount, at: today() }); const left = row.left - amount, sheet = !wide() && view !== 'home'; save(); R = C.compute(state);
    const go = (v, x) => show(v, x, { still: true, paint: { pay: true, lightDelay: sheet ? 260 : 60, odoDelay: sheet ? 900 : 700 } });
    if (sheet) { lower(() => go('home', null)); try { if (window.history.state && window.history.state.tt) window.history.back(); } catch (e) { /* không sao */ } } else go(view, arg);
    const b = bays.get(id), box = b && b.el.getBoundingClientRect(); if (!wide() && b && (box.top < 60 || box.bottom > window.innerHeight - 80)) window.scrollTo({ top: Math.max(0, box.top + window.scrollY - window.innerHeight * 0.45), behavior: 'auto' });
    flyMoney(b ? b.el : null, amount, sheet ? 200 : 0);
    toast(left <= 0 ? `${row.name} đã trả đủ ${money(amount)}.` : `Đã ghi ${row.name} trả ${money(amount)}, còn ${money(left)}.`, () => back(snap, at));
  }
  function flyMoney(el, amount, delay) {
    if (M.reduced || !el) return; const a = el.getBoundingClientRect(), z = $('odo').getBoundingClientRect(), t = h('div.fly', { 'aria-hidden': 'true' }, '+' + num(amount)); if (z.bottom < 0) return; document.body.append(t);
    const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = z.left + Math.min(z.width, 200) / 2, y1 = z.top + z.height / 2;
    M.run(t, [{ transform: `translate(${x0}px,${y0}px) translate(-50%,-50%) scale(.6)`, opacity: 0 }, { transform: `translate(${x0}px,${y0 - 26}px) translate(-50%,-50%) scale(1)`, opacity: 1, offset: 0.25 }, { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 20 + Math.abs(y0 - y1) * 0.35}px) translate(-50%,-50%) scale(1)`, opacity: 1, offset: 0.65 }, { transform: `translate(${x1}px,${y1}px) translate(-50%,-50%) scale(.7)`, opacity: 0 }], { duration: 820, delay: delay + 120, easing: 'cubic-bezier(.5,0,.3,1)' }).finished.catch(() => {}).then(() => t.remove());
  }

  /* ---------- Đồng hồ ---------- */
  function meter(id, key, onEnter) {
    const elec = key === 'e', unit = elec ? 'kWh' : 'm³', en = () => mon().rooms[id][key], x = () => rowOf(id)[key], fid = 'm' + ++uid; let settled = en().now != null, turn = 0;
    const drums = h('div.odo.drums', { 'aria-hidden': 'true' }), disc = h('span.disc', { 'aria-hidden': 'true', svg: elec ? '<svg viewBox="0 0 120 14"><ellipse cx="60" cy="7" rx="58" ry="5.5" fill="#aebcbd"/><ellipse cx="60" cy="6" rx="58" ry="4.6" fill="#dfe8e8"/><rect class="mark" x="56" y="6.4" width="9" height="4.6" fill="#cf3324"/></svg>' : '<svg viewBox="0 0 30 30"><g class="mark"><path d="M15 3l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" fill="#cf3324"/></g></svg>' });
    const inp = h('input', { id: fid, inputmode: 'numeric', autocomplete: 'off', maxlength: 9, enterkeyhint: 'next', value: en().now == null ? '' : String(en().now), 'aria-describedby': fid + 'o' });
    const oldLine = h('div.meter-old'), out = h('p.meter-out', { id: fid + 'o', 'aria-live': 'polite' }), ask = h('div.meter-ask'); let baseOpen = false, askKey = '';
    const el = h('div.meter', { 'data-k': key }, h('label', { for: fid }, icon(elec ? 'bolt' : 'drop'), h('b', elec ? 'Số điện mới' : 'Số nước mới'), h('small', 'chỉ ghi số đen')), h('div.face', h('div.window', drums, h('span.u', { 'aria-hidden': 'true' }, unit)), disc, inp), oldLine, out, ask);
    const set = (patch) => { Object.assign(en(), patch); commit(); };
    inp.addEventListener('input', () => { const v = C.parseReading(inp.value), t = v == null ? '' : inp.value.replace(/,.*$/, '').replace(/\D/g, ''); if (inp.value !== t) inp.value = t; const e = en(), o = x().old; e.now = v; if (v == null || (o != null && v >= o && e.how === 'roll')) { delete e.how; delete e.end; delete e.start; } settled = v != null && o != null && String(v).length >= String(o).length;
      if (!M.reduced) { turn += 360; M.run(disc.querySelector('.mark'), elec ? [{ transform: 'translateX(-52px)' }, { transform: 'translateX(52px)' }] : [{ transform: `rotate(${turn - 360}deg)` }, { transform: `rotate(${turn}deg)` }], { duration: 480 }); } commit(); });
    inp.addEventListener('blur', () => { if (en().now != null) { settled = true; update(); } });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); settled = true; update(); if (onEnter && !el.stuck()) onEnter(); } });
    const again = () => { set({ now: null, how: undefined, end: undefined, start: undefined, ok: undefined }); inp.value = ''; settled = false; update(); focusOn(inp); };
    function update() {
      const r = x(), e = en(), empty = e.now == null, s = String(empty ? r.old == null ? 0 : r.old : e.now).padStart(5, '0'); drums.classList.toggle('long', s.length > 6); setOdo(drums, s, empty ? 99 : s.length - String(e.now).length); el.dataset.empty = empty ? '1' : '';
      const need = r.old == null || baseOpen || e.base != null, ok = need ? 'form' : 'line' + r.old;
      if (oldLine.dataset.k !== ok) { oldLine.dataset.k = ok; if (need) { const f = field(r.prev == null ? 'Số cũ, ghi lần trước' : `Số cũ (tháng trước ghi ${num(r.prev)})`, { type: 'int', value: e.base == null ? r.old : e.base, hi: 99999999, lo: 0, oninput: (v) => { if (v == null) delete en().base; else en().base = v; baseOpen = true; commit(); }, hint: r.prev == null ? 'Nhập một lần thôi, từ tháng sau công cụ tự nhớ.' : 'Dùng khi khách mới vào giữa tháng hoặc tháng trước ghi sai. Để trống để lấy lại số tháng trước.' }); oldLine.replaceChildren(f); } else oldLine.replaceChildren(h('span', 'Số cũ ', h('b', num(r.old))), h('button.link', { onclick: () => { baseOpen = true; update(); focusOn(oldLine.querySelector('input')); } }, 'Sửa số cũ')); }
      const showAsk = settled && ['lower', 'jump', 'bad'].includes(r.kind) || e.how;
      out.textContent = empty ? 'Chưa ghi.' : r.old == null ? 'Nhập thêm số cũ để tính số đã dùng.' : r.valid || r.kind === 'jump' ? `Đã dùng ${num(r.used)} ${unit}.${r.avg == null ? '' : ` Trung bình ${num(r.avg)}.`}${r.kind === 'zero' ? ' Phòng có người mà không dùng, bạn xem lại nhé.' : ''}` : r.kind === 'lower' && !showAsk ? 'Đang gõ.' : ''; out.dataset.ok = r.valid ? '1' : '';
      const k = showAsk ? [r.kind === 'jump' ? 'jump' + r.used : '', e.how || (r.kind === 'lower' ? 'lower' + r.old : '')].join('/') : ''; if (k !== askKey) { askKey = k; paintAsk(r, e, k); } el.querySelectorAll('.swap-out').forEach((p) => { p.textContent = r.used != null ? `Tính ra ${num(r.used)} ${unit}.` : 'Số cuối phải từ ' + num(r.old || 0) + ' trở lên, và số mới không nhỏ hơn số đầu của đồng hồ mới.'; });
    }
    function paintAsk(r, e, k) {
      ask.replaceChildren(); if (!k) return; const add = (...c) => ask.append(h('div.ask', c));
      if (!e.how && r.kind === 'lower') add(h('p', h('b', `${num(e.now)} nhỏ hơn số cũ ${num(r.old)}.`), ' Chuyện gì đã xảy ra?'), h('div.opts', btn('', 'Gõ nhầm, nhập lại', again, 'pen'), btn('', 'Đã thay đồng hồ mới', () => set({ how: 'swap', end: null, start: 0 }), 'meter'), btn('', 'Đồng hồ chạy hết vòng số', () => set({ how: 'roll' }), 'undo')));
      if (e.how === 'swap') add(h('p', h('b', 'Thay đồng hồ.'), ' Cộng phần đã chạy trên cả hai đồng hồ.'), h('div.row2', field('Số cuối của đồng hồ cũ', { type: 'int', value: e.end, lo: 0, hi: 99999999, oninput: (v) => set({ end: v }) }), field('Số đầu của đồng hồ mới', { type: 'int', value: e.start || 0, lo: 0, hi: 99999999, oninput: (v) => set({ start: v || 0 }) })), h('p.swap-out'), h('button.link', { onclick: () => { set({ how: undefined, end: undefined, start: undefined }); } }, 'Không phải thay đồng hồ'));
      if (e.how === 'roll') add(h('p', h('b', 'Đồng hồ hết vòng.'), ` Chạy từ ${num(r.old)} qua ${num(C.rollSize(r.old) - 1)}, về 0 rồi tới ${num(e.now)}.`), h('button.link', { onclick: () => set({ how: undefined }) }, 'Không phải hết vòng số'));
      if (r.kind === 'jump') add(h('p', h('b', `${num(r.used)} ${unit}${r.avg ? `, gấp ${(r.used / r.avg).toFixed(1).replace('.', ',')} lần mọi khi.` : ' là rất nhiều.'}`), ' Số này có đúng không?'), h('div.opts', btn('', 'Đúng rồi, giữ số này', () => { set({ ok: en().now }); if (onEnter) onEnter(); }, 'check'), btn('', 'Gõ lại', again, 'pen')));
      M.run(ask.firstChild, [{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 260 });
    }
    update(); return Object.assign(el, { input: inp, update, stuck: () => { const r = x(); return en().now != null && !r.valid; }, settle: () => { settled = true; update(); } });
  }
  const usesWaterMeter = () => res().waterMeter;

  /* ---------- Hình nền các phần ---------- */
  const head = (title, sub, close) => h('header.vh', h('div', h('h2', { tabindex: -1 }, title), sub && h('p', sub)), close !== false && h('button.ic.close', { 'aria-label': 'Đóng, về ngôi nhà', onclick: () => leave() }, icon('close')));

  /* Tháng này */
  function vHome() {
    if (!res() || !res().rows.length) return vBuild();
    const ups = [], root = h('div.v.v-home', head('Việc của tháng ' + +cur.slice(5), null, false)), notes = h('div.notes'), st1 = h('section.job'), st3 = h('section.job'); root.append(notes);
    ups.push(() => {
      const r = res(), out = [], prev = R[C.shift(cur, -1)], miss = prev ? prev.rows.filter((x) => !x.vacant && !x.ready) : [];
      const note = (t, b, go, cls) => out.push(h('div.note' + (cls || ''), icon('warn'), h('p', t), b && h('button.link', { onclick: go }, b)));
      if (miss.length) note(`Tháng ${C.monthLabel(prev.ym)} còn ${miss.length} phòng chưa có phiếu (${miss.slice(0, 4).map((x) => x.name).join(', ')}${miss.length > 4 ? '...' : ''}). Tiền phòng tháng đó chưa được tính.`, 'Xem tháng đó', () => goMonth(prev.ym));
      if (!state.bank.bin || !state.bank.account) note('Chưa có tài khoản nhận tiền nên phiếu chưa có mã QR.', 'Thêm tài khoản', () => show('setup', 'bank'));
      if ((mon().water.mode === 'm3' && !mon().water.price) || (mon().water.mode === 'person' && !mon().water.perPerson)) note('Chưa có giá nước nên tiền nước đang là 0 đ.', 'Nhập giá nước', () => show('setup', 'water'));
      if (mon().elec.mode === 'price' && !mon().elec.price) note('Chưa có giá điện nên tiền điện đang là 0 đ.', 'Nhập giá điện', () => show('setup', 'elec'));
      if (!storageOk) note('Trình duyệt không cho lưu. Dữ liệu sẽ mất khi đóng trang, hãy sao lưu ra file.', 'Sao lưu ngay', doBackup); notes.replaceChildren(...out);
      const un = r.rows.filter((x) => x.status === 'unread'), first = un[0]; fill(st1, h('div.job-h', h('h3', 'Ghi số điện nước'), h('p.figure', `${r.live - un.length}/${r.live} phòng`)), h('div.bar', { 'aria-hidden': 'true' }, h('i', { style: `width:${r.live ? ((r.live - un.length) / r.live) * 100 : 0}%` })), un.length ? h('p', 'Chưa ghi: ' + un.slice(0, 8).map((x) => x.name).join(', ') + (un.length > 8 ? ` và ${un.length - 8} phòng nữa.` : '.')) : h('p', 'Đã ghi đủ mọi phòng.'), first ? btn('primary', `Ghi số ${first.name}`, () => show('read', first.id), 'meter') : btn('', 'Xem lại số đã ghi', () => show('read', r.rows.find((x) => !x.vacant).id), 'meter'));
      const owe = r.owing, ready = owe.filter((x) => x.left > 0), list = h('ul.owe', owe.map((x) => h('li', h('button.who', { onclick: () => show('room', x.id, { from: bays.get(x.id).el }), 'aria-label': `Mở ${C.roomTitle(x.name)}` }, h('b', x.name), h('span', x.tenant || (x.vacant ? 'đã trống' : ''), x.debt ? [x.tenant ? ', ' : '', h('em', x.paid ? 'trả một phần' : 'có nợ cũ')] : null)), h('span.amt', money(x.left)), h('button.switch', { 'aria-label': `Đã nhận đủ ${money(x.left)} của ${x.name}`, title: 'Đã nhận đủ', onclick: () => pay(x.id, x.left) }, h('span', { 'aria-hidden': 'true' }), 'Đã nhận'))));
      fill(st3, h('div.job-h', h('h3', 'Gửi phiếu và thu tiền'), h('p.figure', `${r.paidRooms}/${r.live} phòng đã trả`)), ready.length ? [list, h('div.acts', canShare() && btn('primary', `Chia sẻ ${ready.length} ảnh phiếu`, (e) => shareAll(ready, e.currentTarget), 'share'), btn(canShare() ? '' : 'primary', `Tải ${ready.length} ảnh phiếu (.zip)`, (e) => zipAll(ready, e.currentTarget), 'down'))] : r.allPaid ? [h('p.good', icon('bulb'), `Cả ${r.live} phòng đã trả đủ ${money(r.paid)}.`), isLast() && btn('primary', 'Mở tháng ' + C.monthLabel(C.shift(cur, 1)), nextMonth, 'plus')] : h('p', un.length ? 'Ghi số xong phòng nào, phiếu của phòng đó hiện ở đây.' : r.waiting ? 'Nhập hóa đơn ở trên để tính tiền cho các phòng đã ghi số.' : 'Chưa có gì cần thu.'));
    });
    root.append(st1, invoiceBox('elec', ups)); if (mon().water.mode === 'invoice') root.append(invoiceBox('water', ups)); root.append(st3); return { el: root, ups };
  }
  function invoiceBox(part, ups) {
    const elec = part === 'elec', c = mon()[part], unit = elec ? 'kWh' : 'm³', price = c.mode === 'price', say = h('div.say', { 'aria-live': 'polite' }), bar = h('div.split', { 'aria-hidden': 'true' }, h('i.a'), h('i.b')), byP = !elec && c.by === 'people';
    const fT = field('Tổng tiền hóa đơn', { type: 'money', value: c.total, unit: 'đ', placeholder: elec ? 'ví dụ 2.079.663' : 'ví dụ 640.000', oninput: (v) => { mon()[part].total = v; mon()[part].est = false; commit(); } }), fU = !byP && field(`Số ${unit} hóa đơn`, { type: 'int', value: c.used, unit, lo: 0, hi: 9999999, oninput: (v) => { mon()[part].used = v; commit(); } });
    ups.push(() => {
      const r = res()[elec ? 'elec' : 'water'], m = mon()[part], out = [], miss = res().rows.filter((x) => !x.vacant && !x[elec ? 'e' : 'w'].valid).length; let show2 = false;
      if (price) { if (!r.given) out.push(h('p', `Đang tính ${money(m.price)} mỗi kWh do bạn đặt. Nhập hóa đơn để biết có thu vượt hay không.`)); else if (r.over > 0) out.push(h('div.alert', { role: 'alert' }, icon('warn'), h('div', h('p', h('b', `Đang thu vượt hóa đơn ${money(r.over)}.`), ` Các phòng trả ${money(r.sum)}, hóa đơn chỉ ${money(r.total)}. Tiền điện thu của khách trọ không nên vượt số trên hóa đơn.`), btn('', 'Chuyển sang chia đúng hóa đơn', () => act('Đã chuyển sang chia đúng hóa đơn điện.', () => C.patchSet(state, 'elec', { mode: 'invoice' }))))));
        else out.push(h('p', `Các phòng trả ${money(r.sum)}, thấp hơn hóa đơn ${money(r.total - r.sum)}.`)); }
      else if (!r.given) out.push(h('p', `Nhập hóa đơn để chia tiền ${elec ? 'điện' : 'nước'} cho từng phòng. Tổng thu của các phòng không bao giờ vượt số này.`));
      else if (r.sum || r.all) { show2 = true; const shared = r.shared || 0;
        out.push(h('p', h('b', money(r.sum)), miss ? ` chia cho ${res().live - miss} phòng đã ghi số. Còn ${miss} phòng.` : ` các phòng trả. Chủ nhà trả ${money(r.owner == null ? r.total - r.sum : r.owner)}${shared && m.common === 'landlord' ? `, gồm ${num(shared)} ${unit} dùng chung` : ''}.`));
        if (!byP && r.denom) out.push(h('p.dimmed', `Mỗi ${unit} trên hóa đơn: ${money(Math.round(r.total / r.denom))}.`));
        if (r.overRead) out.push(h('div.alert', icon('warn'), h('p', `Cộng số các phòng ra ${num(r.roomsUsed + r.other)} ${unit}, nhiều hơn ${num(r.used)} trên hóa đơn. Tiền vẫn được chia trong mức hóa đơn, nhưng bạn nên xem lại số đã ghi.`))); }
      else out.push(h('p', m.used ? `Cần ghi đủ số mọi phòng để chia phần dùng chung. Còn ${miss} phòng.` : `Nhập thêm số ${unit}, hoặc ghi đủ mọi phòng rồi công cụ chia hết hóa đơn theo số các phòng. Còn ${miss} phòng.`));
      if (m.est) out.push(h('p.warnline', icon('warn', 18), 'Số tiền này là ước tính theo bảng bậc. Hãy thay bằng số thật khi có hóa đơn.')); say.replaceChildren(...out);
      bar.hidden = !show2; if (show2) { bar.firstChild.style.width = Math.min(100, (r.sum / Math.max(1, r.total)) * 100) + '%'; } if (document.activeElement !== fT.input && fT.read().v !== m.total) fT.set(m.total);
    });
    const guess = () => { const m = mon().elec, r = res().elec, k = m.used || r.roomsUsed; if (!k) return fU.say('Nhập số kWh trước, rồi bấm ước tính.'); m.used = m.used || k; m.total = C.estimateInvoice(k, state.set.tiers, state.set.homes, state.set.vat).total; m.est = true; fT.set(m.total); fU.set(m.used); commit(); };
    return h('section.job', h('div.job-h', h('h3', elec ? 'Hóa đơn điện của cả nhà' : 'Hóa đơn nước của cả nhà')), h('div.row2', fT, fU), bar, say, h('div.links', elec && h('button.link', { onclick: guess }, 'Chưa có hóa đơn, ước tính theo bậc giá'), h('button.link', { onclick: () => show('setup', part) }, 'Đổi cách chia')));
  }
  function vBuild() {
    let floors = 3, per = 3, rent = 0, name = ''; const say = h('p.big-say'), say2 = () => { const n = Math.min(C.MAX_ROOMS, floors * per); say.textContent = floors * per > C.MAX_ROOMS ? `Tối đa ${C.MAX_ROOMS} phòng.` : `${floors} tầng, mỗi tầng ${per} phòng: P101 đến P${floors}${String(per).padStart(2, '0')}.`; go.querySelector('span:last-child').textContent = `Dựng nhà ${n} phòng`; };
    const step = (label, get, set, lo, hi) => { const v = h('output', String(get())), ch = (d) => { set(Math.min(hi, Math.max(lo, get() + d))); v.textContent = get(); say2(); }; return h('div.stepper', { role: 'group', 'aria-label': label }, h('span', label), h('button.ic', { 'aria-label': 'Bớt ' + label.toLowerCase(), onclick: () => ch(-1) }, '−'), v, h('button.ic', { 'aria-label': 'Thêm ' + label.toLowerCase(), onclick: () => ch(1) }, icon('plus'))); };
    const fN = field('Tên nhà trọ', { value: '', placeholder: 'ví dụ Nhà trọ số 12', oninput: (v) => { name = v; } }), fR = field('Tiền phòng mỗi tháng', { type: 'money', unit: 'đ', placeholder: '2.500.000 hoặc 2tr5', oninput: (v) => { rent = v || 0; }, hint: 'Phòng nào khác giá thì sửa riêng sau.' });
    const go = btn('primary', '', () => { const bad = fR.read().bad; if (bad) { fR.say(bad); return focusOn(fR.input); } act('Đã dựng nhà.', () => { state.sample = false; state.house = name; state.rooms = C.buildRooms(floors, per, { rent, fees: [{ name: 'Wifi', amount: 0, qty: 1 }, { name: 'Rác', amount: 0, qty: 1 }, { name: 'Gửi xe', amount: 0, qty: 1 }] }); cur = C.monthOf(new Date()); C.openMonth(state, cur); }, { rise: true }); rise(); if (!wide()) window.scrollTo({ top: 0 }); }, 'house'); say2();
    return { ups: [], el: h('div.v.v-build', head('Dựng nhà của bạn', 'Vài con số là xong. Tên khách và giá từng phòng sửa sau cũng được.', false), h('section.job', fN, h('div.steppers', step('Số tầng', () => floors, (v) => { floors = v; }, 1, 12), step('Phòng mỗi tầng', () => per, (v) => { per = v; }, 1, 10)), say, fR, go), h('section.job.alt', h('p', 'Đã có bản sao lưu từ máy khác?'), restoreButton(), h('button.link', { onclick: () => act('Đã mở lại dữ liệu mẫu.', () => { state = C.sampleState(C.monthOf(new Date())); cur = C.lastMonth(state); }) }, 'Xem lại dữ liệu mẫu'))) };
  }

  /* Ghi số lần lượt */
  function vRead() {
    const list = res().rows.filter((r) => !r.vacant); if (!list.length) return { ups: [], el: h('div.v', head('Ghi số'), h('p.empty', 'Chưa có phòng nào đang có khách.')) };
    if (arg === 'done' || !list.some((r) => r.id === arg)) arg = arg === 'done' ? 'done' : (list.find((r) => r.status === 'unread') || list[0]).id; if (arg === 'done') return vReadDone(list);
    const i = list.findIndex((r) => r.id === arg), r = list[i], ups = [], next = () => { const rest = [...list.slice(i + 1), ...list.slice(0, i)].map((x) => rowOf(x.id)); return rest.find((x) => x.status === 'unread'); };
    const go = () => { const bad = [mE, mW].find((m) => m && m.stuck()); if (bad) { bad.settle(); const f = bad.querySelector('.meter-old input, .ask button, .ask input') || bad.input; return focusOn(f); } const n = next(); show('read', n ? n.id : list[i + 1] && !rowOf(list[i].id).read ? list[i + 1].id : res().unread ? list[(i + 1) % list.length].id : 'done', { slide: 1 }); };
    const mW = usesWaterMeter() ? meter(r.id, 'w', () => go()) : null, mE = meter(r.id, 'e', () => (mW && !rowOf(r.id).w.valid ? focusOn(mW.input) : go())), nb = btn('primary', '', go, 'right'); nb.classList.add('go');
    const chips = h('div.strip', { role: 'group', 'aria-label': 'Chọn phòng' }, list.map((x) => h('button', { 'data-id': x.id, 'aria-current': x.id === r.id ? 'true' : null, onclick: () => show('read', x.id, { slide: list.indexOf(x) > i ? 1 : -1 }) })));
    ups.push(mE.update); if (mW) ups.push(mW.update); ups.push(() => { const n = next(); nb.querySelector('span:last-child').textContent = n ? `Lưu, sang ${n.name}` : rowOf(r.id).read ? 'Xong, xem kết quả' : 'Để sau, sang phòng khác'; [...chips.children].forEach((c) => { const x = rowOf(c.dataset.id); c.toggleAttribute('data-ok', x.read); c.replaceChildren(x.read ? icon('check', 14) : '', x.name); c.setAttribute('aria-label', `${x.name}, ${x.read ? 'đã ghi' : 'chưa ghi'}`); }); });
    setTimeout(() => { const c = chips.querySelector('[aria-current]'); if (c) chips.scrollLeft = c.offsetLeft - chips.clientWidth / 2 + c.offsetWidth / 2; }, 0);
    return { ups, focus: mE.input, el: h('div.v.v-read', head('Ghi số ' + r.name, r.tenant || null), chips, h('div.meters', mE, mW), h('div.acts', nb)) };
  }
  function vReadDone(list) {
    const r = res(), need = r.waiting > 0; return { ups: [], el: h('div.v.v-read', head('Đã ghi đủ ' + list.length + ' phòng'), h('p.lead', `Tháng ${+cur.slice(5)} cả nhà dùng ${num(r.elec.roomsUsed)} kWh${r.waterMeter ? ` và ${num(r.water.roomsUsed)} m³ nước` : ''}.`), h('p', need ? 'Còn thiếu hóa đơn điện hoặc nước. Nhập xong là có phiếu của từng phòng.' : 'Phiếu của các phòng đã sẵn sàng để gửi.'), h('div.acts', btn('primary', need ? 'Nhập hóa đơn' : 'Xem phiếu các phòng', () => { leave(); if (need) focusOn(panel.querySelector('.job input')); }, need ? 'note' : 'share'), btn('', 'Xem lại từ đầu', () => show('read', list[0].id, { slide: -1 }), 'meter'))) };
  }

  /* Một phòng */
  function vRoom() {
    let r = rowOf(arg); if (!r) { view = 'home'; return vHome(); }
    const rows = res().rows, i = rows.indexOf(r), en = mon().rooms[arg], id = arg, ups = [], mUps = [], move = (k) => rows[i + k] && show('room', rows[i + k].id, { slide: k });
    const mini = h('div.mini', { 'aria-hidden': 'true' }), who = h('div'), slot = h('div.slot', { 'aria-live': 'polite' }); let key = '';
    const root = h('div.v.v-room', h('header.vh.rh', mini, who, h('div.rnav', h('button.ic', { 'aria-label': 'Phòng trước', disabled: !rows[i - 1], onclick: () => move(-1) }, icon('left')), h('button.ic', { 'aria-label': 'Phòng sau', disabled: !rows[i + 1], onclick: () => move(1) }, icon('right')), h('button.ic.close', { 'aria-label': 'Đóng, về ngôi nhà', onclick: () => leave() }, icon('close')))), slot);
    const refill = () => {
      r = rowOf(id); const k = JSON.stringify([r.items, r.due, r.paid, r.status, r.carry, state.bank, res().unread]); if (k === key) return; key = k; const bill = C.billOf(state, res(), id), eNeed = !res().elec.given && mon().elec.mode === 'invoice', wNeed = !res().water.given && mon().water.mode === 'invoice';
      mini.innerHTML = A.bay(seedOf(id), bayState(r), r.debt && r.status !== 'paid'); fill(who, h('h2', { tabindex: -1 }, r.name), h('p', [r.tenant || (r.vacant ? 'Chưa có khách' : ''), !r.vacant && `${r.people} người`].filter(Boolean).join(', ')), chip(r));
      if (r.ready || (r.vacant && r.left)) fill(slot, paper(bill, r), collect(bill, r));
      else if (r.vacant) fill(slot, h('p.empty', 'Phòng đang trống nên không tính tiền tháng này.'), h('div.acts', btn('primary', 'Có khách mới vào', () => act(`${r.name} đã có khách.`, () => C.patchRoom(state, id, { vacant: false, people: Math.max(1, r.people) })), 'key')));
      else fill(slot, h('p.lead', !r.read ? 'Ghi số điện nước để có phiếu tiền phòng.' : eNeed ? 'Đã ghi số. Còn thiếu hóa đơn điện của cả nhà để tính tiền.' : wNeed ? 'Đã ghi số. Còn thiếu hóa đơn nước của cả nhà.' : 'Đã ghi số. Cần ghi đủ các phòng khác để chia phần dùng chung.'), h('div.acts', !r.read ? btn('primary', 'Ghi số ' + r.name, () => show('read', id), 'meter') : eNeed || wNeed ? btn('primary', 'Nhập hóa đơn', () => { leave(); focusOn(panel.querySelector('.job input')); }, 'note') : btn('primary', 'Ghi các phòng còn lại', () => show('read'), 'meter')), r.carry > 0 ? h('p.warnline', icon('warn', 18), `Còn nợ ${money(r.carry)} từ tháng trước, sẽ cộng vào phiếu tháng này.`) : '');
    };
    refill(); ups.push(refill, () => mUps.forEach((f) => f()));
    root.append(...[more('Số điện nước tháng này', () => { const e = meter(id, 'e'), w = usesWaterMeter() ? meter(id, 'w') : null; mUps.push(e.update); if (w) mUps.push(w.update); return h('div.meters', e, w); }), !r.vacant && more('Vào hoặc ra giữa tháng', () => stay(id, r)), !r.vacant && more('Khoản thêm hoặc giảm tháng này', () => extras(id), en.extras.length ? String(en.extras.length) : ''), history(id), h('div.links', h('button.link', { onclick: () => show('setup', id) }, 'Sửa tên, giá phòng, phí cố định'))].filter(Boolean));
    return { el: root, ups, mini };
    function more(title, make, badge) { const box = h('div.more-b'), d = h('details.more', h('summary', title, badge && h('span.badge', badge)), box); d.addEventListener('toggle', () => { if (d.open && !box.firstChild) box.append(make()); }); if (openMore.has(title)) { d.open = true; setTimeout(() => { if (!box.firstChild) box.append(make()); }); } d.addEventListener('toggle', () => (d.open ? openMore.add(title) : openMore.delete(title))); return d; }
  }
  const openMore = new Set();
  function paper(b, r) {
    const qr = b.qr && h('div.qr', { svg: VietQR.svg(b.qr, { title: `Mã chuyển ${money(b.left)}, nội dung ${b.memo}` }) }, b.sample && h('span.stamp', 'MẪU'));
    return h('article.paper', { 'aria-label': 'Phiếu tiền phòng' }, h('div.paper-h', h('p', b.house || 'Phiếu tiền phòng'), h('h3', 'Tháng ' + b.month)), h('dl', b.items.map((it) => h('div', { 'data-key': it.key }, h('dt', it.label, it.note && h('small', it.note)), h('dd', money(it.amount))))),
      h('div.total', h('span', 'Tổng cộng'), h('b', money(b.due))), b.paid ? h('div.sub', h('span', 'Đã trả'), h('span', money(b.paid))) : null, b.paid ? h('div.total.left' + (b.left > 0 ? '.owe' : ''), h('span', b.left > 0 ? 'Còn phải trả' : b.left < 0 ? 'Dư, trừ tháng sau' : 'Còn lại'), h('b', money(Math.abs(b.left)))) : null, b.note && h('p.dimmed', b.note), b.est && h('p.warnline', icon('warn', 18), 'Tiền điện đang là ước tính.'),
      qr ? h('div.payto', qr, h('dl', h('div', h('dt', b.bank), h('dd', b.account)), b.owner && h('div', h('dt', 'Chủ tài khoản'), h('dd', b.owner)), h('div', h('dt', 'Nội dung'), h('dd', b.memo)))) : r.left > 0 ? h('p.warnline', 'Thêm tài khoản ngân hàng để phiếu có mã QR. ', h('button.link', { onclick: () => show('setup', 'bank') }, 'Thêm tài khoản')) : h('p.good', icon('check'), 'Đã trả đủ.'));
  }
  function collect(b, r) {
    const id = r.id, box = h('section.collect'), part = h('div.part', { hidden: true }), fP = field('Số tiền khách đưa', { type: 'money', unit: 'đ', placeholder: 'ví dụ 2.000.000' }), copyBox = h('div');
    if (r.left > 0) { part.append(fP, btn('', 'Ghi đã nhận số này', () => { const v = fP.read(); if (v.bad || !v.v) { fP.say(v.bad || 'Nhập số tiền khách vừa đưa.'); return focusOn(fP.input); } pay(id, v.v); }, 'check')); box.append(btn('lamp', `Đã nhận đủ ${money(r.left)}`, () => pay(id, r.left), 'bulb'), btn('', 'Khách trả một phần', () => { part.hidden = !part.hidden; if (!part.hidden) focusOn(fP.input); }, 'pen'), part); }
    const pays = mon().rooms[id].pays; if (pays.length) box.append(h('ul.pays', pays.map((p, k) => h('li', h('span', `Nhận ${money(p.amount)}${p.at ? ' ngày ' + p.at.split('-').reverse().join('/') : ''}`), h('button.link', { onclick: () => act('Đã bỏ khoản nhận này.', () => mon().rooms[id].pays.splice(k, 1)) }, 'Bỏ')))));
    box.append(h('div.acts.send', canShare() && btn('primary', 'Chia sẻ phiếu', (e) => shareAll([r], e.currentTarget), 'share'), btn(canShare() || r.left > 0 ? '' : '', 'Tải ảnh phiếu', () => saveOne(r), 'down'), btn('', 'Chép tin nhắn Zalo', () => copy(C.messageOf(b), copyBox), 'copy')), copyBox); return box;
  }
  function stay(id, r) {
    const en = () => mon().rooms[id], out = h('p.hint'), say = () => { const x = rowOf(id); out.textContent = x.days >= x.dim ? 'Ở đủ tháng, tính trọn tiền phòng.' : `Ở ${x.days}/${x.dim} ngày. Tiền phòng tính ${x.days}/${x.dim}${en().proFees ? ', phí cố định cũng vậy' : ', phí cố định tính đủ'}. Điện nước theo số đồng hồ.`; };
    const upd = () => { commit(); say(); clearTimeout(upd.t); }, a = field('Ở từ ngày', { type: 'int', value: r.entry.from, lo: 1, hi: r.dim, oninput: (v) => { if (v == null) return; if (v > en().to) return a.say('Ngày vào phải trước ngày ra.'); en().from = v; upd(); } }), z = field('Đến ngày', { type: 'int', value: r.entry.to, lo: 1, hi: r.dim, oninput: (v) => { if (v == null) return; if (v < en().from) return z.say('Ngày ra phải sau ngày vào.'); en().to = v; upd(); } }); say();
    return h('div', h('div.row2', a, z), h('label.check', h('input', { type: 'checkbox', checked: r.entry.proFees, onchange: (e) => { en().proFees = e.target.checked; upd(); } }), 'Phí cố định cũng tính theo ngày'), out, h('div.acts', btn('', 'Khách đã trả phòng, để trống từ tháng sau', () => act(`${r.name} sẽ trống từ tháng sau.`, () => { const x = state.rooms.find((q) => q.id === id); if (x) Object.assign(x, { vacant: true, tenant: '' }); }), 'key')));
  }
  function extras(id) {
    const fN = field('Nội dung', { placeholder: 'ví dụ Sửa vòi nước' }), fA = field('Số tiền, thêm dấu trừ nếu giảm', { type: 'money', neg: true, unit: 'đ', placeholder: '150.000 hoặc -150.000' });
    return h('div', h('ul.pays', mon().rooms[id].extras.map((x, k) => h('li', h('span', `${x.name || 'Khoản khác'}: ${money(x.amount)}`), h('button.link', { onclick: () => act('Đã bỏ khoản này.', () => mon().rooms[id].extras.splice(k, 1)) }, 'Bỏ')))), h('div.row2', fN, fA), btn('', 'Thêm vào phiếu', () => { const a = fA.read(); if (a.bad || !a.v) { fA.say(a.bad || 'Nhập số tiền.'); return focusOn(fA.input); } act('Đã thêm vào phiếu.', () => mon().rooms[id].extras.push({ name: fN.read().v, amount: a.v })); }, 'plus'));
  }
  function history(id) {
    const all = C.historyOf(R, id).filter((r) => r.ym <= cur).slice(-12), max = Math.max(1, ...all.map((r) => r.e.used || 0)); if (all.length < 2) return null;
    return h('section.hist', h('h3', 'Điện các tháng qua'), h('ol.cols', { style: `--n:${all.length}` }, all.map((r) => h('li', { title: `Tháng ${C.monthLabel(r.ym)}: ${r.e.used == null ? 'chưa ghi' : num(r.e.used) + ' kWh'}` }, h('b', r.e.used == null ? '' : num(r.e.used)), h('i', { style: `height:${r.e.used == null ? 0 : Math.max(2, (r.e.used / max) * 72)}px`, 'data-now': r.ym === cur ? '1' : null }), h('span', 'T' + +r.ym.slice(5))))), h('table', h('caption.sr', 'Các tháng trước của phòng này'), h('thead', h('tr', ['Tháng', 'kWh', 'm³', 'Phải thu', 'Còn lại'].map((t) => h('th', { scope: 'col' }, t)))), h('tbody', all.slice().reverse().map((r) => h('tr', h('th', { scope: 'row' }, C.monthLabel(r.ym)), h('td', r.e.used == null ? '' : num(r.e.used)), h('td', r.w.used == null ? '' : num(r.w.used)), h('td', num(r.due)), h('td', num(r.left)))))));
  }

  /* Sổ thu */
  function vBook() {
    const r = res(); if (!r) return { ups: [], el: h('div.v', head('Sổ thu'), h('p.empty', 'Chưa có phòng nào. Hãy dựng nhà trước.')) };
    const ms = C.months(state).slice(-6), max = Math.max(1, ...ms.map((m) => Math.max(R[m].charge, R[m].paid))), name = () => `so-thu-T${+cur.slice(5)}-${cur.slice(0, 4)}`;
    return { ups: [], el: h('div.v.v-book', head('Sổ thu tháng ' + C.monthLabel(cur)),
      h('dl.sums', h('div', h('dt', 'Tiền tháng này'), h('dd', money(r.charge))), h('div', h('dt', 'Nợ tháng trước'), h('dd', money(r.carry))), h('div', h('dt', 'Đã thu'), h('dd', money(r.paid))), h('div.hot', h('dt', 'Còn phải thu'), h('dd', money(Math.max(0, r.left))))),
      h('div.table', { role: 'region', 'aria-label': 'Bảng thu từng phòng', tabindex: 0 }, h('table', h('thead', h('tr', h('th', { scope: 'col' }, 'Phòng'), h('th', { scope: 'col' }, 'Phải thu'), h('th', { scope: 'col' }, 'Đã thu'), h('th', { scope: 'col' }, 'Còn lại'), h('th', { scope: 'col' }, 'Tình trạng'))), h('tbody', r.rows.map((x) => h('tr', h('th', { scope: 'row' }, h('button.link', { onclick: () => show('room', x.id) }, x.name), x.tenant && h('small', x.tenant)), h('td', x.ready || x.carry ? num(x.due) : ''), h('td', x.paid ? num(x.paid) : ''), h('td', x.left ? num(x.left) : ''), h('td', chip(x))))))),
      h('div.acts', btn('', 'Tải sổ Excel (.xlsx)', () => download(X.writeXlsx(C.monthTable(r), 'Thang ' + cur.slice(5) + '-' + cur.slice(0, 4)), name() + '.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'), 'down'), btn('', 'Tải sổ CSV', () => download(X.toCsv(C.monthTable(r)), name() + '.csv', 'text/csv;charset=utf-8'), 'down')),
      h('section.months', h('h3', 'Đã thu qua các tháng'), h('ul', ms.map((m) => h('li', h('button', { onclick: () => goMonth(m), 'aria-current': m === cur ? 'true' : null }, h('span', 'T' + C.monthLabel(m)), h('i', h('u', { style: `width:${(R[m].paid / max) * 100}%` })), h('b', num(R[m].paid))))))), h('p.dimmed', 'Tổng tiền khách đã trả, ghi theo tháng của phiếu.')) };
  }

  /* Cài đặt */
  function vSetup() {
    const s = state.set, ups = [], last = C.lastMonth(state), root = h('div.v.v-setup', head('Cài đặt', last ? `Thay đổi áp dụng cho tháng ${C.monthLabel(last)} và các tháng sau. Tháng cũ giữ nguyên.` : null)), sec = (id, title, ...kids) => { const el = h('section.job', { id: 'set-' + id }, h('h3', { tabindex: -1 }, title), kids); root.append(el); return el; };
    const set = (part, patch) => { C.patchSet(state, part, patch); commit(); }, redo = (id) => show('setup', id, { still: true });
    sec('house', 'Nhà và phòng', field('Tên nhà trọ', { value: state.house, oninput: (v) => { state.house = v; commit(); } }), h('div.rooms', state.rooms.map((r) => roomEdit(r))), h('div.acts', btn('', 'Thêm một phòng', () => { const f = state.rooms[state.rooms.length - 1], m = f && /^(.*?)(\d+)$/.exec(f.name), names = new Set(state.rooms.map((r) => r.name)); let n = m ? +m[2] + 1 : state.rooms.length + 1; while (names.has((m ? m[1] : 'P') + n)) n++; if (state.rooms.length >= C.MAX_ROOMS) return toast(`Tối đa ${C.MAX_ROOMS} phòng.`); let id; act('Đã thêm phòng.', () => { if (!C.lastMonth(state)) { cur = C.monthOf(new Date()); C.openMonth(state, cur); } id = C.addRoom(state, { name: (m ? m[1] : 'P') + n, rent: f ? f.rent : 0, fees: f ? f.fees.map((x) => Object.assign({}, x)) : [] }).id; arg = id; }); }, 'plus')));
    const b = state.bank, q = h('p.hint'), chk = () => { try { if (!b.bin && !b.account) return void (q.textContent = 'Chỉ dùng để tạo mã QR ngay trên máy này.'); VietQR.payload({ bin: b.bin, account: b.account, amount: 1000, memo: '' }); q.textContent = 'Đủ thông tin tạo mã QR. Hãy tự quét thử một lần để chắc đúng tài khoản của bạn.'; } catch (e) { q.textContent = e.message + '.'; } }, sid = 'b' + ++uid; ups.push(chk);
    sec('bank', 'Tài khoản nhận tiền', h('div.field', h('label', { for: sid }, 'Ngân hàng'), h('div.inp', h('select', { id: sid, onchange: (e) => { b.bin = e.target.value; commit(); } }, h('option', { value: '' }, 'Chọn ngân hàng'), VietQR.BANKS.map(([v, n]) => h('option', { value: v, selected: v === b.bin }, n))))), h('div.row2', field('Số tài khoản', { value: b.account, max: 24, oninput: (v) => { b.account = v.replace(/\s/g, ''); commit(); } }), field('Tên chủ tài khoản', { value: b.owner, oninput: (v) => { b.owner = v; commit(); } })), q);
    const commons = [['landlord', 'Chủ nhà trả', 'Khách chỉ trả phần trên đồng hồ phòng mình'], ['use', 'Chia theo số đã dùng', 'Phòng dùng nhiều gánh nhiều hơn'], ['room', 'Chia đều các phòng'], ['people', 'Chia theo số người']];
    sec('elec', 'Tính tiền điện', choice('Cách tính', s.elec.mode, [['invoice', 'Chia đúng hóa đơn điện', 'Nhập hóa đơn cả nhà, chia theo số từng phòng. Tổng thu không vượt hóa đơn.'], ['price', 'Giá mỗi kWh do bạn nhập', 'Công cụ sẽ cảnh báo nếu tổng thu vượt hóa đơn.']], (v) => { set('elec', { mode: v }); redo('elec'); }), s.elec.mode === 'invoice' ? choice('Điện dùng chung (hành lang, bơm nước)', s.elec.common, commons, (v) => set('elec', { common: v })) : field('Giá mỗi kWh', { type: 'money', value: s.elec.price, unit: 'đ', oninput: (v) => set('elec', { price: v || 0 }) }), choice('Làm tròn tiền chia', String(s.unit), [['1', 'Tới từng đồng'], ['100', 'Xuống 100 đ'], ['1000', 'Xuống 1.000 đ']], (v) => set(null, { unit: +v })), h('p.hint', 'Đây là công cụ tính, không phải tư vấn pháp lý. Quy định về giá điện cho người thuê nhà có thể thay đổi, hãy hỏi đơn vị bán điện nơi bạn ở.'));
    const w = s.water; sec('water', 'Tính tiền nước', choice('Cách tính', w.mode, [['m3', 'Theo m³ trên đồng hồ phòng'], ['person', 'Theo đầu người'], ['invoice', 'Chia đúng hóa đơn nước']], (v) => { set('water', { mode: v }); redo('water'); }), w.mode === 'm3' ? field('Giá mỗi m³', { type: 'money', value: w.price, unit: 'đ', oninput: (v) => set('water', { price: v || 0 }) }) : w.mode === 'person' ? field('Giá mỗi người mỗi tháng', { type: 'money', value: w.perPerson, unit: 'đ', oninput: (v) => set('water', { perPerson: v || 0 }) }) : [choice('Chia theo', w.by, [['use', 'Số m³ từng phòng'], ['people', 'Số người và số ngày ở']], (v) => { set('water', { by: v }); redo('water'); }), w.by === 'use' && choice('Nước dùng chung', w.common, commons, (v) => set('water', { common: v }))]);
    sec('tiers', 'Bảng giá điện để ước tính', h('p.hint', 'Chỉ dùng khi chưa có hóa đơn. Giá chưa VAT, theo báo, áp dụng từ 11/2026. Kiểm tra lại với hóa đơn của bạn.'), h('div.tiers', s.tiers.map((t, k) => field(t.to == null ? `Từ kWh ${s.tiers[k - 1] ? s.tiers[k - 1].to + 1 : 0} trở lên` : `Kwh ${k ? s.tiers[k - 1].to + 1 : 0} đến ${t.to}`.replace('Kwh', 'kWh'), { type: 'money', value: t.price, unit: 'đ', oninput: (v) => { t.price = v || 0; commit(); } }))), h('div.row2', field('Số hộ được tính định mức', { type: 'int', value: s.homes, lo: 1, hi: 200, oninput: (v) => { s.homes = v || 1; commit(); }, hint: 'Mỗi bậc nhân với số hộ này.' }), field('VAT', { type: 'int', value: s.vat, unit: '%', lo: 0, hi: 50, oninput: (v) => { s.vat = v || 0; commit(); } })));
    sec('data', 'Dữ liệu', h('p', storageOk ? 'Mọi thứ nằm trong trình duyệt này. Xóa dữ liệu trình duyệt hoặc đổi máy là mất, nên hãy sao lưu sau mỗi kỳ thu tiền.' : 'Trình duyệt này không cho lưu. Hãy sao lưu ra file trước khi đóng trang.'), h('div.acts', btn('primary', 'Sao lưu ra file', doBackup, 'down'), restoreButton()), h('button.link.danger', { onclick: startOwnAll }, 'Xóa toàn bộ dữ liệu')); return { el: root, ups };
  }
  const startOwnAll = () => act('Đã xóa toàn bộ dữ liệu.', () => { state = C.emptyState(); cur = null; view = 'home'; arg = null; });
  function roomEdit(r) {
    const patch = (p) => { C.patchRoom(state, r.id, p); commit(); label(); }, name = h('b'), sub = h('span'), body = h('div.more-b'), d = h('details.more', { open: arg === r.id, id: 'set-' + r.id }, h('summary', name, sub), body), label = () => { name.textContent = r.name; sub.textContent = r.vacant ? 'Trống' : [r.tenant, money(r.rent)].filter(Boolean).join(', '); }, redo = () => { body.replaceChildren(...make()); };
    const make = () => [h('div.row2', field('Tên phòng', { value: r.name, max: 40, oninput: (v) => v && patch({ name: v }) }), field('Tên khách', { value: r.tenant, placeholder: 'không bắt buộc', oninput: (v) => patch({ tenant: v }) })), h('div.row2', field('Tiền phòng', { type: 'money', value: r.rent, unit: 'đ', oninput: (v) => patch({ rent: v || 0 }) }), field('Số người', { type: 'int', value: r.people, lo: 0, hi: 50, oninput: (v) => patch({ people: v || 0 }) })), h('label.check', h('input', { type: 'checkbox', checked: r.vacant, onchange: (e) => patch({ vacant: e.target.checked }) }), 'Phòng đang trống'), h('p.fl', 'Phí cố định mỗi tháng'),
      h('div.fees', r.fees.map((f, k) => h('div.fee', field('Tên phí', { value: f.name, max: 40, oninput: (v) => { f.name = v; patch({ fees: r.fees }); } }), field('Tiền', { type: 'money', value: f.amount, unit: 'đ', oninput: (v) => { f.amount = v || 0; patch({ fees: r.fees }); } }), field('Số lượng', { type: 'int', value: f.qty, lo: 0, hi: 99, oninput: (v) => { f.qty = v || 0; patch({ fees: r.fees }); } }), h('button.ic', { 'aria-label': 'Bỏ phí ' + f.name, onclick: () => { patch({ fees: r.fees.filter((x, j) => j !== k) }); redo(); } }, icon('trash'))))),
      h('div.links', h('button.link', { onclick: () => { patch({ fees: r.fees.concat({ name: '', amount: 0, qty: 1 }) }); redo(); } }, 'Thêm phí'), h('button.link', { onclick: () => act(`Đã chép tiền phòng và phí của ${r.name} sang mọi phòng.`, () => state.rooms.forEach((x) => { if (x.id !== r.id) C.patchRoom(state, x.id, { rent: r.rent, fees: r.fees.map((f) => Object.assign({}, f)) }); })) }, 'Chép giá và phí này sang mọi phòng'), h('button.link.danger', { onclick: () => { const x = rowOf(r.id); act(`Đã bỏ ${r.name}.${x && x.left > 0 ? ` Phòng này còn nợ ${money(x.left)}.` : ''}`, () => C.removeRoom(state, r.id)); } }, 'Bỏ phòng này'))];
    label(); if (d.open) body.append(...make()); d.addEventListener('toggle', () => { if (d.open && !body.firstChild) body.append(...make()); }); return d;
  }

  /* ---------- Ảnh, tải, chia sẻ ---------- */
  function download(data, name, type) { const url = URL.createObjectURL(new Blob([data], { type })), a = h('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000); }
  const slug = (s) => VietQR.cleanMemo(s).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'phong', fileName = (r) => `${slug(r.name)}-T${+r.ym.slice(5)}-${r.ym.slice(0, 4)}.png`;
  async function picture(r) {
    if (document.fonts && document.fonts.load) try { await Promise.all([400, 500, 600, 700].map((w) => document.fonts.load(`${w} 36px Lexend`, 'Tiền phòng đã trả'))); } catch (e) { /* dùng phông của máy */ }
    const c = Img.render(() => document.createElement('canvas'), C.billOf(state, R[r.ym], r.id)); if (!c || !c.toBlob) throw new Error('no-canvas');
    const b = await new Promise((ok) => c.toBlob(ok, 'image/png')); if (!b) throw new Error('no-canvas'); return new File([b], fileName(r), { type: 'image/png' });
  }
  const canShare = () => { try { return !!(navigator.canShare && navigator.share && navigator.canShare({ files: [new File([new Uint8Array(1)], 'a.png', { type: 'image/png' })] })); } catch (e) { return false; } };
  const noPicture = () => toast('Trình duyệt này không vẽ được ảnh. Hãy mở bằng Chrome hoặc Safari, hoặc dùng nút Chép tin nhắn Zalo.');
  async function saveOne(r) { try { download(await picture(r), fileName(r), 'image/png'); toast('Đã tải ảnh phiếu ' + r.name + '.'); } catch (e) { noPicture(); } }
  async function many(rows) { const out = []; for (const r of rows) out.push(await picture(r)); return out; }
  async function shareAll(rows, b) {
    const label = b.querySelector('span:last-child'), was = label.textContent; b.disabled = true; label.textContent = 'Đang vẽ ảnh...'; let files; try { files = b._files || (await many(rows)); } catch (e) { b.disabled = false; label.textContent = was; return noPicture(); } b.disabled = false; label.textContent = was;
    try { await navigator.share(rows.length === 1 ? { files, text: C.messageOf(C.billOf(state, R[rows[0].ym], rows[0].id)) } : { files }); b._files = null; } catch (e) { if (e && e.name === 'AbortError') return; if (e && e.name === 'NotAllowedError' && !b._files) { b._files = files; label.textContent = 'Ảnh đã xong, bấm lần nữa để chia sẻ'; return; } b._files = null; toast('Máy không mở được bảng chia sẻ. Hãy dùng nút tải ảnh.'); }
  }
  async function zipAll(rows, b) {
    b.disabled = true; try { const f = await many(rows), seen = {}, parts = []; for (let i = 0; i < f.length; i++) { let n = f[i].name; seen[n] = (seen[n] || 0) + 1; if (seen[n] > 1) n = n.replace('.png', `-${seen[n]}.png`); parts.push([n, new Uint8Array(await f[i].arrayBuffer())]); } download(C.zipFiles(parts, X.crc32), `phieu-T${+cur.slice(5)}-${cur.slice(0, 4)}.zip`, 'application/zip'); toast(`Đã tải ${f.length} ảnh phiếu.`); } catch (e) { noPicture(); } b.disabled = false;
  }
  async function copy(text, box) {
    try { await navigator.clipboard.writeText(text); toast('Đã chép tin nhắn. Mở Zalo và dán vào.'); box.replaceChildren(); } catch (e) { const t = h('textarea', { readonly: true, rows: 9, 'aria-label': 'Tin nhắn để chép tay' }); t.value = text; box.replaceChildren(h('p.hint', 'Trình duyệt không cho chép tự động. Giữ vào chữ bên dưới rồi chọn Sao chép.'), t); t.focus(); t.select(); }
  }
  function doBackup() { download(C.backup(state), `tien-tro-sao-luu-${today()}.json`, 'application/json'); toast('Đã tải file sao lưu. Hãy cất file này ở nơi an toàn.'); }
  function restoreButton() {
    const err = h('p.err', { hidden: true, role: 'alert' }), inp = h('input.sr', { type: 'file', accept: '.json,application/json', tabindex: -1, 'aria-label': 'Chọn file sao lưu', onchange: async () => { const f = inp.files[0]; if (!f) return; err.hidden = true; try { if (f.size > 2e7) throw new Error('File quá lớn, không phải bản sao lưu của Tiền Trọ.'); const s = C.restore(await f.text()); act('Đã khôi phục từ file sao lưu.', () => { state = s; cur = C.lastMonth(s); view = 'home'; arg = null; }); } catch (e) { err.textContent = e.message; err.hidden = false; } inp.value = ''; } });
    return h('div.restore', btn('', 'Khôi phục từ file', () => inp.click(), 'undo'), inp, err);
  }

  /* ---------- Đi lại giữa các phần ---------- */
  const VIEWS = { home: vHome, read: vRead, room: vRoom, book: vBook, setup: vSetup };
  function show(v, a, o) {
    o = o || {}; const was = view, sheet = !wide() && v !== 'home', same = was === v; if (!same) openMore.clear(); view = v; arg = a == null ? null : a; const at = same && o.still ? scrollBox().scrollTop : 0, keep = o.still && document.activeElement && panel.contains(document.activeElement);
    const made = VIEWS[v](); live = made.ups; app.dataset.view = view; document.body.toggleAttribute('data-sheet', view !== 'home'); panel.replaceChildren(made.el); paint(o.paint);
    if (o.still) { scrollBox().scrollTop = at; if (keep) { const t = panel.querySelector('h2'); if (t) t.focus({ preventScroll: true }); } }
    else {
      if (sheet || wide()) panel.scrollTop = 0;
      if (o.slide) M.run(made.el, [{ opacity: 0, transform: `translateX(${o.slide * 36}px)` }, { opacity: 1, transform: 'none' }], { duration: 340 });
      else if (sheet && was === 'home') M.run(panel, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 460, easing: M.ease.soft });
      else if (!same) M.stagger([...made.el.children].slice(0, 6), [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 380, each: 40 });
      if (made.mini && o.from) { const f = o.from.getBoundingClientRect(), t = made.mini.getBoundingClientRect(); if (t.width) M.run(made.mini, [{ transform: `translate(${f.left - t.left}px,${f.top - t.top - (sheet ? 0 : 0)}px) scale(${f.width / t.width})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }], { duration: 520, easing: M.ease.soft }); }
      const spot = v === 'setup' && a && document.getElementById('set-' + a); if (spot) { spot.scrollIntoView({ block: 'start' }); const t = spot.querySelector('h3, summary'); if (t) t.focus({ preventScroll: true }); } else if (made.focus) made.focus.focus({ preventScroll: true }); else if (v !== 'home' || o.back) { const t = panel.querySelector('h2'); if (t) t.focus({ preventScroll: true }); }
    }
    if (view !== 'home' && was === 'home') try { window.history.pushState({ tt: 1 }, ''); } catch (e) { /* không sao */ }
  }
  const scrollBox = () => (wide() || view !== 'home' ? panel : document.scrollingElement || document.documentElement);
  function leave(fromPop) {
    if (view === 'home') return; const id = view === 'room' || view === 'read' ? arg : null, done = () => { show('home', null, { still: true }); const b = id && bays.get(id); if (b) b.el.focus({ preventScroll: true }); };
    lower(done);
    if (fromPop !== true) try { if (window.history.state && window.history.state.tt) window.history.back(); } catch (e) { /* không sao */ }
  }
  /** Hạ tấm phiếu xuống, để lộ ngôi nhà phía sau. */
  function lower(done) {
    if (!wide() && !M.reduced) { const g = panel.cloneNode(true); g.removeAttribute('id'); g.classList.add('ghost'); g.setAttribute('aria-hidden', 'true'); g.inert = true; const y = panel.scrollTop; done(); app.append(g); g.scrollTop = y; M.run(g, [{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: 300, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'both' }).finished.catch(() => {}).then(() => g.remove()); } else done();
  }
  function goMonth(ym) { if (!state.months[ym]) return; cur = ym; const v = view === 'room' && !rowOf(arg) ? 'home' : view; M.scene(() => show(v, arg, { still: true })); }
  function nextMonth() {
    if (!cur) return; const l = C.months(state), later = l[l.indexOf(cur) + 1]; if (later) return goMonth(later); const n = C.shift(cur, 1); const miss = res().rows.filter((r) => !r.vacant && !r.ready).length;
    act(`Đã mở tháng ${C.monthLabel(n)}.${miss ? ` Tháng cũ còn ${miss} phòng chưa có phiếu.` : ''}`, () => { C.openMonth(state, n); cur = n; if (view === 'read') { view = 'home'; arg = null; } });
  }
  /** Nhà dựng lên từng tầng, đèn các phòng đã trả bật lần lượt. */
  function rise() {
    M.stagger([...house.children].reverse(), [{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { each: 55, duration: 420, easing: M.ease.soft }); let i = 0;
    bays.forEach((b) => { if (b.el.dataset.s === 'paid') { M.run(b.el.querySelector('.a-lit'), [{ opacity: 0 }, { opacity: 0.8, offset: 0.4 }, { opacity: 0.3, offset: 0.6 }, { opacity: 1 }], { delay: 340 + i * 40, duration: 240 }); M.run(b.glow, [{ opacity: 0 }, { opacity: 1 }], { delay: 380 + i++ * 40, duration: 260 }); } });
  }

  /* ---------- Bắt đầu ---------- */
  $('far').innerHTML = A.skyline() + A.pole(); $('night').innerHTML = A.stars(); $('prev').append(icon('left')); $('next').append(icon('right')); $('prev').onclick = () => { const l = C.months(state); goMonth(l[l.indexOf(cur) - 1]); }; $('next').onclick = nextMonth;
  [['home', 'house', 'Tháng này'], ['read', 'meter', 'Ghi số'], ['book', 'book', 'Sổ thu'], ['setup', 'gear', 'Cài đặt']].forEach(([v, ic, t]) => $('dock').append(h('button', { 'data-v': v, onclick: () => { if (v === 'home') { if (view === 'home') window.scrollTo({ top: 0, behavior: M.reduced ? 'auto' : 'smooth' }); else leave(); } else if (v === 'read' && !res()) show('home'); else if (view !== v) show(v); } }, icon(ic, 22), h('span', t))));
  state = load(); cur = C.lastMonth(state); R = C.compute(state); setOdo($('odo'), '00.000.000 đ'); show('home', null, { still: true }); rise();
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && view !== 'home') leave(); }); window.addEventListener('popstate', () => { if (view !== 'home') leave(true); }); let rz = 0, wasWide = wide(); window.addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { sizeHouse(); if (wasWide !== wide()) { wasWide = wide(); show(view, arg, { still: true }); } }); });
  scene.addEventListener('click', (e) => { if (!wide() && view !== 'home' && !e.target.closest('button')) leave(); });
  if (document.fonts && document.fonts.load) document.fonts.load('600 36px Lexend', 'Tiền').catch(() => {});
})();
