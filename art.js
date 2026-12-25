/* art.js: vẽ ngôi nhà bằng SVG. Chỉ trả về chuỗi do chính file này tạo ra, không nhận chữ của người dùng. MIT. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.TienTroArt = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const BAY = 120, BAY_H = 96, STAIR = 40, ROOF_H = 74, GROUND_H = 96;
  const C = { wall: '#dab866', wallHi: '#ecd391', wallLo: '#bd994b', stain: '#d3b05d', trim: '#f8ebc4', green: '#2c674d', greenHi: '#3f8263', greenLo: '#1d4b38', rail: '#1d4a4b', slab: '#f3e3b3', dark: '#17303b', darkHi: '#27495a', lamp: '#ffd76f', lampHi: '#fff1bd', ink: '#33261a', red: '#cf3324', leaf: '#3c7a45', leafHi: '#5d9c55', pot: '#b2563a', flower: '#c43d78', flowerHi: '#e0709c' };
  const rng = (seed) => { let s = Math.imul(seed + 1, 2654435761) >>> 0; s ^= s >>> 15; s = Math.imul(s, 2246822519) >>> 0; s ^= s >>> 13; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
  const box = (x, y, w, h, f, more) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"${more ? ' ' + more : ''}/>`;
  const path = (d, f, more) => `<path d="${d}" fill="${f || 'none'}"${more ? ' ' + more : ''}/>`;
  const line = (d, c, w, more) => path(d, 'none', `stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${more ? ' ' + more : ''}`);
  const dot = (x, y, r, f, more) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${more ? ' ' + more : ''}/>`;
  const g = (inner, attrs) => `<g${attrs ? ' ' + attrs : ''}>${inner}</g>`;
  const svg = (w, h, inner, cls, par) => `<svg class="${cls || ''}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"${par ? ` preserveAspectRatio="${par}"` : ''}>${inner}</svg>`;

  function shutter(x, side) { // cánh cửa sổ mở, hơi chếch
    const a = side < 0 ? [x, 34.5, x + 11, 32, x + 11, 69, x, 71] : [x, 32, x + 11, 34.5, x + 11, 71, x, 69]; let s = path(`M${a[0]} ${a[1]}L${a[2]} ${a[3]}L${a[4]} ${a[5]}L${a[6]} ${a[7]}z`, C.green);
    for (let y = 38; y < 67; y += 3.6) s += line(`M${x + 2} ${y}h7`, C.greenHi, 1.1);
    return s + line(side < 0 ? `M${x + 0.4} 35V70.6` : `M${x + 10.6} 35V70.6`, C.greenLo, 0.9);
  }
  const closed = () => { let s = box(58, 34, 40, 33, C.green); for (let y = 37; y < 66; y += 3.4) s += line(`M60.5 ${y}h15M80.5 ${y}h15`, C.greenHi, 1.1); return s + line('M78 34v33', C.greenLo, 1.6) + dot(75.6, 52, 1, C.trim) + dot(80.4, 52, 1, C.trim); };
  const cat = (x, y, c) => g(path('M0 0C-1.6-6-.4-10.4 3-12.6 1.6-14 1.2-16 1.6-18.8L4.4-16.8h2.8L10-18.8C10.4-16 10-14 8.8-12.6 12.4-10.6 13.8-6 13 0z', c) + line('M12.4-1C17-.6 18.6-4 17-7.6', c, 2), `transform="translate(${x} ${y})"`);
  const pot = (x, y, c, l) => path(`M${x - 4.5} ${y - 7}h9l-1.4 7h-6.2z`, c) + line(`M${x} ${y - 7}C${x - 1} ${y - 13} ${x - 5} ${y - 16} ${x - 7} ${y - 17}M${x} ${y - 7}C${x} ${y - 14} ${x + 1} ${y - 18} ${x + 1} ${y - 20}M${x} ${y - 7}C${x + 2} ${y - 12} ${x + 5} ${y - 14} ${x + 8} ${y - 15}`, l, 2.6);
  function flowers(x, y, w, r, n) { let s = ''; for (let i = 0; i < n; i++) { const px = x + r() * w, py = y + r() * r() * 17; s += dot(px.toFixed(1), py.toFixed(1), (1.8 + r() * 1.6).toFixed(1), i % 3 === 0 ? C.leaf : i % 3 === 1 ? C.flower : C.flowerHi); } return s; }
  function laundry(r) {
    const cloth = ['#eef3ec', '#4f8a94', '#cf6a4e', '#8fb3a8', '#eef3ec', '#35566a']; let s = line('M46 11.5Q80 14.5 118 11.5', '#4a3a22', 0.8), x = 50;
    while (x < 104) { const c = cloth[Math.floor(r() * cloth.length)], kind = r(); if (kind < 0.55) { s += path(`M${x} 13l3-1h5l3 1 2.4 3.6-2.6 1.6V28h-9.6V18.2L${x - 1.4} 16.6z`, c); x += 16; } else { s += path(`M${x} 12.6h9l.6 14.4h-3.6l-1.4-8-1.4 8h-3.8z`, c); x += 13; } }
    return s;
  }
  function railing(w) { let s = ''; for (let x = 4; x < w; x += 8) s += line(`M${x} 76v14`, C.rail, 1.5); for (let x = 16; x < w; x += 24) s += path(`M${x} 78.4l3.4 4.6-3.4 4.6-3.4-4.6z`, C.rail); return s + box(0, 73.4, w, 2.8, C.rail) + box(0, 89, w, 1.6, C.rail); }

  /** Một ô phòng. state: vacant | unread | read | billed | paid. debt: dán giấy đỏ. */
  function bay(seed, state, debt) {
    const r = rng(seed + 11), look = Math.floor(r() * 4); let s = box(0, 0, BAY, BAY_H, C.wall);
    const sx = 40 + r() * 60; s += path(`M${sx.toFixed(1)} 72c-1 8 2 12 1 20h9c1-7-2-12-1-20z`, C.stain) + path(`M${(8 + r() * 30).toFixed(1)} 7c1 7-1 10 0 17h7c-1-7 2-10 1-17z`, C.stain);
    s += box(0, 0, BAY, 6.5, C.wallLo) + box(0, 0, 3.6, BAY_H, C.wallHi) + box(116.4, 0, 3.6, BAY_H, C.wallLo);
    s += box(12, 30, 28, 66, C.trim) + box(14.4, 32.4, 23.2, 64, C.green) + box(17.4, 36, 17.2, 23, C.greenLo); // cửa ra vào
    for (let y = 38.4; y < 58; y += 3.4) s += line(`M19 ${y}h14`, C.greenHi, 1.1);
    s += box(17.4, 63, 17.2, 24, C.greenLo) + box(19, 64.6, 14, 21, C.green) + dot(35.4, 61, 1.3, C.lamp);
    s += box(55.4, 31.4, 45.2, 38.4, C.trim) + box(58, 34, 40, 33, C.dark) + path('M58 58L82 34h9L58 67z', C.darkHi); // cửa sổ, lớp tối
    if (state === 'vacant') s += closed();
    else {
      if (state === 'read') s += g(box(58, 34, 40, 33, '#4b4a3a') + box(58, 34, 9, 33, '#3c4238') + box(89, 34, 9, 33, '#3c4238') + dot(78, 41, 2, '#b99a55'), 'class="a-dim"');
      if (state === 'billed' || state === 'paid') s += g(box(58, 34, 40, 33, '#b97a2c') + path('M58 34h13c0 12-3 22-9 33h-4zM98 34H85c0 12 3 22 9 33h4z', '#935a1c') + dot(78, 41, 3, '#f0bd5c'), 'class="a-dim"');
      if (state === 'paid') {
        s += g(box(58, 34, 40, 33, C.lamp) + `<ellipse cx="78" cy="45" rx="17" ry="12" fill="${C.lampHi}"/>` + line('M78 34v5', C.ink, 1) + path('M73 43.4q5-7.4 10 0z', C.ink) + dot(78, 44.2, 1.9, '#fff'), 'class="a-lit"');
        const sil = [cat(63, 67, C.ink), pot(66, 67, C.ink, C.ink), cat(80, 67, C.ink), path('M82 67c0-8 2.6-10.6 6-11.4a4.6 4.6 0 1 1 4 0c3 1 5 3.4 5 11.4z', C.ink)][look];
        s += g(sil, 'class="a-sil"');
      }
      s += line('M64.7 34v33M71.4 34v33M78 34v33M84.7 34v33M91.4 34v33M58 50.5h40', C.trim, 1.1, 'opacity=".85"');
    }
    if (state !== 'vacant') s += shutter(45, -1) + shutter(100, 1);
    s += box(43, 69.6, 70, 3.2, C.trim);
    if (state !== 'vacant' && look % 2 === 0) s += laundry(r);
    if (look === 1) s += box(84, 76, 26, 14, '#dfe5df') + dot(93, 83, 5, '#a9b8b4') + line('M88 83h10M93 78v10', '#dfe5df', 1) + line('M103 79v8M106 79v8', '#a9b8b4', 1);
    if (look === 2 || look === 0) s += pot(52 + r() * 10, 90, C.pot, C.leaf) + pot(70 + r() * 8, 90, '#557f86', C.leafHi);
    s += railing(BAY); if (look === 3 || r() > 0.72) s += flowers(56 + r() * 20, 71, 44, r, 34);
    s += box(0, 90.6, BAY, 5.4, C.slab);
    if (debt) s += g(box(17, 43, 18, 21, C.red) + line('M20 48.5h12M20 52.5h12M20 56.5h7', '#ffe2d8', 1.5) + box(22.4, 40.6, 7, 4.4, '#f4e4a6', 'opacity=".9"'), 'class="a-note" transform="rotate(-5 26 52)"');
    return svg(BAY, BAY_H, s, 'bay-art');
  }
  /** Khoảng tường không có phòng; tầng trên cùng thì là sân phơi. */
  function gap(n, top, seed) {
    const w = n * BAY, r = rng(seed + 3); let s = '';
    if (top) { s += line(`M8 30Q${w / 2} 38 ${w - 6} 28`, '#20343a', 1) + line(`M8 26v66M${w - 6} 24v68`, '#20343a', 2.4); const cl = ['#eef3ec', '#cf6a4e', '#8fb3a8', '#35566a']; for (let x = 18, i = 0; x < w - 34; x += 24, i++) s += path(`M${x} 33l4-1h7l4 1 3 5-3.4 2V54h-11V40l-3.4-2z`, cl[i % 4]); for (let x = 26; x < w - 10; x += 34) s += pot(x, 91, C.pot, x % 4 ? C.leaf : C.leafHi); s += box(0, 74, w, 22, C.wall) + box(0, 72, w, 4, C.trim) + flowers(w * 0.5, 72, w * 0.4, r, 30); }
    else { s += box(0, 0, w, BAY_H, C.wall) + box(0, 0, w, 6.5, C.wallLo); for (let x = 26; x + 60 < w; x += BAY) s += box(x, 28, 66, 42, C.trim) + blocks(x + 3, 31, 6, 4, 10, 9); s += box(0, 90.6, w, 5.4, C.slab); }
    return svg(w, BAY_H, s, 'gap-art');
  }
  function blocks(x, y, nx, ny, w, h) { let s = box(x, y, nx * w, ny * h, '#8a6a2e'); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) s += path(`M${x + i * w} ${y + j * h}l${w} ${h}M${x + (i + 1) * w} ${y + j * h}l${-w} ${h}`, 'none', `stroke="${C.trim}" stroke-width="1.7"`); return s + path(`M${x} ${y}h${nx * w}v${ny * h}h${-nx * w}z`, 'none', `stroke="${C.trim}" stroke-width="2"`); }
  /** Lồng cầu thang với gạch bông gió, đèn cầu thang hắt ra. */
  const stair = (h) => svg(STAIR, h, box(0, 0, STAIR, h, C.wallLo) + box(0, 0, 3, h, C.wallHi) + box(9, 28, 22, h - 44, '#d99a3c') + blocks(9, 28, 2, Math.max(1, Math.round((h - 44) / 11)), 11, (h - 44) / Math.max(1, Math.round((h - 44) / 11))) + box(0, h - 5.4, STAIR, 5.4, C.slab), 'stair-art', 'none');

  /** Mái: bồn nước inox, ăng ten, chậu cây. open: số ô trống ở tầng trên cùng, phần đó để hở làm sân phơi. */
  function roof(cols, seed, open) {
    const w = cols * BAY + STAIR, y = ROOF_H, r = rng(seed + 5), rw = (cols - (open || 0)) * BAY; let s = '';
    const tx = rw - 66; // bồn nước đặt trên giá sắt
    s += line(`M${tx + 6} ${y - 12}V${y - 26}M${tx + 46} ${y - 12}V${y - 26}M${tx} ${y - 26}h52M${tx + 6} ${y - 13}l40-12`, '#20343a', 2);
    s += `<rect x="${tx - 3}" y="${y - 52}" width="58" height="25" rx="10" fill="#b9c9cb"/>` + box(tx + 4, y - 49, 44, 4, '#eef5f4') + line(`M${tx + 12} ${y - 52}v25M${tx + 40} ${y - 52}v25`, '#8ea3a7', 1.6) + `<rect x="${tx + 20}" y="${y - 57}" width="12" height="6" rx="2" fill="#8ea3a7"/>`;
    s += path(`M${w - STAIR - 5} ${y - 41}L${w + 4} ${y - 34}V${y - 30}L${w - STAIR - 5} ${y - 37}z`, '#7d4433') + path(`M${w - STAIR} ${y - 37}L${w} ${y - 31}V${y}H${w - STAIR}z`, C.wallLo) + box(w - STAIR, y - 36, 3, 36, C.wallHi) + box(w - 28, y - 26, 16, 26, C.greenLo); // tum cầu thang
    if (rw > 100) s += line('M18 62V16M8 22h20M10 28h16M13 34h10', '#20343a', 1.8);
    const px = 34, n = Math.min(6, Math.floor((tx - px) / 17)); for (let i = 0; i < n; i++) s += pot(px + 6 + i * 17, y - 12, i % 2 ? '#557f86' : C.pot, i % 2 ? C.leafHi : C.leaf);
    s += box(0, y - 12, rw, 12, C.wall) + box(0, y - 14, rw, 4, C.trim) + flowers(rw * 0.12, y - 14, Math.min(130, rw * 0.4), r, 46);
    return svg(w, ROOF_H, s, 'roof-art');
  }
  function bike(x, y, c, flip) {
    const s = line('M9 21L17 13H28M37 21L32 6', '#22363c', 2.2) + path('M12 15q5-6 15-3l5-7 4 2 1 9-5 4-6 3h-9q-5-3-5-8z', c) + path('M8 12.4q6-3 17-1.4 0 3-4 3H11q-3 0-3-1.6z', '#1a2529') + line('M31 5.4l5-2.4', '#22363c', 1.8) + dot(35.6, 8, 1.8, C.lampHi) + [9, 37].map((cx) => dot(cx, 21, 6.2, '#15242a') + dot(cx, 21, 3.4, '#90a2a5') + dot(cx, 21, 1.2, '#15242a')).join('') + line('M20 22l-2 5', '#22363c', 1.6);
    return g(s, `transform="translate(${flip ? x + 46 : x} ${y})${flip ? ' scale(-1 1)' : ''}"`);
  }
  /** Tầng trệt: chỗ để xe, tủ công tơ, cổng cầu thang. */
  function ground(cols, bikes, meters) {
    const w = cols * BAY + STAIR, h = GROUND_H, boardW = 30, gx = boardW + 12, gw = w - STAIR - gx - 8; let s = box(0, 0, w, h, C.wall) + box(0, 0, w, 6, C.wallLo) + box(0, h - 16, w, 16, '#9a6b3c') + line(`M0 ${h - 16}H${w}`, C.trim, 1.6);
    s += box(7, 34, boardW - 4, 40, '#5d747a') + box(9, 36, boardW - 8, 36, '#dfe8e6'); // tủ công tơ
    for (let i = 0; i < Math.min(9, meters); i++) { const mx = 10.6 + (i % 3) * 7, my = 38 + Math.floor(i / 3) * 11; s += box(mx, my, 5.4, 9, '#f8fbfa', 'stroke="#5d747a" stroke-width=".7"') + box(mx + 1, my + 1.6, 3.4, 2, '#14242a') + dot(mx + 2.7, my + 6.2, 0.9, C.red); }
    s += line(`M22 34V6`, '#5d747a', 1.6);
    s += box(gx - 3, 27, gw + 6, h - 27, C.trim) + box(gx, 30, gw, h - 30, '#243a3c') + path(`M${gx} 30h${gw}L${gx + gw - 14} 44H${gx + 14}z`, '#2f4c4c') + box(gx, h - 12, gw, 12, '#3d5250');
    s += box(gx + gw / 2 - 24, 33, 48, 2.6, '#fff6d6') + path(`M${gx + gw / 2 - 24} 36h48l${Math.min(40, gw / 4)} ${h - 48}H${gx + gw / 2 - 24 - Math.min(40, gw / 4)}z`, '#ffe7a0', 'opacity=".13"');
    const colors = ['#b5392b', '#2f6f86', '#e8e6da', '#26343a', '#c98a2b', '#5e7f5c'], fit = Math.max(1, Math.floor((gw - 30) / 19)), n = Math.min(bikes, fit), step = n > 1 ? Math.min(40, (gw - 56) / (n - 1)) : 0;
    for (let i = 0; i < n; i++) s += bike(gx + 6 + i * step, h - 34, colors[i % colors.length], false);
    for (let x = gx + 3; x < gx + gw; x += 5) s += box(x, 24, 2.4, 6.4, '#5b6f70'); // cửa cuốn đang kéo lên
    const x0 = w - STAIR; s += box(x0, 0, STAIR, h, C.wallLo) + box(x0, 0, 3, h, C.wallHi) + box(x0 + 7, 22, 27, h - 22, C.trim) + box(x0 + 9.4, 24.4, 22.2, h - 24, '#c98b34');
    for (let i = 0; i < 6; i++) s += box(x0 + 9.4 + i * 2.2, h - 8 - i * 7, 22.2 - i * 2.2, 8 + i * 7, i % 2 ? '#8a5a22' : '#9c6a2a'); // bậc thang
    s += line(`M${x0 + 20.4} 24v5`, C.ink, 1) + dot(x0 + 20.4, 31, 2.6, C.lampHi);
    return svg(w, h, s, 'ground-art');
  }
  /** Dãy nhà xa, cột điện và dây điện chằng chịt. */
  function skyline() {
    const r = rng(42); let far = '', near = '', lamps = '';
    for (let x = -20; x < 1220; ) { const w = 46 + r() * 60, h = 90 + r() * 170; far += box(x.toFixed(0), (420 - h).toFixed(0), (w + 1).toFixed(0), h.toFixed(0), '#4b8488'); if (r() > 0.6) far += box((x + w * 0.3).toFixed(0), (408 - h).toFixed(0), 16, 13, '#4b8488'); x += w; }
    for (let x = -30; x < 1220; ) { const w = 60 + r() * 70, h = 50 + r() * 120, y = 420 - h; near += box(x.toFixed(0), y.toFixed(0), (w + 1).toFixed(0), h.toFixed(0), '#2a5d66'); if (r() > 0.5) near += path(`M${(x - 4).toFixed(0)} ${y.toFixed(0)}l${(w / 2 + 4).toFixed(0)} -16 ${(w / 2 + 4).toFixed(0)} 16z`, '#234f58'); for (let k = 0; k < 4; k++) if (r() > 0.55) lamps += box((x + 10 + r() * (w - 24)).toFixed(0), (y + 14 + r() * (h - 30)).toFixed(0), 6, 8, '#e9c070'); x += w; }
    return svg(1200, 420, far + near + lamps, 'skyline', 'xMidYMax slice');
  }
  const pole = () => svg(160, 420, line('M60 420V40', '#132a33', 7) + line('M30 66h60M36 84h48', '#132a33', 5) + [30, 45, 75, 90].map((x) => box(x - 2, 58, 4, 8, '#dfe8e6')).join('') + line('M-10 100Q40 120 60 92T170 120M-10 120Q50 150 62 100T170 150M-10 84Q30 90 60 88T170 96M-10 140Q36 150 60 106T170 176', '#132a33', 1.6) + `<circle cx="66" cy="112" r="13" fill="none" stroke="#132a33" stroke-width="2.4"/><circle cx="68" cy="114" r="10" fill="none" stroke="#132a33" stroke-width="1.8"/>` + box(50, 140, 20, 26, '#23434d'), 'pole');
  function stars() { const r = rng(9); let s = ''; for (let i = 0; i < 110; i++) { const y = r() * 460, low = y < 190; s += dot((r() * 1200).toFixed(0), y.toFixed(0), (low ? 0.6 : 0.8 + r() * 1.2).toFixed(1), i % 7 ? '#dff0f2' : C.lamp, `class="star s${i % 5}"${low ? ' fill-opacity=".45"' : ''}`); } // sau dòng chữ thì sao mờ và nhỏ, tránh lẫn với dấu tiếng Việt
    return svg(1200, 600, s + path('M724 196a30 30 0 1 0 30 40 25 25 0 1 1-30-40z', '#fbeebf'), 'stars', 'xMidYMin slice'); }
  /** Khu đất trống, dùng khi chưa có phòng nào. */
  function lot() { const w = 400; let s = box(0, 96, w, 24, '#7a6a48') + path('M0 98q30-8 60-2t70-3 80 4 90-4 100 3v8H0z', '#5b7a4c'); for (let x = 60; x <= 340; x += 70) s += box(x, 40, 10, 62, '#a98f63') + line(`M${x + 2} 40v-16M${x + 8} 40v-14`, '#7d4433', 1.6); s += box(48, 84, 304, 14, '#c9b184') + line('M20 98V62h34M20 74h30', '#22363c', 2) + path('M150 98l12-14h50l12 14z', '#b2563a') + line('M156 92h62M162 87h50', '#8f3f28', 1.4); return svg(w, 120, s, 'lot-art'); }

  return { BAY, BAY_H, STAIR, ROOF_H, GROUND_H, C, bay, gap, stair, roof, ground, skyline, pole, stars, lot, bike };
});
