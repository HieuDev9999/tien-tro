'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), C = require('../core.js'), X = require('../lib/xlsx-lite.js'), Bill = require('../billimage.js'), Art = require('../art.js'), VietQR = require('../lib/vietqr.js'), jsQR = require('jsqr');
const rnd = (() => { let s = 20261225; return (n) => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return Math.floor((s / 4294967296) * n); }; })(), sum = (a) => a.reduce((x, y) => x + y, 0);
/** Nhà nhỏ: mỗi phòng [điện cũ, điện mới, nước cũ, nước mới] */
function make(rows, o) {
  const s = C.emptyState(), q = Object.assign({ total: 1000000, used: 0 }, o); s.house = 'Nhà thử'; s.bank = { bin: '970436', account: '1234567890', owner: 'NGUYEN THU' };
  Object.assign(s.set.elec, { mode: q.mode || 'invoice', price: q.price || 0, common: q.common || 'landlord' }); Object.assign(s.set.water, { mode: 'm3', price: 15000 }, q.water); s.set.unit = q.unit || 1;
  s.rooms = rows.map((r, i) => C.makeRoom({ id: 'r' + i, name: 'P10' + (i + 1), rent: 2000000, people: i + 1, fees: [{ name: 'Gửi xe', amount: 100000, qty: 2 }] })); const m = C.openMonth(s, '2026-12'); m.elec.total = q.total; m.elec.used = q.used || null;
  rows.forEach((r, i) => { const e = m.rooms['r' + i]; e.e = { base: r[0], now: r[1] }; e.w = { base: r[2], now: r[3] }; }); return s;
}
const at = (s, ym) => C.compute(s)[ym || '2026-12'];

test('chia hóa đơn: 6000 ca ngẫu nhiên, tổng không vượt, không âm, sát mức cho phép', () => {
  for (let k = 0; k < 6000; k++) {
    const n = 1 + rnd(40), w = Array.from({ length: n }, () => (rnd(6) ? rnd(400) : 0)), total = rnd(k % 3 ? 2e7 : 5000), unit = [1, 100, 1000][k % 3], S = sum(w), extra = rnd(3) ? 0 : rnd(300);
    const out = C.splitExact(total, w, S + extra, unit); assert.ok(out.every((x) => Number.isInteger(x) && x >= 0 && x % unit === 0)); assert.ok(sum(out) <= total);
    if (S && !extra) assert.equal(sum(out), Math.floor(total / unit) * unit, 'chia hết phần chia được'); out.forEach((x, i) => { if (!w[i]) assert.equal(x, 0); });
  }
});
test('hóa đơn cả nhà: 6000 ca với bốn cách chia điện chung, kể cả số phòng cộng lại lớn hơn hóa đơn', () => {
  for (let k = 0; k < 6000; k++) {
    const rooms = Array.from({ length: 1 + rnd(40) }, () => ({ used: rnd(300), people: rnd(5), days: 1 + rnd(31) })), S = sum(rooms.map((r) => r.used)), o = { total: rnd(3e7), used: rnd(4) ? Math.max(0, S + rnd(200) - 60) : 0, other: rnd(3) ? 0 : rnd(50), rooms, common: ['landlord', 'use', 'room', 'people'][k % 4], unit: [1, 100, 1000][rnd(3)] };
    const r = C.splitInvoice(o); assert.ok(r.amounts.every((x) => Number.isInteger(x) && x >= 0), JSON.stringify(o)); assert.equal(r.sum, sum(r.amounts)); assert.ok(r.sum <= o.total, `${r.sum} > ${o.total}`); assert.equal(r.sum + r.owner, o.total);
  }
});
test('hai phòng dùng như nhau thì trả lệch nhau tối đa một đơn vị làm tròn', () => { const a = C.splitExact(1000, [1, 1, 1], null, 1); assert.deepEqual(a, [334, 333, 333]); assert.deepEqual(C.splitExact(100000, [1, 1, 1], null, 1000), [34000, 33000, 33000]); });
test('chủ nhà trả điện chung: khách chỉ trả theo số trên đồng hồ của mình', () => { const r = C.splitInvoice({ total: 2000000, used: 1000, rooms: [{ used: 300, people: 1, days: 31 }, { used: 500, people: 1, days: 31 }] }); assert.deepEqual(r.amounts, [600000, 1000000]); assert.equal(r.owner, 400000); assert.equal(r.shared, 200); });
test('chia điện chung theo phòng và theo người', () => {
  const rooms = [{ used: 300, people: 1, days: 30 }, { used: 500, people: 3, days: 30 }]; assert.deepEqual(C.splitInvoice({ total: 2000000, used: 1000, rooms, common: 'room' }).amounts, [800000, 1200000]); assert.deepEqual(C.splitInvoice({ total: 2000000, used: 1000, rooms, common: 'people' }).amounts, [700000, 1300000]);
});
test('điện của phòng trống và phần trước khi khách vào không đổ sang phòng khác', () => {
  const s = make([[0, 300, 0, 1], [0, 500, 0, 1], [0, 100, 0, 1]], { total: 2000000, used: 1000, common: 'room' }); s.months['2026-12'].rooms.r2.vacant = true; const r = at(s);
  assert.equal(r.elec.other, 100); assert.equal(r.elec.shared, 100); assert.deepEqual(r.rows.slice(0, 2).map((x) => x.items.find((i) => i.key === 'e').amount), [700000, 1100000]);
});
test('chế độ chủ nhà trả: phiếu có ngay khi phòng đã ghi, phòng khác ghi sau không làm đổi tiền', () => {
  const s = make([[0, 100, 0, 1], [0, 200, 0, 1]], { total: 900000, used: 400 }), e = s.months['2026-12'].rooms.r1.e; e.now = null; const a = at(s); assert.equal(a.rows[0].ready, true); assert.equal(a.rows[1].status, 'unread'); e.now = 200; const b = at(s); assert.equal(b.rows[0].due, a.rows[0].due);
});
test('chưa có hóa đơn hoặc chưa ghi đủ thì không ra phiếu sai', () => { const s = make([[0, 100, 0, 1], [0, 200, 0, 1]], { total: 900000 }); s.months['2026-12'].rooms.r1.e.now = null; assert.equal(at(s).rows[0].status, 'read'); s.months['2026-12'].rooms.r1.e.now = 50; assert.equal(at(s).elec.sum, 900000); s.months['2026-12'].elec.total = null; assert.equal(at(s).rows[0].status, 'read'); });
test('giá do chủ nhà đặt: báo đúng số tiền thu vượt hóa đơn', () => { const s = make([[0, 100, 0, 1], [0, 200, 0, 1]], { mode: 'price', price: 4000, total: 750000 }); assert.equal(at(s).elec.sum, 1200000); assert.equal(at(s).elec.over, 450000); s.months['2026-12'].elec.price = 2000; assert.equal(at(s).elec.over, 0); });
test('các khoản trong phiếu cộng lại đúng bằng tổng, ở mọi kiểu tính nước', () => {
  for (const water of [{ mode: 'm3', price: 18000 }, { mode: 'person', perPerson: 70000 }, { mode: 'invoice', by: 'use' }, { mode: 'invoice', by: 'people' }]) for (let k = 0; k < 100; k++) {
    const s = make(Array.from({ length: 6 }, () => { const a = rnd(9000), b = rnd(900); return [a, a + rnd(250), b, b + rnd(20)]; }), { total: 1 + rnd(5e6), unit: [1, 100, 1000][k % 3], common: ['landlord', 'use', 'room', 'people'][k % 4], water }); s.months['2026-12'].water.total = 640001; Object.values(s.months['2026-12'].rooms).forEach((r) => { r.from = 1 + rnd(15); r.to = 16 + rnd(16); Object.assign(r.e, { ok: r.e.now }); });
    const r = at(s); assert.ok(r.rows.every((x) => x.ready)); r.rows.forEach((x) => { const b = C.billOf(s, r, x.id); assert.equal(sum(b.items.map((i) => i.amount)), b.due); }); assert.ok(r.elec.sum <= r.elec.total); if (water.mode === 'invoice') assert.ok(r.water.sum <= 640001); assert.equal(sum(r.rows.map((x) => x.due)), r.due);
  }
});
test('vào giữa tháng: tiền phòng và phí tính theo ngày, điện theo đồng hồ', () => { const s = make([[0, 100, 0, 2]], { total: 200000, used: 100 }), en = s.months['2026-12'].rooms.r0; en.from = 16; let r = at(s).rows[0]; assert.equal(r.days, 16); assert.equal(r.items[0].amount, Math.floor((2000000 * 16) / 31)); assert.equal(r.items[1].amount, 200000); assert.equal(r.items[3].amount, Math.floor((200000 * 16) / 31)); en.proFees = false; r = at(s).rows[0]; assert.equal(r.items[3].amount, 200000); });
test('đồng hồ: nhỏ hơn tháng trước, thay mới, hết vòng, tăng vọt', () => {
  assert.equal(C.checkReading('e', 500, { now: 480 }, 90).kind, 'lower'); assert.equal(C.usage(500, { now: 30, how: 'swap', end: 560, start: 5 }), 85); assert.equal(C.checkReading('e', 500, { now: 30, how: 'swap', end: 490 }, 90).valid, false); assert.equal(C.checkReading('e', 500, { now: 30, how: 'swap' }, 90).valid, false);
  assert.equal(C.usage(99950, { now: 30, how: 'roll' }), 80); assert.equal(C.usage(9950, { now: 30, how: 'roll' }), 90080); assert.equal(C.checkReading('e', 9950, { now: 30, how: 'roll' }, 90).kind, 'jump');
  const j = C.checkReading('e', 1000, { now: 1400 }, 90); assert.equal(j.kind, 'jump'); assert.equal(j.valid, false); assert.equal(C.checkReading('e', 1000, { now: 1400, ok: 1400 }, 90).valid, true); assert.equal(C.checkReading('e', 1000, { now: 1500, ok: 1400 }, 90).valid, false); assert.equal(C.checkReading('e', 1000, { now: 1000 }, 90).kind, 'zero'); assert.equal(C.checkReading('w', 10, { now: 14 }, 3).kind, 'ok');
});
test('nợ và tiền dư chuyển sang tháng sau, sửa tháng cũ thì tháng sau đổi theo', () => {
  const s = make([[0, 100, 0, 2]], { total: 200000, used: 100 }), m1 = s.months['2026-12']; const due = at(s).rows[0].due; m1.rooms.r0.pays.push({ amount: due - 300000, at: '2026-12-31' }); const m2 = C.openMonth(s, '2027-01');
  assert.equal(at(s, '2027-01').rows[0].carry, 300000); assert.equal(at(s, '2027-01').rows[0].debt, true); assert.equal(at(s, '2027-01').rows[0].e.old, 100); m1.rooms.r0.pays.push({ amount: 350000, at: '' }); assert.equal(at(s, '2027-01').rows[0].carry, -50000);
  m2.elec.total = 220000; m2.elec.used = 110; m2.rooms.r0.e.now = 200; m2.rooms.r0.w.now = 4; const b = C.billOf(s, at(s, '2027-01'), 'r0'); assert.equal(b.items.at(-1).amount, -50000); assert.equal(sum(b.items.map((i) => i.amount)), b.due);
});
test('sửa giá phòng không làm đổi tháng cũ', () => { const s = make([[0, 100, 0, 2]], { total: 200000, used: 100 }), a = at(s).rows[0].due; C.openMonth(s, '2027-01'); C.patchRoom(s, 'r0', { rent: 9000000 }); C.patchSet(s, 'water', { price: 99000 }); assert.equal(at(s).rows[0].due, a); assert.equal(s.months['2027-01'].rooms.r0.rent, 9000000); });
test('ước tính theo bậc: đúng phép nhân, sửa được, nhân theo số hộ', () => {
  assert.equal(C.estimateInvoice(250, C.TIERS, 1, 0).total, 100 * 1901 + 100 * 2289 + 50 * 2894); assert.equal(C.estimateInvoice(250, C.TIERS, 3, 0).total, 250 * 1901); assert.equal(C.estimateInvoice(1000, C.TIERS, 1, 8).net, 100 * 1901 + 100 * 2289 + 200 * 2894 + 300 * 3456 + 300 * 3844); assert.equal(C.estimateInvoice(100, [{ to: null, price: 1000 }], 1, 10).total, 110000);
});
test('đọc số tiền và số đồng hồ người ta hay gõ', () => { for (const [a, b] of [['2.800.000', 2800000], ['2tr8', 2800000], ['2tr85', 2850000], ['2,8tr', 2800000], ['850k', 850000], ['2.800.000 đ', 2800000], ['0', 0], ['abc', null], ['2.80', null], ['-5000', null], ['99999999999999', null], ['', null]]) assert.equal(C.parseMoney(a), b, a); assert.equal(C.parseMoney('-150.000', true), -150000); assert.equal(C.parseReading('1.245,6'), 1245); assert.equal(C.parseReading('abc'), null); });
test('mã QR trong ảnh phiếu quét ra đúng tài khoản, số tiền còn thiếu và nội dung', () => {
  const s = make([[0, 100, 0, 2]], { total: 200000, used: 100 }); s.months['2026-12'].rooms.r0.pays.push({ amount: 1000000, at: '' }); const b = C.billOf(s, at(s), 'r0'); assert.equal(b.memo, 'P101 T12 2026'); assert.equal(b.left, b.due - 1000000);
  let c; const make1 = () => (c = { width: 0, height: 0, ctx: null, getContext() { const W = this.width, H = this.height; if (this.ctx && this.ctx.H === H) return this.ctx; const px = new Uint8ClampedArray(W * H * 4).fill(255); return (this.ctx = { H, px, font: '', measureText: (t) => ({ width: t.length * 18 }), fillText() {}, save() {}, restore() {}, translate() {}, rotate() {}, fillRect(x, y, w, h) { const v = this.fillStyle === '#000' ? 0 : 255; for (let j = Math.max(0, Math.round(y)); j < Math.min(H, y + h); j++) for (let i = Math.max(0, Math.round(x)); i < Math.min(W, x + w); i++) px.fill(v, (j * W + i) * 4, (j * W + i) * 4 + 3); } }); } });
  Bill.render(make1, b); const got = jsQR(c.ctx.px, c.width, c.height); assert.ok(got, 'không quét được'); assert.equal(got.data, b.qr); assert.match(got.data, new RegExp(`54${String(String(b.left).length).padStart(2, '0')}${b.left}5802VN`)); assert.match(got.data, /1234567890/); assert.match(got.data, /P101 T12 2026/); assert.equal(got.data.slice(-4), VietQR.crc16(got.data.slice(0, -4)));
});
test('tin nhắn đủ từng khoản, tổng, tài khoản; dữ liệu mẫu có cảnh báo', () => { const s = C.sampleState('2026-12'), b = C.billOf(s, at(s), 's6'), t = C.messageOf(b); assert.match(t, /tiền phòng P203 tháng 12\/2026/); assert.match(t, /Nợ tháng trước: 500\.000 đ/); assert.match(t, /Tổng cộng: 3\.937\.618 đ/); assert.match(t, /0000000000/); assert.match(t, /Dữ liệu mẫu, đừng chuyển tiền/); assert.equal(b.sample, true); });
test('sao lưu rồi khôi phục giữ nguyên mọi con số; file rác bị từ chối bằng lời dễ hiểu', () => {
  const s = C.sampleState('2026-12'), t = C.restore(C.backup(s)); assert.deepEqual(JSON.parse(JSON.stringify(t)), JSON.parse(JSON.stringify(s))); assert.equal(at(t).left, at(s).left);
  for (const bad of ['', '{', '[]', 'null', '{"rooms":3}', '{"rooms":[{"id":"__proto__"}],"months":{}}', '{"rooms":[{"id":"constructor"}],"months":{}}']) assert.throws(() => C.restore(bad), /File|file/); const odd = C.restore('{"rooms":[{"id":"a","rent":"9","people":-4,"fees":7}],"months":{"2026-13":{},"2026-05":{"rooms":{"a":{"from":99,"pays":[{"amount":-5}]}}}}}'); assert.deepEqual(Object.keys(odd.months), ['2026-05']); assert.equal(odd.rooms[0].rent, 0); C.compute(odd);
});
test('sổ Excel đọc lại được, dòng cộng khớp', async () => { const s = C.sampleState('2026-12'), r = at(s), t = C.monthTable(r), back = await X.readXlsx(X.writeXlsx(t, 'Tháng 12')); assert.equal(back.length, r.rows.length + 2); assert.equal(back[0][0], 'Phòng'); assert.equal(back.at(-1)[17], String(r.paid)); assert.equal(back.at(-1)[18], String(r.left)); });
test('nhà vẽ đúng số phòng, từ 1 đến 40, theo tầng trong tên', () => {
  for (let n = 1; n <= 40; n++) { const f = C.floorsOf(Array.from({ length: n }, (_, i) => ({ name: 'Phòng ' + (i + 1) }))); assert.equal(sum(f.floors.map((x) => x.rooms.length)), n); assert.ok(f.cols <= 4); } const g = C.floorsOf(['P201', 'P101', 'P102', 'P302'].map((name) => ({ name }))); assert.deepEqual(g.floors.map((x) => x.no + ':' + x.rooms.length), ['1:2', '2:1', '3:1']);
  for (const st of ['vacant', 'unread', 'read', 'billed', 'paid']) { const v = Art.bay(3, st, true); assert.ok(!/NaN|undefined/.test(v)); assert.equal(/a-lit/.test(v), st === 'paid'); assert.match(v, /a-note/); } for (let c = 1; c <= 4; c++) assert.ok(!/NaN|undefined/.test(Art.roof(c, 1, c - 1) + Art.ground(c, 60, 40) + Art.gap(c, true, 2) + Art.gap(c, false, 2)));
});
test('file zip có đúng tên và mã kiểm tra', () => { const z = Buffer.from(C.zipFiles([['a.png', new Uint8Array([1, 2, 3])], ['phòng.png', new Uint8Array(9)]], X.crc32)); assert.equal(z.readUInt32LE(0), 0x04034b50); assert.equal(z.readUInt32LE(14), X.crc32(new Uint8Array([1, 2, 3]))); assert.equal(z.readUInt16LE(z.length - 12), 2); assert.ok(z.includes('phòng.png')); });
test('tháng: nối năm, số ngày', () => { assert.equal(C.shift('2026-12', 1), '2027-01'); assert.equal(C.shift('2027-01', -1), '2026-12'); assert.equal(C.daysIn('2028-02'), 29); assert.equal(C.daysIn('2026-02'), 28); });
test('40 phòng, 5 năm sổ sách vẫn tính nhanh', () => { const s = C.emptyState(); s.rooms = C.buildRooms(10, 4, { rent: 2000000, fees: [] }); let ym = '2022-01'; for (let k = 0; k < 60; k++, ym = C.shift(ym, 1)) { const m = C.openMonth(s, ym); m.elec.total = 9000000; m.elec.used = 4000; Object.values(m.rooms).forEach((r) => { if (!k) { r.e.base = 0; r.w.base = 0; } r.e.now = (k + 1) * 90; r.w.now = (k + 1) * 5; }); } const t = Date.now(); C.compute(s); assert.ok(Date.now() - t < 400); });
