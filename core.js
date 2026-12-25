/* core.js: toàn bộ phép tính của Tiền Trọ. Không đụng tới giao diện, chạy được cả trong Node. MIT. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(require('./lib/vietqr.js')); else root.TienTroCore = make(root.VietQR); })(typeof self !== 'undefined' ? self : this, function (VietQR) {
  'use strict';
  const MAX_ROOMS = 40, MAX_MONEY = 1e10;
  const UNITS = [1, 100, 1000];
  // Bậc giá tham khảo theo báo chí, chưa VAT. Người dùng phải đối chiếu với hóa đơn của mình và sửa được.
  const TIERS = [{ to: 100, price: 1901 }, { to: 200, price: 2289 }, { to: 400, price: 2894 }, { to: 700, price: 3456 }, { to: null, price: 3844 }];

  /* ---------- Số và chữ ---------- */
  const group = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const num = (n) => (n < 0 ? '−' : '') + group(Math.abs(Math.round(n)));
  const money = (n) => num(n) + ' đ';
  /** "2.800.000", "2,8tr", "2tr8", "850k" -> số nguyên đồng. Không hiểu thì trả null. */
  function parseMoney(text, allowNeg) {
    let s = String(text == null ? '' : text).toLowerCase().replace(/\s|vnđ|vnd|đồng|đ/g, '').replace(/^−/, '-'), neg = false, m, v = null;
    if (s[0] === '-') { neg = true; s = s.slice(1); }
    if ((m = /^(\d+)(?:tr|triệu)(\d{1,3})$/.exec(s))) v = +m[1] * 1e6 + +m[2].padEnd(3, '0') * 1e3;
    else if ((m = /^(\d+)(?:[.,](\d+))?(tr|triệu|k|nghìn|ngàn)$/.exec(s))) v = Math.round(Number(m[1] + '.' + (m[2] || 0)) * (m[3][0] === 't' ? 1e6 : 1e3));
    else if (/^\d+$/.test(s) || /^\d{1,3}([.,]\d{3})+$/.test(s)) v = +s.replace(/[.,]/g, '');
    if (v == null || !Number.isSafeInteger(v) || v > MAX_MONEY || (neg && !allowNeg)) return null;
    return neg ? -v : v;
  }
  /** Số trên đồng hồ: chỉ lấy số đen, bỏ phần sau dấu phẩy. */
  function parseReading(text) { const s = String(text == null ? '' : text).replace(/,.*$/, '').replace(/\D/g, '').slice(0, 8); return s === '' ? null : +s; }

  /* ---------- Tháng ---------- */
  const isMonth = (s) => /^20\d\d-(0[1-9]|1[0-2])$/.test(s);
  const shift = (ym, k) => { const n = +ym.slice(0, 4) * 12 + +ym.slice(5) - 1 + k; return Math.floor(n / 12) + '-' + String((n % 12) + 1).padStart(2, '0'); };
  const daysIn = (ym) => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5), 0)).getUTCDate();
  const monthOf = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  const monthLabel = (ym) => +ym.slice(5) + '/' + ym.slice(0, 4);
  const months = (state) => Object.keys(state.months).sort();
  const lastMonth = (state) => months(state).pop() || null;

  /* ---------- Chia hóa đơn ---------- */
  /** Chia target đồng theo trọng số nguyên, làm tròn theo unit, tổng luôn <= target và không có số âm.
      Phần lẻ được trao lần lượt cho phòng có phần dư lớn nhất nên tổng sát target nhất có thể. */
  function splitExact(total, weights, denom, unit) {
    const u = BigInt(unit || 1), T = BigInt(total), W = weights.map(BigInt), S = W.reduce((a, b) => a + b, 0n);
    let D = denom == null ? S : BigInt(denom); if (D < S) D = S;
    if (T <= 0n || S === 0n) return weights.map(() => 0);
    const cells = T / u, out = W.map((w) => (cells * w) / D), rest = W.map((w, i) => [(cells * w) % D, i]);
    let left = (cells * S) / D - out.reduce((a, b) => a + b, 0n);
    rest.sort((a, b) => (a[0] === b[0] ? a[1] - b[1] : a[0] > b[0] ? -1 : 1));
    for (const [r, i] of rest) { if (left <= 0n) break; if (r > 0n) { out[i] += 1n; left -= 1n; } }
    return out.map((x) => Number(x * u));
  }
  /** Hóa đơn cả nhà -> tiền từng phòng.
      rooms: [{used, people, days}], other: số chủ nhà tự dùng (phòng trống), common: phần điện chung tính thế nào.
      landlord: chủ nhà trả; use: theo số đã dùng; room: chia đều; people: theo số người. */
  function splitInvoice(o) {
    const rooms = o.rooms, unit = o.unit || 1, S = rooms.reduce((a, r) => a + r.used, 0), other = o.other || 0, K = o.used || 0;
    const denom = Math.max(K, S + other), shared = K ? denom - S - other : 0, mode = o.common || 'landlord';
    let amounts;
    if (!denom) amounts = rooms.map(() => 0);
    else if (mode === 'landlord' && K) amounts = rooms.map((r) => Number((BigInt(o.total) * BigInt(r.used)) / BigInt(denom) / BigInt(unit)) * unit); // mỗi phòng tính độc lập, ghi thêm phòng khác không làm đổi
    else if (!shared) amounts = splitExact(o.total, rooms.map((r) => r.used), denom, unit);
    else {
      const w = rooms.map((r) => (mode === 'use' ? r.used : mode === 'people' ? r.people * r.days : r.days)), W = w.reduce((a, b) => a + b, 0);
      amounts = W ? splitExact(o.total, rooms.map((r, i) => BigInt(r.used) * BigInt(W) + BigInt(shared) * BigInt(w[i])), BigInt(denom) * BigInt(W), unit) : rooms.map(() => 0);
    }
    const sum = amounts.reduce((a, b) => a + b, 0);
    return { amounts, sum, roomsUsed: S, other, shared, denom, owner: o.total - sum, overRead: K > 0 && S + other > K };
  }
  /** Ước tính hóa đơn điện theo bảng bậc. homes: số hộ được tính định mức, vat: phần trăm. */
  function estimateInvoice(kwh, tiers, homes, vat) {
    let left = kwh, from = 0, sum = 0; const h = Math.max(1, homes || 1), lines = [];
    for (const t of tiers) { const cap = t.to == null ? Infinity : (t.to - from) * h, n = Math.min(left, cap); if (n > 0) { sum += n * t.price; lines.push({ kwh: n, price: t.price, money: n * t.price }); left -= n; } if (t.to != null) from = t.to; if (left <= 0) break; }
    return { net: Math.round(sum), total: Math.round(sum * (1 + (vat || 0) / 100)), lines };
  }

  /* ---------- Đồng hồ ---------- */
  const rollSize = (old) => Math.pow(10, Math.max(5, String(old).length));
  /** Số đã dùng từ một lần ghi. r: {now, how, end, start}. how: 'swap' thay đồng hồ, 'roll' đồng hồ chạy hết vòng. */
  function usage(old, r) {
    if (!r || r.now == null || old == null) return null;
    if (r.how === 'swap') return r.end == null ? null : r.end - old + r.now - (r.start || 0);
    if (r.how === 'roll') return rollSize(old) - old + r.now;
    return r.now - old;
  }
  const average = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);
  /** Kiểm tra một lần ghi. kind: missing, noOld, lower, bad, jump, zero hoặc ok. valid: đủ tin để tính tiền. */
  function checkReading(key, old, r, avg) {
    if (!r || r.now == null) return { kind: 'missing', valid: false, used: null };
    if (old == null) return { kind: 'noOld', valid: false, used: null };
    const used = usage(old, r);
    if (used == null) return { kind: 'bad', valid: false, used: null };
    if (r.how === 'swap' && (r.end < old || r.now < (r.start || 0))) return { kind: 'bad', valid: false, used: null };
    if (used < 0) return { kind: 'lower', valid: false, used: null };
    const gap = key === 'e' ? 40 : 5, cap = key === 'e' ? 1500 : 100;
    const odd = avg == null ? used > cap : used > avg * 2 && used - avg > gap;
    if (odd && r.ok !== r.now) return { kind: 'jump', valid: false, used, avg };
    return { kind: used === 0 ? 'zero' : 'ok', valid: true, used, avg };
  }

  /* ---------- Dữ liệu ---------- */
  const defaults = () => ({ unit: 1, elec: { mode: 'invoice', price: 0, common: 'landlord' }, water: { mode: 'm3', price: 0, perPerson: 0, by: 'use', common: 'landlord' }, tiers: TIERS.map((t) => Object.assign({}, t)), homes: 1, vat: 8 });
  const emptyState = () => ({ v: 1, sample: false, house: '', bank: { bin: '', account: '', owner: '' }, set: defaults(), rooms: [], months: {} });
  let seq = 0;
  const newId = () => 'r' + Date.now().toString(36) + (seq++).toString(36);
  const makeRoom = (o) => Object.assign({ id: newId(), name: '', tenant: '', people: 1, vacant: false, rent: 0, fees: [] }, o);
  const entryOf = (room, ym) => ({ name: room.name, tenant: room.tenant, people: room.people, vacant: !!room.vacant, rent: room.rent, fees: room.fees.map((f) => Object.assign({}, f)), from: 1, to: daysIn(ym), proFees: true, e: { now: null }, w: { now: null }, extras: [], pays: [] });
  /** Mở một tháng: chép giá và thông tin phòng tại thời điểm đó, nên sửa giá sau này không làm đổi tháng cũ. */
  function openMonth(state, ym) {
    if (state.months[ym]) return state.months[ym];
    const m = { elec: Object.assign({}, state.set.elec, { total: null, used: null, est: false }), water: Object.assign({}, state.set.water, { total: null, used: null }), unit: state.set.unit, rooms: {} };
    state.rooms.forEach((r) => { m.rooms[r.id] = entryOf(r, ym); });
    state.months[ym] = m; return m;
  }
  /** Sửa phòng: áp dụng cho tháng mới nhất và các tháng mở sau này. */
  function patchRoom(state, id, patch) {
    const room = state.rooms.find((r) => r.id === id); if (!room) return; Object.assign(room, patch);
    const ym = lastMonth(state), en = ym && state.months[ym].rooms[id]; if (!en) return;
    ['name', 'tenant', 'people', 'vacant', 'rent'].forEach((k) => { if (k in patch) en[k] = patch[k]; }); if (patch.fees) en.fees = patch.fees.map((f) => Object.assign({}, f));
  }
  function addRoom(state, o) {
    if (state.rooms.length >= MAX_ROOMS) return null;
    const r = makeRoom(o); state.rooms.push(r); const ym = lastMonth(state); if (ym) state.months[ym].rooms[r.id] = entryOf(r, ym); return r;
  }
  function removeRoom(state, id) { state.rooms = state.rooms.filter((r) => r.id !== id); const ym = lastMonth(state); if (ym) delete state.months[ym].rooms[id]; }
  function patchSet(state, part, patch) {
    const ym = lastMonth(state);
    if (part) { Object.assign(state.set[part], patch); if (ym) Object.assign(state.months[ym][part], patch); } else { Object.assign(state.set, patch); if (ym && 'unit' in patch) state.months[ym].unit = patch.unit; }
  }
  /** Tạo nhanh: số tầng x số phòng mỗi tầng, tên 101, 102, 201... */
  function buildRooms(floors, per, base) {
    const out = [];
    for (let f = 1; f <= floors; f++) for (let i = 1; i <= per; i++) if (out.length < MAX_ROOMS) out.push(makeRoom(Object.assign({}, base, { name: 'P' + f + String(i).padStart(2, '0'), fees: ((base && base.fees) || []).map((x) => Object.assign({}, x)) })));
    return out;
  }

  /* ---------- Tính tiền ---------- */
  const floorTo = (n, unit) => Math.floor(n / unit) * unit;
  const prorate = (amount, days, dim, unit) => (days >= dim ? amount : amount < 0 ? -prorate(-amount, days, dim, unit) : floorTo(Math.floor((amount * days) / dim), unit));
  /** Tính lại mọi tháng theo thứ tự, vì số cũ và nợ cũ của tháng này lấy từ tháng trước. */
  function compute(state) {
    const out = {}, last = { e: {}, w: {} }, hist = { e: {}, w: {} }, carry = {};
    for (const ym of months(state)) {
      const m = state.months[ym], dim = daysIn(ym), unit = m.unit || 1, order = state.rooms.map((r) => r.id).filter((id) => m.rooms[id]).concat(Object.keys(m.rooms).filter((id) => !state.rooms.some((r) => r.id === id)));
      const rows = order.map((id) => {
        const en = m.rooms[id], row = { id, ym, dim, name: en.name, tenant: en.tenant, people: en.people, vacant: en.vacant, days: Math.max(0, en.to - en.from + 1), entry: en, carry: carry[id] || 0, paid: en.pays.reduce((a, p) => a + p.amount, 0) };
        for (const k of ['e', 'w']) {
          const prev = last[k][id], old = en[k].base != null ? en[k].base : prev == null ? null : prev, avg = average((hist[k][id] || []).slice(-6));
          row[k] = Object.assign({ old, prev: prev == null ? null : prev, now: en[k].now, avg }, checkReading(k, old, en[k], avg));
          row[k].gap = en[k].base != null && prev != null ? Math.max(0, en[k].base - prev) : 0;
        }
        return row;
      });
      const live = rows.filter((r) => !r.vacant), res = {};
      const utility = (k, cfg, needMeter) => {
        const all = live.every((r) => r[k].valid), given = cfg.total != null, amounts = {}; let info = { mode: cfg.mode, total: cfg.total, used: cfg.used, given, all, sum: 0, roomsUsed: live.reduce((a, r) => a + (r[k].valid ? r[k].used : 0), 0), over: 0 };
        if (cfg.mode === 'invoice' && given) {
          const byPeople = k === 'w' && cfg.by === 'people', early = !byPeople && cfg.common === 'landlord' && cfg.used > 0, set = live.filter((r) => byPeople || r[k].valid);
          if (byPeople || all || early) {
            const other = byPeople ? 0 : rows.reduce((a, r) => a + r[k].gap + (r.vacant && r[k].valid ? r[k].used : 0), 0);
            const s = byPeople ? { amounts: splitExact(cfg.total, set.map((r) => r.people * r.days), null, unit) } : splitInvoice({ total: cfg.total, used: cfg.used, other, common: cfg.common, unit, rooms: set.map((r) => ({ used: r[k].used, people: r.people, days: r.days })) });
            set.forEach((r, i) => { amounts[r.id] = s.amounts[i]; }); info = Object.assign(info, s, { byPeople });
          }
        } else if (cfg.mode !== 'invoice') live.forEach((r) => { if (cfg.mode === 'person') amounts[r.id] = prorate(cfg.perPerson * r.people, r.days, dim, unit); else if (r[k].valid) amounts[r.id] = r[k].used * cfg.price; });
        info.sum = Object.values(amounts).reduce((a, b) => a + b, 0); info.over = given ? Math.max(0, info.sum - cfg.total) : 0; info.needMeter = needMeter; res[k] = amounts; return info;
      };
      const waterMeter = m.water.mode === 'm3' || (m.water.mode === 'invoice' && m.water.by !== 'people');
      const elec = utility('e', m.elec, true), water = utility('w', m.water, waterMeter);
      rows.forEach((r) => {
        const en = r.entry; r.readE = r.e.valid; r.readW = !waterMeter || r.w.valid; r.read = r.readE && r.readW;
        r.ready = !r.vacant && r.read && res.e[r.id] != null && res.w[r.id] != null; r.items = [];
        const part = r.days < dim ? `${r.days}/${dim} ngày` : '';
        if (r.ready) {
          r.items.push({ key: 'rent', label: 'Tiền phòng', note: part, amount: prorate(en.rent, r.days, dim, unit) });
          r.items.push({ key: 'e', label: 'Điện', note: readNote(r.e, en.e, 'kWh'), amount: res.e[r.id] });
          r.items.push({ key: 'w', label: 'Nước', note: waterMeter ? readNote(r.w, en.w, 'm³') : `${r.people} người${part ? ', ' + part : ''}`, amount: res.w[r.id] });
          en.fees.forEach((f) => { if (f.amount && f.qty) r.items.push({ key: 'fee', label: f.name || 'Phí khác', note: [f.qty > 1 ? `${f.qty} x ${num(f.amount)}` : '', en.proFees ? part : ''].filter(Boolean).join(', '), amount: prorate(f.amount * f.qty, en.proFees ? r.days : dim, dim, unit) }); });
          en.extras.forEach((x) => { if (x.amount) r.items.push({ key: 'extra', label: x.name || (x.amount < 0 ? 'Giảm trừ' : 'Khoản thêm'), note: '', amount: x.amount }); });
        }
        r.charge = r.items.reduce((a, i) => a + i.amount, 0); r.due = r.charge + r.carry; r.left = r.due - r.paid;
        r.debt = r.left > 0 && (r.carry > 0 || r.paid > 0);
        r.status = r.vacant ? 'vacant' : !r.ready ? (r.read ? 'read' : 'unread') : r.left <= 0 ? 'paid' : 'billed';
        if (r.left) carry[r.id] = r.left; else delete carry[r.id];
        for (const k of ['e', 'w']) { if (en[k].now != null) last[k][r.id] = en[k].now; else if (en[k].base != null) last[k][r.id] = en[k].base; if (r[k].valid && !r.vacant && r.days === dim) (hist[k][r.id] = hist[k][r.id] || []).push(r[k].used); }
      });
      const sum = (f) => rows.reduce((a, r) => a + f(r), 0), n = (s) => live.filter((r) => r.status === s).length;
      out[ym] = { ym, rows, elec, water, waterMeter, live: live.length, charge: sum((r) => r.charge), carry: sum((r) => r.carry), due: sum((r) => (r.ready || r.vacant ? r.due : r.carry)), paid: sum((r) => r.paid), left: sum((r) => r.left), owing: rows.filter((r) => r.left > 0 && (r.ready || r.vacant)), unread: n('unread'), waiting: n('read'), billed: n('billed'), paidRooms: n('paid'), allPaid: live.length > 0 && live.every((r) => r.status === 'paid') };
    }
    return out;
  }
  function readNote(x, r, unit) {
    const u = `${num(x.used)} ${unit}`;
    if (r.how === 'swap') return `${num(x.old)} → ${num(r.end)}, đồng hồ mới ${num(r.start || 0)} → ${num(r.now)} = ${u}`;
    return `${num(x.old)} → ${num(r.now)}${r.how === 'roll' ? ' (hết vòng số)' : ''} = ${u}`;
  }

  /* ---------- Hóa đơn, tin nhắn, bảng ---------- */
  const memoOf = (row) => VietQR.cleanMemo(`${/^\d/.test(row.name) ? 'P' : ''}${row.name.slice(0, 30)} T${+row.ym.slice(5)} ${row.ym.slice(0, 4)}`);
  function billOf(state, res, id) {
    const row = res.rows.find((r) => r.id === id); if (!row) return null;
    const b = state.bank, items = row.items.slice(), bankName = (VietQR.BANKS.find((x) => x[0] === b.bin) || [])[1] || '', left = row.left, memo = memoOf(row); let qr = null;
    if (row.carry) items.push({ key: 'carry', label: row.carry > 0 ? 'Nợ tháng trước' : 'Dư tháng trước, trừ lại', note: '', amount: row.carry });
    if (left > 0 && (row.ready || row.vacant)) try { qr = VietQR.payload({ bin: b.bin, account: b.account, amount: left, memo }); } catch (e) { qr = null; }
    const elecRate = res.elec.mode === 'invoice' && row.ready && res.elec.denom ? `Hóa đơn điện cả nhà ${money(res.elec.total)}${res.elec.used ? ` cho ${num(res.elec.used)} kWh` : ''}, chia theo số điện từng phòng.` : '';
    return { house: state.house, name: row.name, tenant: row.tenant, month: monthLabel(row.ym), ready: row.ready, items, due: row.due, paid: row.paid, left, memo, qr, bank: bankName, account: b.account, owner: b.owner, sample: state.sample || /^0+$/.test(b.account), note: elecRate, est: !!res.elec.given && res.elec.mode === 'invoice' && !!(state.months[row.ym].elec.est) };
  }
  /** Tên phòng để đọc thành câu: P101 -> phòng P101, 101 -> phòng 101, Kiot 2 giữ nguyên. */
  const roomTitle = (name) => (/^p?\d/i.test(name) ? 'phòng ' + name : name.replace(/^phòng/i, 'phòng'));
  function messageOf(bill) {
    const t = [`Chào ${bill.tenant || 'bạn'}, tiền ${roomTitle(bill.name)} tháng ${bill.month}:`];
    bill.items.forEach((i) => t.push(`- ${i.label}${i.note ? ` (${i.note})` : ''}: ${money(i.amount)}`));
    t.push(`Tổng cộng: ${money(bill.due)}`);
    if (bill.note) t.push(bill.note);
    if (bill.paid) t.push(`Đã trả: ${money(bill.paid)}`, bill.left > 0 ? `Còn lại: ${money(bill.left)}` : bill.left < 0 ? `Dư, trừ vào tháng sau: ${money(-bill.left)}` : 'Đã trả đủ. Cảm ơn bạn.');
    if (bill.qr) t.push('', `Chuyển khoản: ${bill.bank} ${bill.account}${bill.owner ? ' ' + bill.owner : ''}`, `Nội dung: ${bill.memo}`);
    if (bill.sample) t.push('(Dữ liệu mẫu, đừng chuyển tiền)');
    return t.join('\n');
  }
  const STATUS = { vacant: 'Trống', unread: 'Chưa ghi', read: 'Đã ghi số', billed: 'Chưa trả', paid: 'Đã trả' };
  const statusText = (r) => (r.debt && r.status !== 'paid' ? 'Còn nợ' : STATUS[r.status]);
  function monthTable(res) {
    const head = ['Phòng', 'Người thuê', 'Số người', 'Số ngày', 'Tiền phòng', 'Điện cũ', 'Điện mới', 'kWh', 'Tiền điện', 'Nước cũ', 'Nước mới', 'm³', 'Tiền nước', 'Phí khác', 'Thêm bớt', 'Nợ trước', 'Phải thu', 'Đã thu', 'Còn lại', 'Tình trạng'];
    const cell = (v) => (v == null ? '' : v), of = (r, k) => r.items.filter((i) => i.key === k).reduce((a, i) => a + i.amount, 0);
    const rows = res.rows.map((r) => [r.name, r.tenant, r.vacant ? 0 : r.people, r.vacant ? 0 : r.days, of(r, 'rent'), cell(r.e.old), cell(r.e.now), cell(r.e.used), of(r, 'e'), cell(r.w.old), cell(r.w.now), cell(r.w.used), of(r, 'w'), of(r, 'fee'), of(r, 'extra'), r.carry, r.due, r.paid, r.left, statusText(r)]);
    const total = head.map((h, i) => ([2, 4, 7, 8, 11, 12, 13, 14, 15, 16, 17, 18].includes(i) ? rows.reduce((a, r) => a + (+r[i] || 0), 0) : '')); total[0] = 'Cộng';
    return [head, ...rows, total];
  }
  function historyOf(results, id) { return Object.keys(results).sort().map((ym) => results[ym].rows.find((r) => r.id === id)).filter(Boolean); }

  /* ---------- Dựng ngôi nhà ---------- */
  /** Xếp phòng vào tầng, từ dưới lên. Tên có số tầng (101, P203) thì theo tên, không thì chia đều. */
  function floorsOf(rooms, max) {
    const most = max || 4, floorNo = (s) => { const m = /(\d{3,4})(?!.*\d)/.exec(s); return m ? Math.floor(+m[1] / 100) : null; }, named = rooms.map((r) => floorNo(r.name)), out = [];
    const put = (no, list) => { for (let i = 0; i < list.length; i += most) out.push({ no, rooms: list.slice(i, i + most) }); };
    if (rooms.length && named.every((n) => n != null) && new Set(named).size <= 15) [...new Set(named)].sort((a, b) => a - b).forEach((n) => put(String(n), rooms.filter((r, i) => named[i] === n)));
    else { const n = rooms.length, per = Math.min(most, n <= 3 ? n : n === 4 ? 2 : n <= 12 ? 3 : 4); for (let i = 0; i < n; i += per) put(String(i / per + 1), rooms.slice(i, i + per)); }
    return { floors: out, cols: Math.max(1, ...out.map((f) => f.rooms.length)) };
  }
  const countBikes = (rows) => rows.reduce((a, r) => a + (r.vacant ? 0 : r.entry.fees.filter((f) => /xe/i.test(f.name)).reduce((b, f) => b + f.qty, 0)), 0);

  /* ---------- Sao lưu ---------- */
  const backup = (state) => JSON.stringify({ app: 'tien-tro', savedAt: new Date().toISOString(), state }, null, 1);
  /** Đọc lại bản sao lưu. Chỉ nhận đúng trường, đúng kiểu; sai thì báo lỗi tiếng Việt và không đụng dữ liệu đang có. */
  function restore(text) {
    let j; try { j = JSON.parse(text); } catch (e) { throw new Error('File này không phải bản sao lưu của Tiền Trọ. Hãy chọn file có đuôi .json đã tải về từ nút Sao lưu.'); }
    const s = j && j.app === 'tien-tro' ? j.state : j;
    if (!s || typeof s !== 'object' || !Array.isArray(s.rooms) || !s.months || typeof s.months !== 'object') throw new Error('File thiếu danh sách phòng hoặc các tháng. Hãy chọn đúng file sao lưu của Tiền Trọ.');
    if (s.rooms.length > MAX_ROOMS) throw new Error(`File có hơn ${MAX_ROOMS} phòng, công cụ này chỉ nhận tối đa ${MAX_ROOMS} phòng.`);
    const str = (v, n) => (typeof v === 'string' || typeof v === 'number' ? String(v).slice(0, n || 60) : ''), int = (v, lo, hi, d) => (Number.isInteger(v) && v >= lo && v <= hi ? v : d), one = (v, list) => (list.includes(v) ? v : list[0]), obj = (v) => (v && typeof v === 'object' ? v : {}), arr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []), okId = (id) => typeof id === 'string' && /^[a-z0-9][a-z0-9_-]{0,31}$/i.test(id) && !(id in {});
    const fees = (v) => arr(v, 20).map((f) => ({ name: str(obj(f).name, 40), amount: int(obj(f).amount, 0, MAX_MONEY, 0), qty: int(obj(f).qty, 0, 99, 1) }));
    const base = (r) => ({ name: str(r.name, 40) || 'Phòng', tenant: str(r.tenant), people: int(r.people, 0, 50, 1), vacant: r.vacant === true, rent: int(r.rent, 0, MAX_MONEY, 0), fees: fees(r.fees) });
    const elec = (e) => ({ mode: one(e.mode, ['invoice', 'price']), price: int(e.price, 0, 1e6, 0), common: one(e.common, ['landlord', 'use', 'room', 'people']) });
    const water = (w) => ({ mode: one(w.mode, ['m3', 'person', 'invoice']), price: int(w.price, 0, 1e7, 0), perPerson: int(w.perPerson, 0, 1e8, 0), by: one(w.by, ['use', 'people']), common: one(w.common, ['landlord', 'use', 'room', 'people']) });
    const bill = (x) => ({ total: int(x.total, 0, MAX_MONEY, null), used: int(x.used, 0, 1e7, null) });
    const reading = (x) => { const o = { now: int(x.now, 0, 99999999, null) }; if (Number.isInteger(x.base) && x.base >= 0) o.base = int(x.base, 0, 99999999, null); if (x.how === 'swap' || x.how === 'roll') o.how = x.how; if (o.how === 'swap') { o.end = int(x.end, 0, 99999999, null); o.start = int(x.start, 0, 99999999, 0); } if (Number.isInteger(x.ok)) o.ok = x.ok; return o; };
    const st = emptyState(), seen = new Set(), q = obj(s.set), d = defaults(); st.sample = s.sample === true; st.house = str(s.house); const bk = obj(s.bank);
    st.bank = { bin: /^\d{6}$/.test(bk.bin) ? bk.bin : '', account: /^[A-Za-z0-9]{4,19}$/.test(bk.account) ? bk.account : '', owner: str(bk.owner) };
    const tiers = arr(q.tiers, 10).map((t) => ({ to: obj(t).to == null ? null : int(t.to, 1, 1e6, null), price: int(obj(t).price, 0, 1e5, 0) }));
    st.set = { unit: one(q.unit, UNITS), elec: elec(obj(q.elec)), water: water(obj(q.water)), tiers: tiers.length ? tiers : d.tiers, homes: int(q.homes, 1, 200, 1), vat: int(q.vat, 0, 50, d.vat) };
    s.rooms.forEach((r) => { r = obj(r); if (!okId(r.id) || seen.has(r.id)) throw new Error('Danh sách phòng trong file bị hỏng. Hãy thử một bản sao lưu khác.'); seen.add(r.id); st.rooms.push(Object.assign({ id: r.id }, base(r))); });
    Object.keys(s.months).filter(isMonth).sort().slice(-240).forEach((ym) => {
      const m = obj(s.months[ym]), dim = daysIn(ym), rooms = {};
      Object.keys(obj(m.rooms)).filter(okId).slice(0, 80).forEach((id) => { const r = obj(m.rooms[id]), from = int(r.from, 1, dim, 1);
        rooms[id] = Object.assign(base(r), { from, to: int(r.to, from, dim, dim), proFees: r.proFees !== false, e: reading(obj(r.e)), w: reading(obj(r.w)), extras: arr(r.extras, 20).map((x) => ({ name: str(obj(x).name, 60), amount: int(obj(x).amount, -MAX_MONEY, MAX_MONEY, 0) })), pays: arr(r.pays, 100).map((p) => ({ amount: int(obj(p).amount, 0, MAX_MONEY, 0), at: /^\d{4}-\d\d-\d\d$/.test(obj(p).at) ? p.at : '' })).filter((p) => p.amount) }); });
      st.months[ym] = { elec: Object.assign(elec(obj(m.elec)), bill(obj(m.elec)), { est: obj(m.elec).est === true }), water: Object.assign(water(obj(m.water)), bill(obj(m.water))), unit: one(m.unit, UNITS), rooms };
    });
    return st;
  }

  /** Gói nhiều file nhị phân vào một .zip không nén. files: [[tên, Uint8Array]] */
  function zipFiles(files, crc32) {
    const te = new TextEncoder(), parts = [], dir = []; let at = 0;
    const rec = (sig, len, f) => { const u = new Uint8Array(len), v = new DataView(u.buffer); v.setUint32(0, sig, true); f(v); return u; };
    for (const [name, data] of files) { const n = te.encode(name), c = crc32(data);
      const common = (v, o) => { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 8, 0x21, true); v.setUint32(o + 10, c, true); v.setUint32(o + 14, data.length, true); v.setUint32(o + 18, data.length, true); v.setUint16(o + 22, n.length, true); }, off = at;
      parts.push(rec(0x04034b50, 30, (v) => common(v, 4)), n, data); dir.push(rec(0x02014b50, 46, (v) => { v.setUint16(4, 20, true); common(v, 6); v.setUint32(42, off, true); }), n); at += 30 + n.length + data.length; }
    const size = dir.reduce((a, d) => a + d.length, 0); parts.push(...dir, rec(0x06054b50, 22, (v) => { v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, size, true); v.setUint32(16, at, true); }));
    const out = new Uint8Array(at + size + 22); let o = 0; parts.forEach((p) => { out.set(p, o); o += p.length; }); return out;
  }

  /* ---------- Dữ liệu mẫu (bịa ra, không phải người thật) ---------- */
  function sampleState(ym) {
    const s = emptyState(); s.sample = true; s.house = 'Nhà trọ Hoa Giấy'; s.bank = { bin: '970436', account: '0000000000', owner: 'CHU NHA MAU' };
    s.set.elec = { mode: 'invoice', price: 2700, common: 'landlord' }; s.set.water = { mode: 'm3', price: 18000, perPerson: 80000, by: 'use', common: 'landlord' }; s.set.homes = 5;
    //        tên, người thuê, người, giá, xe, điện cũ, mỗi tháng dùng, nước cũ, mỗi tháng dùng, trả tháng này
    const R = [['P101', 'Minh', 2, 2800000, 2, 3120, [96, 88, 91, 87], 210, [8, 7, 8, 7], 'all'], ['P102', 'Lan', 1, 2500000, 1, 1874, [54, 61, 52, 58], 131, [4, 4, 5, 4], 'all'], ['P103', 'Tuấn', 2, 2800000, 1, 2415, [102, 97, 110, 104], 188, [7, 8, 7, 9], ''],
      ['P201', 'Hạnh', 3, 3200000, 2, 4096, [143, 151, 138, 146], 302, [11, 12, 11, 12], 'all'], ['P202', 'Khoa', 1, 2600000, 1, 987, [47, 44, 51, 49], 96, [3, 4, 3, 4], 'half'], ['P203', 'Vy', 2, 2900000, 1, 2230, [89, 93, 85, 92], 174, [7, 6, 7, 7], 'owe'],
      ['P301', 'Phúc', 2, 2900000, 2, 1650, [77, 82, 79, 81], 143, [6, 6, 7, 6], 'all'], ['P302', '', 1, 2600000, 0, 1402, [0, 0, 0, 0], 88, [0, 0, 0, 0], 'none'], ['P303', 'Thảo', 2, 2900000, 1, 2788, [94, 90, 99, null], 201, [7, 7, 6, null], ''],
      ['P401', 'Sơn', 2, 3000000, 1, 3344, [118, 109, 121, null], 233, [8, 9, 8, null], ''], ['P402', 'Ngọc', 1, 2700000, 1, 1217, [58, 63, 55, null], 104, [4, 4, 4, null], '']];
    s.rooms = R.map((r, i) => ({ id: 's' + (i + 1), name: r[0], tenant: r[1], people: r[2], vacant: !r[1], rent: r[3], fees: [{ name: 'Wifi', amount: 80000, qty: 1 }, { name: 'Rác', amount: 25000, qty: 1 }, { name: 'Gửi xe', amount: 100000, qty: r[4] }] }));
    const e = R.map((r) => r[5]), w = R.map((r) => r[7]);
    for (let k = 0; k < 4; k++) {
      const at = shift(ym, k - 3), m = openMonth(s, at); let sum = 0;
      R.forEach((r, i) => { const en = m.rooms['s' + (i + 1)]; if (k === 0) { en.e.base = e[i]; en.w.base = w[i]; } if (r[6][k] == null) return; e[i] += r[6][k]; w[i] += r[8][k]; sum += r[6][k]; en.e.now = e[i]; en.w.now = w[i]; });
      m.elec.used = k === 3 ? 926 : sum + 38 + k * 3; m.elec.total = estimateInvoice(m.elec.used, s.set.tiers, s.set.homes, 8).total;
      const res = compute(s)[at];
      res.rows.forEach((row, i) => { if (!row.ready) return; const how = R[i][9], pay = (n) => row.entry.pays.push({ amount: n, at: at + '-05' });
        if (k < 3) { if (how === 'owe' && k === 2) pay(row.due - 500000); else pay(row.due); } else if (how === 'all') pay(row.due); else if (how === 'half') pay(2000000); });
    }
    return s;
  }

  return { MAX_ROOMS, UNITS, TIERS, STATUS, num, money, parseMoney, parseReading, isMonth, shift, daysIn, monthOf, monthLabel, months, lastMonth, splitExact, splitInvoice, estimateInvoice, rollSize, usage, checkReading, defaults, emptyState, makeRoom, openMonth, patchRoom, addRoom, removeRoom, patchSet, buildRooms, prorate, compute, memoOf, billOf, messageOf, roomTitle, statusText, monthTable, historyOf, floorsOf, countBikes, backup, restore, zipFiles, sampleState };
});
