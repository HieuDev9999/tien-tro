/* billimage.js: vẽ phiếu báo tiền phòng lên canvas (rộng 1080 px). MIT. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(require('./core.js'), require('./lib/vietqr.js')); else root.TienTroBillImage = make(root.TienTroCore, root.VietQR); })(typeof self !== 'undefined' ? self : this, function (C, VietQR) {
  'use strict';
  const W = 1080, P = 72, FONT = 'Lexend, "Be Vietnam Pro", system-ui, sans-serif', INK = '#12303a', SOFT = '#4a636b', LINE = '#d3dfdd';
  /** Vẽ phiếu; trả về chiều cao. dry = true chỉ đo, không vẽ. */
  function paint(ctx, bill, dry) {
    const font = (px, w) => { ctx.font = `${w || 400} ${px}px ${FONT}`; };
    const rect = (x, y, w, h, c) => { if (dry) return; ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    const text = (s, x, y, c, right) => { if (dry) return; ctx.fillStyle = c; ctx.textAlign = right ? 'right' : 'left'; ctx.fillText(s, x, y); };
    const wrap = (s, max) => { const out = []; let cur = ''; for (let w of String(s).split(/\s+/)) { while (ctx.measureText(w).width > max && w.length > 1) { let n = w.length - 1; while (n > 1 && ctx.measureText(w.slice(0, n)).width > max) n--; if (cur) { out.push(cur); cur = ''; } out.push(w.slice(0, n)); w = w.slice(n); } const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > max && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; };
    if (!dry) ctx.textBaseline = 'alphabetic';
    // Đầu phiếu: trời chập tối và một ô cửa sổ
    font(66, 600); const title = wrap('Tiền ' + C.roomTitle(bill.name), W - P * 2 - 260).slice(0, 3); font(34); const sub = wrap(`Tháng ${bill.month}${bill.tenant ? ', ' + bill.tenant : ''}`, W - P * 2 - 260).slice(0, 2), who = wrap(bill.house || 'Phiếu báo tiền phòng', W - P * 2 - 260).slice(0, 2);
    const headH = Math.max(300, 76 + who.length * 44 + title.length * 82 + sub.length * 46 + 44);
    rect(0, 0, W, headH, '#17404f'); rect(0, headH - 12, W, 12, '#dab866'); let y = 92;
    font(32); who.forEach((l) => { text(l, P, y, '#cfe3e4'); y += 44; }); y += 30; font(66, 600); title.forEach((l) => { text(l, P, y, '#ffffff'); y += 82; }); y -= 22; font(34); sub.forEach((l) => { text(l, P, y, '#ffe7a8'); y += 46; });
    const lit = bill.ready && bill.left <= 0, wx = W - P - 206, wy = 66; rect(wx + 34, wy - 8, 138, 176, '#f8ebc4'); rect(wx + 42, wy, 122, 160, lit ? '#ffd76f' : '#b97a2c'); rect(wx, wy, 34, 168, '#2c674d'); rect(wx + 172, wy, 34, 168, '#2c674d');
    for (let i = 0; i < 12; i++) { rect(wx + 6, wy + 10 + i * 13, 22, 4, '#3f8263'); rect(wx + 178, wy + 10 + i * 13, 22, 4, '#3f8263'); } for (let i = 1; i < 5; i++) rect(wx + 42 + i * 24.4 - 2, wy, 4, 160, '#f8ebc4'); rect(wx + 42, wy + 78, 122, 4, '#f8ebc4');
    // Từng khoản
    y = headH + 34;
    bill.items.forEach((it) => {
      font(36, 500); const label = wrap(it.label, 540); font(28); const note = it.note ? wrap(it.note, W - P * 2) : [], h = 58 + (label.length - 1) * 44 + note.length * 38 + 26;
      font(36, 500); label.forEach((l, i) => text(l, P, y + 46 + i * 44, INK)); text(C.money(it.amount), W - P, y + 46, INK, true); font(28); note.forEach((l, i) => text(l, P, y + 46 + (label.length - 1) * 44 + 42 + i * 38, SOFT)); y += h; rect(P, y, W - P * 2, 2, LINE);
    });
    const big = (label, n, c) => { font(38, 500); text(label, P, y + 84, INK); font(60, 700); text(C.money(n), W - P, y + 88, c || INK, true); y += 116; };
    const small = (label, n) => { font(34); text(label, P, y + 48, SOFT); text(C.money(n), W - P, y + 48, SOFT, true); y += 56; };
    if (bill.paid) { y += 14; small('Tổng cộng', bill.due); small('Đã trả', bill.paid); big(bill.left < 0 ? 'Dư, trừ tháng sau' : 'Còn phải trả', Math.abs(bill.left), bill.left > 0 ? '#a32416' : '#1b5e41'); } else big('Tổng cộng', bill.due);
    if (bill.note || bill.est) { font(27); wrap(bill.note + (bill.est ? ' Tiền điện đang tạm tính, sẽ sửa khi có hóa đơn.' : ''), W - P * 2).forEach((l) => { text(l, P, y + 30, SOFT); y += 38; }); y += 14; }
    y += 26;
    if (bill.qr) {
      const q = 440, tx = P + q + 44, tw = W - tx - P; rect(0, y, W, q + 88, '#e6efed'); if (!dry) VietQR.draw(ctx, bill.qr, P, y + 44, q, { level: 'M' }); let ty = y + 88;
      const put = (l, v) => { font(27); text(l, tx, ty, SOFT); ty += 42; font(35, 600); wrap(v, tw).slice(0, 2).forEach((s) => { text(s, tx, ty, INK); ty += 44; }); ty += 14; };
      put('Quét mã để trả', C.money(bill.left)); put(bill.bank, bill.account); if (bill.owner) put('Chủ tài khoản', bill.owner); put('Nội dung', bill.memo);
      if (bill.sample && !dry) { ctx.save(); ctx.translate(P + q / 2, y + 44 + q / 2); ctx.rotate(-0.32); ctx.fillStyle = '#cf3324'; ctx.fillRect(-170, -84, 340, 146); ctx.fillStyle = '#ffffff'; ctx.font = `700 84px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('MẪU', 0, 32); ctx.restore(); }
      y += q + 88;
    } else if (bill.ready && bill.left <= 0) { rect(0, y, W, 130, '#dcefe4'); font(42, 600); text('Đã trả đủ. Cảm ơn bạn.', P, y + 80, '#1b5e41'); y += 130; }
    font(25); wrap('Số liệu do chủ nhà nhập. Nếu thấy lệch, bạn hãy đối chiếu lại số trên đồng hồ và hóa đơn.', W - P * 2).forEach((l) => { text(l, P, y + 52, SOFT); y += 36; });
    return Math.ceil(y + 56);
  }
  /** makeCanvas() trả canvas; kết quả là canvas đã vẽ, hoặc null nếu trình duyệt không vẽ được. */
  function render(makeCanvas, bill) {
    const c = makeCanvas(); c.width = W; c.height = 100; let ctx = c.getContext && c.getContext('2d'); if (!ctx) return null;
    const h = paint(ctx, bill, true); c.height = h; ctx = c.getContext('2d'); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, h); paint(ctx, bill, false); return c;
  }
  return { W, paint, render };
});
