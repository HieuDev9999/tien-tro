/* vietqr.js: tạo nội dung và ảnh mã VietQR ngay trên máy, không gọi mạng.
   Chuẩn: EMVCo QR + NAPAS 247 (QRIBFTTA). MIT. Cần qrcode-generator.js nạp trước khi vẽ. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./qrcode-generator.js'));
  else root.VietQR = make(root.qrcode);
})(typeof self !== 'undefined' ? self : this, function (qrcode) {
  'use strict';
  const BANKS = [["970425","AB Bank"],["970416","ACB"],["970405","Agribank"],["970409","BacA Bank"],["970438","BaoViet Bank"],["970418","BIDV"],["970454","BVBank"],["546034","CAKE by VPBank"],["970446","Co-op Bank"],["970431","Eximbank"],["970437","HDBank"],["668888","Kasikornbank"],["970452","KienlongBank"],["963369","Liobank"],["970449","LPBank"],["970422","MB Bank"],["970414","MBV"],["970426","MSB"],["970428","Nam A Bank"],["970419","NCB Bank"],["970448","OCB Bank"],["970430","PG Bank"],["970412","PVcomBank"],["970403","Sacombank"],["970400","SaigonBank"],["970429","SCB"],["970440","SeABank"],["970443","SHB"],["970424","Shinhan Bank"],["970407","Techcombank"],["963388","Timo"],["970423","TPBank"],["546035","Ubank by VPBank"],["970441","VIB"],["970427","VietABank"],["970433","VietBank"],["970436","Vietcombank"],["970415","VietinBank"],["970406","Vikki Bank"],["970432","VPBank"]];
  const tlv = (id, v) => id + String(v.length).padStart(2, '0') + v;
  function crc16(s) {
    let c = 0xffff;
    for (let i = 0; i < s.length; i++) {
      c ^= s.charCodeAt(i) << 8;
      for (let k = 0; k < 8; k++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff;
    }
    return c.toString(16).toUpperCase().padStart(4, '0');
  }
  // Nội dung chuyển khoản: bỏ dấu, chỉ giữ ký tự ngân hàng nào cũng nhận, tối đa 50 ký tự.
  function cleanMemo(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
      .replace(/[^A-Za-z0-9 .\-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 50).trim();
  }
  /** payload({bin, account, amount, memo}) -> chuỗi để đưa vào mã QR. Ném lỗi tiếng Việt khi thiếu hoặc sai. */
  function payload(o) {
    const bin = String(o.bin || '').trim(), acc = String(o.account || '').replace(/\s/g, '');
    if (!/^\d{6}$/.test(bin)) throw new Error('Chưa chọn ngân hàng');
    if (!/^[A-Za-z0-9]{4,19}$/.test(acc)) throw new Error('Số tài khoản cần 4 đến 19 chữ số hoặc chữ cái');
    const amt = o.amount == null || o.amount === '' ? 0 : Number(o.amount);
    if (!Number.isFinite(amt) || amt < 0 || !Number.isInteger(amt)) throw new Error('Số tiền phải là số nguyên, không âm');
    if (String(amt).length > 13) throw new Error('Số tiền quá lớn');
    const memo = cleanMemo(o.memo);
    let s = tlv('00', '01') + tlv('01', amt ? '12' : '11');
    s += tlv('38', tlv('00', 'A000000727') + tlv('01', tlv('00', bin) + tlv('01', acc)) + tlv('02', 'QRIBFTTA'));
    s += tlv('53', '704');
    if (amt) s += tlv('54', String(amt));
    s += tlv('58', 'VN');
    if (memo) s += tlv('62', tlv('08', memo));
    s += '6304';
    return s + crc16(s);
  }
  /** Ma trận true/false của mã QR cho một chuỗi bất kỳ (UTF-8). */
  function matrix(text, level) {
    const q = qrcode(0, level || 'M');
    q.addData(unescape(encodeURIComponent(text)), 'Byte'); q.make();
    const n = q.getModuleCount(), m = [];
    for (let r = 0; r < n; r++) { m.push([]); for (let c = 0; c < n; c++) m[r].push(q.isDark(r, c)); }
    return m;
  }
  /** SVG nét, có viền trắng 4 ô đúng chuẩn. opts: {level, dark, light, title} */
  function svg(text, opts) {
    const o = opts || {}, m = matrix(text, o.level), n = m.length, q = 4, esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    let d = '';
    m.forEach((row, r) => { for (let c = 0; c < n; c++) if (row[c]) { let w = 1; while (c + w < n && row[c + w]) w++; d += `M${c + q} ${r + q}h${w}v1h-${w}z`; c += w - 1; } });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + q * 2} ${n + q * 2}" shape-rendering="crispEdges" role="img" aria-label="${esc(o.title || 'Mã QR')}"><path fill="${esc(o.light || '#fff')}" d="M0 0h${n + q * 2}v${n + q * 2}H0z"/><path fill="${esc(o.dark || '#000')}" d="${d}"/></svg>`;
  }
  /** Vẽ lên canvas 2D tại (x, y) với cạnh size. */
  function draw(ctx, text, x, y, size, opts) {
    const o = opts || {}, m = matrix(text, o.level), n = m.length + 8, u = size / n;
    ctx.fillStyle = o.light || '#fff'; ctx.fillRect(x, y, size, size); ctx.fillStyle = o.dark || '#000';
    m.forEach((row, r) => row.forEach((on, c) => { if (on) { const x0 = Math.round(x + (c + 4) * u), y0 = Math.round(y + (r + 4) * u); ctx.fillRect(x0, y0, Math.round(x + (c + 5) * u) - x0, Math.round(y + (r + 5) * u) - y0); } }));
  }
  return { BANKS, payload, crc16, cleanMemo, matrix, svg, draw };
});
