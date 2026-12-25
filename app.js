{
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const COL = { in: '#e09a00', out: '#1668d8', ana: '#8a3fc2', p: '#d42a1e', g: '#1b1b1b', enc: '#16884a', net: '#5c6f72', ac: '#8b3a12' };
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const S = { lab: 1, exp: { 1: '1.1', 2: 'den', 3: 'oo', 4: 'card' }, w: {}, pw: false, run: true, sp: { 1: 1, 2: 1, 3: 10, 4: 1 }, done: {}, stl: { ...PROG }, scl: {}, sclOn: {}, form: {}, ex: 0, exk: '', flt: 0 };
let undo = [], sel = null, net = new Net([]), logs = [], L, D = {};
const log = (m, e) => { if (logs[0]?.m === m) return; logs.unshift({ m, e }); logs.length = Math.min(logs.length, 7); $('log').innerHTML = logs.map(l => `<li class="${l.e ? 'e' : ''}">${esc(l.m)}</li>`).join(''); };
const pass = k => { const id = S.lab + S.exp[S.lab] + k; if (!S.done[id]) { S.done[id] = 1; tests(); save(); } };
const on = () => S.pw && S.run;
const hex = a => a.map(x => (x & 255).toString(16).toUpperCase().padStart(2, '0')).join(' ');
const val = i => { const e = $(i), v = parseFloat(e?.value); return Number.isFinite(v) ? v : 0; };

// ---------- mảnh vẽ ----------
const J = (id, x, y, l, k, dy = -20) => ({ id, x, y, l, k, dy });
const zone = (x, y, w, h, t) => `<rect class="z" x="${x}" y="${y}" width="${w}" height="${h}" rx="5"/><text class="t" x="${x + 12}" y="${y + 24}">${t}</text>`;
const lamp = (id, x, y, r = 13) => `<circle id="${id}" cx="${x}" cy="${y}" r="${r}" fill="#5b2320" stroke="#1a2a2c" stroke-width="2"/>`;
const led = (id, x, y) => `<rect id="${id}" x="${x - 6}" y="${y - 6}" width="12" height="12" rx="2" fill="#122b27" stroke="#7f9a97"/>`;
const btn = (id, x, y, l, c) => `<g class="b" data-b="${id}" tabindex="0" role="button" aria-label="Nút ${l}"><circle cx="${x}" cy="${y}" r="21" fill="#2a3b3e"/><circle class="cap" cx="${x}" cy="${y}" r="15" fill="${c}"/></g>`;
const swt = (id, x, y, l) => `<g class="b" data-s="${id}" tabindex="0" role="switch" aria-checked="false" aria-label="Công tắc ${l}"><rect x="${x - 13}" y="${y - 21}" width="26" height="42" rx="4" fill="#2a3b3e"/><rect id="k${id}" x="${x - 9}" y="${y + 1}" width="18" height="16" rx="2" fill="#dfe5e3"/></g>`;
const cpu = (x, y, w, h, t, s) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#33484c"/><rect x="${x}" y="${y}" width="${w}" height="38" rx="6" fill="#00646e"/><text class="t w" x="${x + 14}" y="${y + 25}">${t}</text><text class="s w" x="${x + w - 14}" y="${y + 25}" text-anchor="end">${s}</text>`;
const fill = (id, c) => { const e = $(id); if (e && e.dataset.c !== c) { e.setAttribute('fill', c); e.dataset.c = c; } };
const LON = '#ff3b2f', LOFF = '#5b2320', GON = '#4dff8a', GOFF = '#122b27';
const txt = (id, s) => { const e = $(id); if (e && e.textContent !== String(s)) e.textContent = s; };

// ---------- đồ thị ----------
function lanes(id, names, h, win, now) {
  const e = $(id); if (!e) return; const W = e.clientWidth || 600, H = e.clientHeight, a = 46, lh = (H - 24) / names.length, t0 = Math.max(0, now - win), X = t => a + (t - t0) / win * (W - a - 6);
  let o = ''; names.forEach((n, i) => {
    const b = 6 + lh * (i + 1) - 6, u = lh - 12; let d = '', p = null;
    for (const s of h) { if (s[0] < t0) { p = s[1][i]; continue; } const x = X(s[0]).toFixed(1); if (!d) { d = `M${a} ${b - (p ?? s[1][i]) * u}`; p ??= s[1][i]; } if (s[1][i] !== p) { d += `H${x}V${b - s[1][i] * u}`; p = s[1][i]; } }
    if (d) d += `H${X(now).toFixed(1)}`; o += `<text x="0" y="${b - u / 2 + 5}">${n}</text><path d="M${a} ${b}H${W}" stroke="var(--line)"/><path d="${d}" fill="none" stroke="var(--c1)" stroke-width="2.5"/>`;
  });
  const st = win / 5; for (let t = Math.ceil(t0 / st) * st; t <= t0 + win + .01; t += st) { const x = X(t); o += `<text x="${Math.min(x, W - 14)}" y="${H - 3}" text-anchor="middle">${Math.round(t)} s</text>`; }
  e.innerHTML = o;
}
function plot(id, ser, h, win, y0, y1, now, u) {
  const e = $(id); if (!e) return; const W = e.clientWidth || 600, H = e.clientHeight, a = 46, b = 22, r = 74, t0 = Math.max(0, now - win), X = t => a + (t - t0) / win * (W - a - r), Y = v => 8 + (y1 - v) / (y1 - y0) * (H - b - 8);
  const R = y1 - y0, B0 = 10 ** Math.floor(Math.log10(R)), sg = [.1, .2, .25, .5, 1, 2].map(k => k * B0).find(k => R / k <= 6 && Math.abs(R / k - Math.round(R / k)) < 1e-6) ?? R / 4; let o = ''; for (let i = 0; i <= Math.round(R / sg); i++) { const v = y0 + sg * i; o += `<path d="M${a} ${Y(v)}H${W - r}" stroke="var(--line)"/><text x="${a - 6}" y="${Y(v) + 4}" text-anchor="end">${+v.toFixed(2)}</text>`; }
  for (let i = 0; i <= 5; i++) { const t = t0 + win * i / 5; o += `<text x="${X(t)}" y="${H - 4}" text-anchor="middle">${win < 20 ? t.toFixed(1) : Math.round(t)}${i === 5 ? ' s' : ''}</text>`; }
  const v = h.filter(s => s[0] >= t0), q = Math.max(1, Math.floor(v.length / 700)), P = v.filter((_, i) => i % q === 0 || i === v.length - 1), ends = [];
  ser.forEach(([n, c, w], i) => { if (!P.length) return; const cl = z => Math.max(y0, Math.min(y1, z)); o += `<path d="M${P.map(s => X(s[0]).toFixed(1) + ' ' + Y(cl(s[1][i])).toFixed(1)).join('L')}" fill="none" stroke="var(--${c})" stroke-width="${w}"/>`; ends.push([Y(cl(P.at(-1)[1][i])), n, c]); });
  ends.sort((p, q) => p[0] - q[0]); let last = -99; const lim = H - b - 2; ends.forEach((z, i) => { let y = Math.max(z[0] + 5, last + 16); y = Math.min(y, lim - (ends.length - 1 - i) * 16); last = y; o += `<text x="${W - r + 6}" y="${y}" style="fill:var(--${z[2]});font-weight:600">${z[1]}</text>`; });
  e.innerHTML = o;
}

// ---------- Bài 1 ----------
const IA = ['I0.0', 'I0.1', 'I0.2', 'I0.3', 'I0.4', 'I0.5', 'I0.6', 'I0.7', 'I1.0', 'I1.1'], QA = range(10, i => 'Q' + (i >> 3) + '.' + (i & 7));
const W11 = [...['BT1', 'BT2', 'BT3', 'SW1', 'SW2', 'SW3'].map((b, i) => [b, IA[i]]), ...range(8, i => [QA[i], 'DO' + (i + 1)])];
const W21 = [['BT1', 'I0.5'], ['BT2', 'I0.6'], ['BT3', 'I0.7'], ['SW1', 'I1.0'], ['Q0.3', 'DO4'], ['Q0.4', 'DO5'], ['Q0.5', 'DO6']];
const W22 = [...W21, ['Q0.3', 'I0.2'], ['Q0.4', 'I0.3'], ['Q0.5', 'I0.4'], ['Q0.0', 'DO1'], ['Q0.1', 'DO2'], ['Q0.2', 'DO3']];
const TEN = ['ngắn', 'trung bình', 'dài'];
const SRC1 = ['BT1', 'BT2', 'BT3', 'SW1', 'SW2', 'SW3'], hot1 = n => S.pw && (SRC1.some(b => (press[b] || sws[b]) && net.on(n, b)) || QA.some((a, i) => D.q[i] && net.on(n, a)));
const lab1 = {
  name: 'S7-1200', sub: 'Nút, đèn, băng tải', sp: [1, 5, 20], dt: 10,
  exps: {
    '1.1': { n: 'TN 1.1 START/STOP', req: W11, goal: 'BT1 là START, BT2 là STOP. Khi chạy, đèn DO1 nháy chu kỳ 1 s.', t: [['w', 'Cắm đủ 14 dây'], ['a', 'Nhấn BT1, DO1 nháy ít nhất 3 lần'], ['b', 'Nhấn BT2, DO1 tắt hẳn'], ['c', 'Giữ cả hai nút: STOP thắng, đèn tắt']] },
    '1.2': { n: 'TN 1.2 LED chạy', req: W11, goal: 'Bình thường 8 đèn nháy chu kỳ 2 s. BT1: chạy trái sang phải, 1 s/đèn. BT2: chạy phải sang trái, 0,5 s/đèn.', t: [['w', 'Cắm đủ 14 dây'], ['a', 'Xem 8 đèn cùng nháy'], ['b', 'BT1: chạy hết một lượt trái sang phải'], ['c', 'BT2: chạy hết một lượt phải sang trái']] },
    '2.1': { n: 'TN 2.1 Giả lập cảm biến', req: W21, goal: 'BT1, BT2, BT3 thả sản phẩm ngắn, trung bình, dài. PLC tự phát tín hiệu 3 cảm biến ra Q0.3 tới Q0.5.', t: [['w', 'Cắm đủ 7 dây, không còn dây cũ thừa'], ['n0', 'Sản phẩm ngắn che CB1 đúng 4 s'], ['n1', 'Sản phẩm trung bình che CB1 đúng 8 s'], ['n2', 'Sản phẩm dài che CB1 đúng 12 s'], ['f', 'Bật SW1: thời gian che còn một nửa'], ['m', 'Đổi SW1 khi sản phẩm đang trên băng'], ['q', 'Có 2 sản phẩm cùng lúc trên băng']] },
    '2.2': { n: 'TN 2.2 Phân loại', req: W22, goal: 'Q0.3 tới Q0.5 nối vòng về I0.2 tới I0.4. Chương trình đọc 3 cảm biến rồi báo ngắn, trung bình, dài ở DO1, DO2, DO3 trong 2 s.', t: [['w', 'Cắm đủ 13 dây, không còn dây cũ thừa'], ['k0', 'Phân loại đúng sản phẩm ngắn'], ['k1', 'Phân loại đúng sản phẩm trung bình'], ['k2', 'Phân loại đúng sản phẩm dài'], ['s', 'Thả liền nhau ngắn, dài, trung bình: đúng cả ba'], ['f', 'Phân loại đúng khi SW1 bật']] }
  },
  jacks: [...IA.map((a, i) => J(a, 90 + i * 62, 222, a, 'in', 30)), ...QA.map((a, i) => J(a, 90 + i * 62, 446, a, 'out', -20)), ...range(8, i => J('DO' + (i + 1), 90 + i * 62, 506, '', 'out')), ...[0, 1, 2].flatMap(i => [J('BT' + (i + 1), 90 + i * 62, 128, '', 'in'), J('SW' + (i + 1), 276 + i * 62, 128, '', 'in')])],
  svg() {
    return zone(16, 16, 680, 136, '') + [0, 1, 2].map(i => btn('BT' + (i + 1), 90 + i * 62, 78, 'BT' + (i + 1), ['#19a04b', '#d42a1e', '#e0b400'][i]) + swt('SW' + (i + 1), 276 + i * 62, 78, 'SW' + (i + 1)) + `<text class="s m" x="${90 + i * 62}" y="44">BT${i + 1}</text><text class="s m" x="${276 + i * 62}" y="44">SW${i + 1}</text>`).join('') + `<text class="t" x="480" y="76">DI: nút và công tắc</text>`
      + zone(16, 184, 680, 286, '') + cpu(62, 266, 614, 136, 'S7-1200 CPU 1214C', 'DC/DC/DC') + IA.map((a, i) => led('iL' + i, 90 + i * 62, 316)).join('') + QA.map((a, i) => led('qL' + i, 90 + i * 62, 388)).join('')
      + `<rect x="76" y="328" width="586" height="50" rx="4" fill="#0f2a2e"/>` + range(6, i => `<text id="c${i}" class="s w" x="${88 + (i % 2) * 262}" y="${345 + (i >> 1) * 14}" style="font-size:13px"></text>`).join('')
      + zone(16, 482, 680, 104, '') + range(8, i => lamp('L' + i, 90 + i * 62, 542) + `<text class="s m" x="${90 + i * 62}" y="576">DO${i + 1}</text>`).join('') + `<text class="t" x="580" y="548">DO: đèn</text>`
      + zone(712, 16, 392, 570, 'Băng tải (giả lập)') + `<clipPath id="bc"><rect x="714" y="280" width="388" height="130"/></clipPath><rect x="714" y="410" width="388" height="18" fill="#33484c"/><circle cx="740" cy="440" r="12" fill="#33484c"/><circle cx="1076" cy="440" r="12" fill="#33484c"/><g id="prod" clip-path="url(#bc)"></g>`
      + [0, 1, 2].map(i => `<path d="M${800 + i * 120} 150V406" stroke="#6b7d80" stroke-dasharray="5 5" stroke-width="2"/><text class="s m" x="${800 + i * 120}" y="100">CB${i + 1}</text>` + lamp('cb' + i, 800 + i * 120, 128, 16)).join('') + `<text class="t" x="736" y="500" id="bn"></text><text class="t" x="736" y="530" id="bn2"></text>`;
  },
  reset() { D = { t: 0, q: Array(10).fill(0), i: Array(10).fill(0), h: [], hold: D.hold }; this.fresh(); },
  fresh() { Object.assign(D, { vm: null, belt: new Belt, ot: 0, tg: 0, cbT0: 0, ok: 0, tot: 0, seq: [], truth: [], seen: new Set, flash: 0, both: 0, stp: null, n1: 0, n2: 0, qb: 0, qt: D.t, mis: 0, bad: 0, mch: 0, two: 0, f0: undefined, mix: 0, idle: 0 }); },
  step(dt) {
    const e = S.exp[1], q = D.q, B = ['BT1', 'BT2', 'BT3', 'SW1', 'SW2', 'SW3']; D.t += dt;
    const I = D.i = IA.map(a => +!!(S.pw && (B.some(b => (press[b] || sws[b]) && net.on(a, b)) || QA.some((x, k) => q[k] && net.on(a, x)))));
    if (!on()) { q.fill(0); if (D.vm) this.fresh(); return this.rec(); }
    try {
      if (!D.vm) { const c = S.sclOn[e] ?? SCLM[e]; this.fresh(); D.vm = new SCL(c.src, c.tags); }
      I.forEach((v, i) => { const b = i >> 3, m = 1 << (i & 7); D.vm.I[b] = v ? D.vm.I[b] | m : D.vm.I[b] & ~m; }); D.vm.scan(dt);
    } catch (x) { S.run = false; bar(); log('PLC chuyển sang STOP. ' + x.message, 1); return; }
    const o = [...q]; for (let k = 0; k < 10; k++) q[k] = D.vm.Q[k >> 3] >> (k & 7) & 1; const qb = D.vm.Q[0], ch = q[0] !== o[0];
    if (e === '1.1') {
      if (I[0] && !I[1] && !D.p0) D.tg = 0; D.p0 = I[0]; if (ch) { if (!I[1]) D.tg++; if (D.tg >= 7 && net.on('Q0.0', 'DO1')) pass('a'); }
      if (I[1]) { if (D.stp == null && D.tg >= 6) D.stp = D.t; } if (q[0] && D.stp != null && D.t - D.stp > 50) { D.stp = null; D.tg = 0; } if (D.stp != null && D.t - D.stp > 1500) { pass('b'); D.stp = null; D.tg = 0; }
      if (I[0] && I[1]) { D.both += dt; if (q[0] && D.both > 50) D.both = 0; if (D.both > 1300) pass('c'); } else D.both = 0;
    } else if (e === '1.2') {
      if (qb !== D.qb) { const w = D.t - D.qt, p = D.qb; if (p === 255 && !qb && ++D.flash > 1) pass('a'); D.n1 = p === 1 << D.n1 && Math.abs(w - 1000) <= 80 ? D.n1 + 1 : 0; D.n2 = p === 128 >> D.n2 && Math.abs(w - 500) <= 60 ? D.n2 + 1 : 0; if (D.n1 === 8) { pass('b'); D.n1 = 0; } if (D.n2 === 8) { pass('c'); D.n2 = 0; } D.qb = qb; D.qt = D.t; }
    } else {
      const b = D.belt; D.ot += dt; if (D.ot >= 100) {
        D.ot -= 100; const f = I[8], live = b.q.some(s => s.h > 0); if (D.f0 !== undefined && D.f0 !== f) { D.mix = 1; if (live) D.mch = 1; } D.f0 = f;
        b.tick([I[5], I[6], I[7]], f); if (b.q.filter(s => s.h > 0).length > 1) D.two = 1; for (const s of b.q) if (s.h > 0 && !D.seen.has(s)) { D.seen.add(s); D.truth.push(s.L / 40 - 1); }
        if (!b.q.length) { if (live && !D.bad) { if (D.mch) pass('m'); if (D.two) pass('q'); } if (++D.idle > 35) { if (e === '2.2' && D.truth.length) { log(`Chương trình bỏ sót ${D.truth.length} sản phẩm.`, 1); D.truth = []; } } if (D.idle === 1) { D.mch = D.two = 0; } if (D.idle > 3) D.bad = 0; } else D.idle = 0;
      }
      const w = b.cb.findIndex((v, k) => v !== q[3 + k]); D.mis = w < 0 ? 0 : D.mis + dt; if (D.mis === 300) { D.bad = 1; log(`CB${w + 1} (${QA[3 + w]}) đang ${q[3 + w] ? 'sáng' : 'tắt'}, theo Hình 4 phải ${q[3 + w] ? 'tắt' : 'sáng'}.`, 1); }
      if (q[3] && !o[3]) { D.cbT0 = D.t; D.mix = 0; } if (!q[3] && o[3]) { const s = (D.t - D.cbT0) / 1000, k = [4, 8, 12].findIndex(v => Math.abs(v - s * (D.f0 ? 2 : 1)) < .25); if (k >= 0 && !D.mix && !D.bad) { pass(D.f0 ? 'f' : 'n' + k); if (e === '2.1') log(`Sản phẩm ${TEN[k]}: CB1 sáng ${s.toFixed(1)} s`); } }
      if (e === '2.2') for (let k = 0; k < 3; k++) if (q[k] && !o[k]) { const z = D.truth.shift(); D.tot++; if (k === z) { D.ok++; if (net.on(QA[k], 'DO' + (k + 1))) pass('k' + k); D.seq.push(k); if (D.seq.slice(-3).join() === '0,2,1') pass('s'); if (D.f0) pass('f'); log(`Báo sản phẩm ${TEN[k]}: đúng`); } else { D.seq = []; log(`Báo ${TEN[k]} nhưng thật ra là ${TEN[z] ?? 'không có sản phẩm'}. Dò dây về I0.2 tới I0.4 hoặc thuật toán.`, 1); } }
    }
    for (let a = 0; a < 10; a++) for (let b = a + 1; b < 10; b++) if (q[a] !== q[b] && net.on(QA[a], QA[b])) log(`Chập hai ngõ ra ${QA[a]} và ${QA[b]}. Trên kit thật có thể cháy ngõ ra, rút dây ngay.`, 1);
    for (let a = 0; a < 10; a++) for (const b of SRC1) if ((press[b] || sws[b]) && net.on(QA[a], b)) log(`${b} đang đưa 24 V ngược vào ngõ ra ${QA[a]}. Nút phải nối vào ngõ vào I, không nối vào Q.`, 1);
    this.rec();
  },
  volt(id) { return hot1(id) ? '24 V DC' : '0 V'; },
  rec() { const s = S.exp[1][0] === '1' ? [...D.i.slice(0, 2), ...D.q.slice(0, 8)] : [...D.i.slice(5, 8), ...D.q.slice(3, 6), ...(S.exp[1] === '2.2' ? D.q.slice(0, 3) : [])], k = s.join(''); if (k !== D.hk) { D.hk = k; D.h.push([D.t / 1000, s]); if (D.h.length > 800) D.h.shift(); } },
  view() {
    const e = S.exp[1]; IA.forEach((a, i) => fill('iL' + i, D.i[i] ? GON : GOFF)); QA.forEach((a, i) => fill('qL' + i, D.q[i] ? GON : GOFF));
    for (let k = 0; k < 8; k++) fill('L' + k, hot1('DO' + (k + 1)) ? LON : LOFF);
    const B = D.belt; D.belt.cb.forEach((v, i) => fill('cb' + i, v && e[0] === '2' ? LON : LOFF));
    $('prod').innerHTML = B.q.map(s => `<rect x="${800 + (s.h - s.L) * 2.4}" y="352" width="${s.L * 2.4}" height="58" fill="${['#e9b949', '#e28a3b', '#c9582c'][s.L / 40 - 1]}" stroke="#4d2a10" stroke-width="2"/>`).join('');
    txt('bn', e[0] === '2' ? `Trên băng: ${B.q.length} sản phẩm` : 'Chỉ dùng ở TN 2.1, 2.2'); txt('bn2', e === '2.2' ? `Phân loại đúng ${D.ok}/${D.tot}` : e === '2.1' ? `Tốc độ: ${D.f0 ? 'gấp đôi' : 'thường'}` : '');
    const v = D.vm, g = n => v?.db[n]?.o, x = `IB0 = 2#${D.i.slice(0, 8).reverse().join('')}`, y = `QB0 = 2#${D.q.slice(0, 8).reverse().join('')}`, c = g('fb_chaseled_db'), p = g('fb_phanloai_db'), s = g('sensorsimulation_db');
    const T = [S.sclOn[e] ? 'Chương trình của bạn' : 'Chương trình mẫu', x, e[0] === '2' ? `I1.0 = ${D.i[8]}` : '', y, ...(e === '1.1' && v ? [`M10.0 = ${v.M[10] & 1}`, `Clock_1Hz = ${v.M[800] >> 5 & 1}`] : c ? [`mode = ${c.mode}`, `count = ${c.count}`] : p ? [`n12 = ${p.n12}, n23 = ${p.n23}`, `Ngắn ${p.cntn}, TB ${p.cnttb}, Dài ${p.cntd}`] : s ? [`n = ${s.n} sản phẩm`, ''] : [])];
    for (let i = 0; i < 6; i++) txt('c' + i, S.pw ? (S.run ? T[i] ?? '' : i ? '' : 'PLC đang STOP') : '');
  },
  side() { return `<h2>Giản đồ tín hiệu</h2><p>${S.exp[1][0] === '1' ? 'Hàng trên là ngõ vào PLC đọc được, hàng dưới là ngõ ra.' : 'Độ dài đoạn cao chính là thời gian sản phẩm che cảm biến.'}</p><svg class="ch" id="ln" style="height:${S.exp[1] === '2.1' ? 260 : 380}px"></svg><h2 style="margin-top:22px">Chương trình SCL</h2><p>Sửa trực tiếp hoặc dán bài của bạn vào, có đủ FB, DB và OB "Main". OB tên khác chạy mỗi 100 ms. PLC phải ở STOP mới nạp được.</p><textarea id="src" spellcheck="false" aria-label="Chương trình SCL"></textarea><details><summary>Bảng tag (tên, địa chỉ)</summary><textarea id="tg" spellcheck="false" aria-label="Bảng tag" style="height:170px"></textarea></details><div class="row" style="margin-top:8px"><button class="p" id="ld">Nạp vào PLC</button><button id="rs">Lấy lại bản mẫu</button></div>`; },
  bind() {
    const e = S.exp[1], ft = t => t.map(x => x.join('  ')).join('\n'), put = c => { $('src').value = c.src; $('tg').value = ft(c.tags); };
    put(S.scl[e] ?? SCLM[e]); const rt = () => $('tg').value.split('\n').map(l => l.trim().split(/[\s,;]+/)).filter(l => l.length > 1), keep = () => { S.scl[e] = { src: $('src').value, tags: rt() }; save(); }; $('src').oninput = $('tg').oninput = keep;
    $('rs').onclick = () => { delete S.scl[e]; delete S.sclOn[e]; put(SCLM[e]); D.vm = null; save(); log('Đã về chương trình mẫu.'); };
    $('ld').onclick = () => { if (!S.pw) return log('Chưa bật nguồn kit.', 1); if (S.run) return log('PLC đang RUN, chuyển sang STOP rồi nạp.', 1); try { const c = { src: $('src').value, tags: rt() }; new SCL(c.src, c.tags); S.sclOn[e] = c; keep(); log('Biên dịch xong, 0 lỗi. Chuyển PLC sang RUN để chạy.'); } catch (x) { log(x.message, 1); errLine(x.message); } };
  },
  slow() { const e = S.exp[1]; lanes('ln', e[0] === '1' ? ['I0.0', 'I0.1', ...QA.slice(0, 8)] : ['I0.5', 'I0.6', 'I0.7', 'Q0.3', 'Q0.4', 'Q0.5', ...(e === '2.2' ? ['Q0.0', 'Q0.1', 'Q0.2'] : [])], D.h, e[0] === '1' ? 20 : 50, D.t / 1000); }
};

// ---------- Bài 2 ----------
const lab2 = {
  name: 'S7-200', sub: 'Đèn giao thông, COM', sp: [1, 5, 20], dt: 10,
  exps: {
    den: { n: 'TN 1.1 tới 1.3, 2.2 Đèn giao thông', req: [['P0', 'COM']], goal: 'BT1, BT2, BT3 chọn mode 1 (xanh A 30 s), mode 2 (60 s), mode 3 (vàng nháy). Máy tính hiện đèn, số đếm và chọn mode.', t: [['w', 'Cắm cáp PC/PPI vào Port 0'], ['a', 'Chạy hết một chu kỳ mode 1'], ['b', 'Nhấn BT3: hai đèn vàng cùng nháy'], ['c', 'Kết nối máy tính, thấy khung truyền về'], ['d', 'Đổi mode từ máy tính']] },
    motor: { n: 'TN 2.1 Tắt mở động cơ', req: [['P0', 'COM']], goal: 'BT1 mở, BT2 tắt động cơ (Q0.0). Máy tính gửi ký tự A để mở, B để tắt; PLC gửi lại A, B khi trạng thái đổi.', t: [['w', 'Cắm cáp PC/PPI vào Port 0'], ['a', 'Mở và tắt động cơ bằng nút trên panel'], ['b', 'Kết nối máy tính'], ['c', 'Mở động cơ từ máy tính'], ['d', 'Tắt bằng BT2, máy tính cập nhật theo']] },
    d1: { n: 'Đề 1: đèn giao thông 2 mode', hk: 1, req: [['P0', 'COM']], goal: 'Mode 1: xanh 10 s, vàng 3 s, đỏ 13 s. Mode 2: vàng nháy chu kỳ 4 s. BT1 là nút A (sang mode 2), BT2 là nút B (về mode 1). Máy tính gửi A về mode 1, B sang mode 2.', t: [['w', 'Cắm cáp PC/PPI vào Port 0'], ['a', 'Đủ một chu kỳ mode 1: 10, 3, 10, 3 s'], ['b', 'Nút A: vàng nháy 2 s sáng, 2 s tắt'], ['n', 'Nút B: quay về mode 1'], ['h', 'Nhấn A và B cùng lúc: chỉ đổi mode một lần'], ['c', 'PLC gửi trạng thái đều mỗi 1 s'], ['d', 'Đổi mode từ máy tính cả hai chiều']] },
    d2: { n: 'Đề 2: 4 ngõ vào, 4 ngõ ra', hk: 1, req: [['P0', 'COM']], goal: 'Máy tính hiện 4 ngõ vào I0.0 tới I0.3 (BT1, BT2, BT3, SW1), bấm nút để đổi 4 ngõ ra Q0.0 tới Q0.3. Màu nút ngõ ra phải lấy từ PLC gửi về.', t: [['w', 'Cắm cáp PC/PPI vào Port 0'], ['c', 'PLC gửi trạng thái đều mỗi 1 s'], ['a', 'Giao diện hiện đúng ngõ vào'], ['m', 'Hai ngõ vào bật cùng lúc vẫn hiện đúng'], ['b', 'Bấm nút trên giao diện, ngõ ra đổi'], ['f', 'Màu nút khớp ngõ ra thật do PLC báo về']] }
  },
  jacks: [J('P0', 800, 536, 'Port 0 (RS485)', 'net', 32), J('COM', 990, 536, 'Cổng COM', 'net', 32)],
  svg() {
    const l = (p, x, y) => `<rect x="${x - 19}" y="${y}" width="38" height="104" rx="6" fill="#1c2c2f"/>` + ['D', 'V', 'X'].map((c, i) => `<circle id="${p}${c}" cx="${x}" cy="${y + 19 + i * 33}" r="13" fill="#2f3f41"/>`).join('');
    return zone(16, 16, 444, 568, '') + `<rect x="18" y="230" width="440" height="140" fill="#4b5a5d"/><rect x="168" y="18" width="140" height="564" fill="#4b5a5d"/><path d="M18 300H160M316 300H458M238 18V222M238 378V582" stroke="#fff" stroke-width="3" stroke-dasharray="16 12"/>${range(6, i => `<rect x="${176 + i * 22}" y="200" width="12" height="24" fill="#fff"/><rect x="${176 + i * 22}" y="376" width="12" height="24" fill="#fff"/><rect x="136" y="${238 + i * 22}" width="24" height="12" fill="#fff"/><rect x="316" y="${238 + i * 22}" width="24" height="12" fill="#fff"/>`).join('')}`
      + l('A1', 120, 60) + l('A2', 356, 410) + l('B1', 356, 60) + l('B2', 120, 410) + `<text class="t m" x="70" y="118">Trụ A</text><text class="t m" x="408" y="118">Trụ B</text><text class="t m" x="70" y="470">Trụ B</text><text class="t m" x="408" y="470">Trụ A</text>`
      + zone(474, 16, 392, 568, 'PLC và nút (nối sẵn)') + [0, 1, 2].map(i => `<path d="M${534 + i * 54} 112V250M${706 + i * 54} 112V250" stroke="#8a9a9b" stroke-width="3"/>` + btn('BT' + (i + 1), 534 + i * 54, 96, 'BT' + (i + 1), ['#19a04b', '#d42a1e', '#e0b400'][i]) + swt('SW' + (i + 1), 706 + i * 54, 96, 'SW' + (i + 1)) + `<text class="s m" x="${534 + i * 54}" y="66">BT${i + 1}</text><text class="s m" x="${706 + i * 54}" y="66">SW${i + 1}</text>`).join('')
      + cpu(494, 212, 352, 262, 'S7-200', 'CPU 22x') + range(6, i => led('iL' + i, 534 + i * 54, 274) + `<text class="s w m" x="${534 + i * 54}" y="298">I0.${i}</text>` + led('qL' + i, 534 + i * 54, 434) + `<text class="s w m" x="${534 + i * 54}" y="458">Q0.${i}</text>`).join('')
      + `<rect x="514" y="310" width="312" height="102" rx="4" fill="#0f2a2e"/>${range(3, i => `<text id="c${i}" class="s w" x="528" y="${336 + i * 27}"></text>`).join('')}`
      + zone(880, 16, 224, 568, 'Máy tính') + `<rect x="906" y="64" width="172" height="116" rx="6" fill="#22373a"/><rect x="916" y="74" width="152" height="96" fill="#0f2a2e"/><path d="M892 208L910 182H1074L1092 208Z" fill="#8a9a9b"/><text id="p0" class="s w m" x="992" y="116"></text><text id="p1" class="s w m" x="992" y="142"></text>`
      + `<g transform="translate(990 340)"><circle r="54" fill="#33484c"/><g id="fan"><path d="M0 0C-20 -14 -16 -44 0 -46C16 -44 14 -14 0 0ZM0 0C22 -10 46 8 40 23C31 36 6 20 0 0ZM0 0C-2 24 -29 38 -40 23C-46 8 -20 -9 0 0Z" fill="#dfe5e3"/></g><circle r="8" fill="#1c2c2f"/></g><text class="s m" x="990" y="424" id="fn"></text>`;
  },
  reset() { D = { t: 0, plc: null, err: '', rx: [], gui: '     ', open: 0, mw: 0, h: [], ang: 0, seen: '' }; try { D.plc = new S7(S.stl[S.exp[2]]); } catch (e) { D.err = e.message; log(e.message, 1); } },
  step(dt) {
    D.t += dt; const p = D.plc; if (!p) return;
    ['BT1', 'BT2', 'BT3', 'SW1', 'SW2', 'SW3'].forEach((b, i) => p.m.I[0] = p.m.I[0] & ~(1 << i) | (+!!(S.pw && (press[b] || sws[b])) << i));
    if (!on()) { p.m.Q.fill(0); if (!S.pw) D.cold = 1; D.stp = 1; return; }
    if (D.cold || D.stp) { const i = p.m.I[0]; D.plc = new S7(S.stlLoaded?.[S.exp[2]] ?? S.stl[S.exp[2]]); D.plc.m.I[0] = i; D.cold = D.stp = 0; return; }
    const q0 = p.m.Q[0] & 63; try { p.scan(dt); } catch (e) { D.err = e.message; D.plc = null; log(e.message, 1); return; }
    const q = p.m.Q[0] & 63; while (p.tx.length) this.recv(p.tx.shift());
    if (S.exp[2] === 'd1') {
      const md = q === 18 || q === 0 ? 2 : 1; if (q !== q0) { const w = (D.t - (D.qt ?? D.t)) / 1000; D.qt = D.t; D.sq ??= []; D.sq.push([q0, w]); if (D.sq.length > 4) D.sq.shift(); const ok = l => l.length === D.sq.length && l.every(([v, t], i) => D.sq[i][0] === v && Math.abs(D.sq[i][1] - t) < .25); if (ok([[33, 10], [34, 3], [12, 10], [20, 3]])) pass('a'); const z = D.sq.slice(-3); if (z.length === 3 && z.slice(1).every(x => (x[0] === 18 || !x[0]) && Math.abs(x[1] - 2) < .15)) pass('b'); }
      if (D.md && md !== D.md) { if (p.m.I[0] & 2 && !(p.m.I[0] & 1) && md === 1) pass('n'); if (D.t - (D.st ?? -9e9) < 400) { D[md === 2 ? 'toB' : 'toA'] = 1; if (D.toA && D.toB) pass('d'); } D.chg = (D.chg || 0) + 1; } D.md = md;
      if (D.ab && D.t > D.ab) { D.ab = 0; press.BT1 = press.BT2 = 0; D.abw = D.t + 400; } if (D.abw && D.t > D.abw) { D.abw = 0; if (D.chg === 1) pass('h'); else log(D.chg ? `Nhấn A và B cùng lúc làm đổi mode ${D.chg} lần.` : 'Nhấn A và B cùng lúc nhưng mode không đổi (hoặc đổi hai lần trong một vòng quét).', 1); }
    } else if (S.exp[2] === 'd2') { if (D.lq !== undefined && q !== D.lq && D.t - (D.st ?? -9e9) < 300) { pass('b'); D.fbk = 1; } D.lq = q; }
    else if (S.exp[2] === 'den') {
      const m = p.m.V[200]; if (q !== q0) { const c = 'ABCD'[[33, 34, 12, 20].indexOf(q)] ?? ''; D.seen = m === 1 ? (D.seen + c).slice(-5) : ''; if (/ABCDA$/.test(D.seen)) pass('a'); if (q === 18 && q0 === 0) { if (++D.bl >= 2) pass('b'); } else if (q) D.bl = 0; D.bl ||= 0; }
    } else if (q !== q0) { if (q & 1) { D.by = D.sent === 'A' && D.t - D.st < 500 ? 'pc' : 'pn'; if (D.by === 'pc') pass('c'); } else if (D.by === 'pn' && (p.m.I[0] & 2)) pass('a'); if (!(q & 1) && (p.m.I[0] & 2) && D.open) pass('d'); }
    D.ang += (q & 1) && S.exp[2] === 'motor' ? dt * .7 : 0;
  },
  volt() { return S.pw ? 'tín hiệu truyền thông, VOM không đọc được; dùng Hercules để xem ký tự' : 'chưa có điện'; },
  recv(s) { if (!D.open || !net.on('P0', 'COM')) return; if ($('bd')?.value !== '9600') s = s.replace(/./g, '?'); D.gui = s; D.rx.push(s); if (S.exp[2][0] === 'd' && S.exp[2] !== 'den') this.hk(s); if (D.rx.length > 8) D.rx.shift(); if (S.exp[2] === 'den' && s.length === 5 && !s.includes('?')) pass('c'); },
  hk(s) {
    const p = D.plc, w = D.t - (D.ft ?? -9e9); D.ft = D.t; D.fn = Math.abs(w - 1000) < 60 ? (D.fn || 0) + 1 : w < 900 ? D.fn || 0 : 0; if (D.fn >= 3) pass('c');
    if (S.exp[2] === 'd2' && /^@..#$/.test(s)) { const i = s.charCodeAt(1) & 15, o = s.charCodeAt(2) & 15, k = p.m.I[0] & 15; if (i && i === k) { pass('a'); if (i & (i - 1)) pass('m'); } if (D.fbk && o === (p.m.Q[0] & 15)) pass('f'); }
  },
  send(c) {
    if (!D.open) return log('Chưa kết nối cổng COM.', 1); if (!net.on('P0', 'COM')) return log('Gửi không tới: chưa cắm cáp PC/PPI.', 1); if (!on() || !D.plc) return log('Gửi không tới: PLC chưa chạy.', 1);
    if ($('bd').value !== '9600') return log('PLC nhận ký tự rác: tốc độ phải là 9600 như SMB30.', 1);
    D.sent = c; D.st = D.t; try { D.plc.rx(c); } catch (e) { log(e.message, 1); } if (S.exp[2] === 'den') { D.want = +c; setTimeout(() => { if (D.plc?.m.V[200] === +c) pass('d'); }, 300); }
  },
  view() {
    const p = D.plc, q = p && on() ? p.m.Q[0] : 0, i = p ? p.m.I[0] : 0, den = S.exp[2] === 'den'; for (let k = 0; k < 6; k++) { fill('iL' + k, i >> k & 1 ? GON : GOFF); fill('qL' + k, q >> k & 1 ? GON : GOFF); }
    const c = { X: '#25d366', V: '#ffc21a', D: '#ff3b2f' }; ['X', 'V', 'D'].forEach((k, n) => { for (const s of [1, 2]) { fill('A' + s + k, q >> n & 1 ? c[k] : '#2f3f41'); fill('B' + s + k, q >> (n + 3) & 1 ? c[k] : '#2f3f41'); } });
    const v = p?.m.V; const X = S.exp[2][0] === 'd' && !den; txt('c0', !S.pw ? '' : !p ? 'Lỗi chương trình, xem nhật ký' : !S.run ? 'STOP' : X ? `IB0 = ${p.m.I[0]}, QB0 = ${p.m.Q[0]}` : den ? `VB200 (mode) = ${v[200]}` : `Q0.0 = ${q & 1}`); txt('c1', p && on() ? den ? `VB120..123 = ${[...v.slice(120, 124)].join(' ')}` : `SMB2 (ký tự nhận) = ${p.m.SM[2] ? String.fromCharCode(p.m.SM[2]) : 'chưa có'}` : ''); txt('c2', p && on() ? den ? `T37 = ${p.tv[37]}  T38 = ${p.tv[38]}  T39 = ${p.tv[39]}` : X ? 'Port 0: 9600, 8N1' : 'XMT gửi khi Q0.0 đổi trạng thái' : '');
    txt('p0', D.open ? 'Giao diện C#' : 'Cổng COM'); txt('p1', D.open ? 'đã mở COM3' : D.mw ? 'Micro/WIN giữ' : 'đang đóng'); $('fan').setAttribute('transform', `rotate(${D.ang % 360})`); txt('fn', S.exp[2] !== 'motor' ? 'Động cơ: dùng ở TN 2.1' : `Động cơ: ${q & 1 ? 'chạy' : 'dừng'}`);
    if (den) {
      const s = D.open ? D.gui : '     ', b = { A: [1, 0, 0, 0, 0, 1], B: [0, 1, 0, 0, 0, 1], C: [0, 0, 1, 1, 0, 0], D: [0, 0, 1, 0, 1, 0], E: [0, 1, 0, 0, 1, 0] }[s[0]] ?? [0, 0, 0, 0, 0, 0];
      b.forEach((v, k) => { const e = $('g' + k); if (e) e.style.background = v ? ['#25d366', '#ffc21a', '#ff3b2f'][k % 3] : ''; }); txt('gA', s.slice(1, 3).trim() || '--'); txt('gB', s.slice(3, 5).trim() || '--');
    } else if (S.exp[2] === 'motor') { const e = $('g0'); if (e) e.style.background = D.open && D.gui[0] === 'A' ? '#25d366' : ''; }
    else if (S.exp[2] === 'd1') { const m = D.open && /^@.#$/.test(D.gui) ? D.gui.charCodeAt(1) & 63 : 0; for (let k = 0; k < 6; k++) $('g' + k).style.background = m >> k & 1 ? ['#25d366', '#ffc21a', '#ff3b2f'][k % 3] : ''; }
    else { const m = D.open && /^@..#$/.test(D.gui); for (let k = 0; k < 4; k++) { $('g' + k).style.background = m && D.gui.charCodeAt(1) >> k & 1 ? '#ffd21a' : ''; $('o' + k).setAttribute('aria-pressed', !!(m && D.gui.charCodeAt(2) >> k & 1)); } }
    txt('rx', D.rx.length ? D.rx.map(s => `"${s}"`).join('  ') : 'Chưa nhận gì'); txt('oc', D.open ? 'Ngắt kết nối' : 'Kết nối'); txt('mw', D.mw ? 'Đóng Micro/WIN' : 'Micro/WIN đang đóng'); $('mw').disabled = !D.mw;
  },
  side() {
    const den = S.exp[2] === 'den', lt = i => `<span class="lt" id="g${i}"></span>`, d1 = S.exp[2] === 'd1', d2 = S.exp[2] === 'd2';
    return `<h2>Giao diện C#</h2><div class="f"><label>Tốc độ<select id="bd"><option>9600</option><option>19200</option></select></label><label>COM3, 8N1<button class="p" id="oc"></button></label>${den ? [1, 2, 3].map(m => `<label>Gửi '${m}'<button data-tx="${m}">Mode ${m}</button></label>`).join('') : d1 ? `<label>Gửi 'A'<button data-tx="A">Mode 1</button></label><label>Gửi 'B'<button data-tx="B">Mode 2</button></label><label>Trên panel<button id="ab">Nhấn A+B cùng lúc</button></label>` : d2 ? '' : `<label>Gửi 'A'<button data-tx="A">Mở</button></label><label>Gửi 'B'<button data-tx="B">Tắt</button></label>`}</div>`
      + (d1 ? `<div class="lts"><div>Cột A ${lt(0)}${lt(1)}${lt(2)}</div><div>Cột B ${lt(3)}${lt(4)}${lt(5)}</div></div><p>Giao diện đọc khung mẫu "@x#". Khung của bạn khác thì xem ở ô dưới.</p>` : d2 ? `<div class="lts">${[0, 1, 2, 3].map(k => `<div>I0.${k} ${lt(k)}</div>`).join('')}</div><div class="row">${[0, 1, 2, 3].map(k => `<button class="sw" id="o${k}" data-tx="${k + 1}"><i></i>Q0.${k}</button>`).join('')}</div><p>Giao diện đọc khung mẫu "@xy#".</p>` : den ? `<div class="lts"><div>Trụ A ${lt(0)}${lt(1)}${lt(2)} <span class="big" id="gA"></span></div><div>Trụ B ${lt(3)}${lt(4)}${lt(5)} <span class="big" id="gB"></span></div></div>` : `<div class="lts"><div>Động cơ ${lt(0)}</div></div>`)
      + `<p>Khung nhận được</p><pre id="rx"></pre><h2 style="margin-top:22px">Chương trình STL</h2><p>Sửa trực tiếp hoặc dán bài của bạn vào. PLC phải ở STOP mới nạp được.</p><textarea id="src" spellcheck="false" aria-label="Chương trình STL"></textarea><div class="row" style="margin-top:8px"><button class="p" id="ld">Nạp vào PLC</button><button id="mw"></button><button id="rs">Lấy lại bản mẫu</button></div>`;
  },
  bind() {
    $('src').value = S.stl[S.exp[2]]; $('src').oninput = e => { S.stl[S.exp[2]] = e.target.value; save(); };
    $('oc').onclick = () => { if (D.open) { D.open = 0; return; } if (!net.on('P0', 'COM')) return log('Không thấy COM3: chưa cắm cáp PC/PPI.', 1); if (D.mw) return log('Access to the port COM3 is denied: Micro/WIN đang giữ cổng, đóng nó trước.', 1); D.open = 1; D.gui = '     '; log('Đã mở COM3.'); if (S.exp[2] === 'motor') pass('b'); };
    if ($('ab')) $('ab').onclick = () => { if (!on()) return log('PLC chưa chạy.', 1); press.BT1 = press.BT2 = 1; D.chg = 0; D.ab = D.t + 200; };
    document.querySelectorAll('[data-tx]').forEach(b => b.onclick = () => lab2.send(b.dataset.tx)); $('mw').onclick = () => { D.mw = 0; log('Đã đóng Micro/WIN, cổng COM trống.'); };
    $('rs').onclick = () => { S.stl[S.exp[2]] = PROG[S.exp[2]]; $('src').value = PROG[S.exp[2]]; save(); };
    $('ld').onclick = () => {
      if (D.open) return log('Giao diện C# đang giữ COM3, ngắt kết nối trước khi nạp.', 1); if (!S.pw || !net.on('P0', 'COM')) return log('Micro/WIN không tìm thấy PLC: kiểm tra nguồn và cáp.', 1); if (S.run) return log('PLC đang RUN, chuyển sang STOP rồi nạp.', 1);
      try { D.plc = new S7($('src').value); (S.stlLoaded ??= {})[S.exp[2]] = $('src').value; D.mw = 1; D.err = ''; log('Nạp xong. Chuyển PLC sang RUN để chạy.'); } catch (e) { log(e.message, 1); errLine(e.message); }
    };
  }
};

// ---------- Bài 3 ----------
const lab3 = {
  name: 'Lò nhiệt', sub: 'Modbus TCP, PID', sp: [1, 10, 60], dt: 20,
  exps: {
    oo: { n: 'TN 2.1 ON-OFF', req: [['Q0.0', 'PLS1'], ['TRANS', 'AI1'], ['OUT', 'PLUG'], ['ETH', 'PC']], goal: 'Đóng cắt lò quanh điểm đặt với vùng trễ ±3 °C, lấy mẫu 0,5 s. Đọc biên độ M và chu kỳ Tc để tính PID.', t: [['w', 'Cắm đủ 4 dây'], ['a', 'Kết nối Modbus TCP'], ['b', 'Nhiệt độ lên tới điểm đặt'], ['c', 'Dao động đủ 2 chu kỳ'], ['d', 'Tính được Kp, Ti, Td từ M, Tc']] },
    pid: { n: 'TN 2.2 PID', req: [['Q0.0', 'PLS1'], ['TRANS', 'AI1'], ['OUT', 'PLUG'], ['ETH', 'PC']], goal: 'Dùng Kp, Ti, Td vừa tính, lấy mẫu 0,2 s, giữ nhiệt độ ở điểm đặt.', t: [['w', 'Cắm đủ 4 dây'], ['a', 'Kết nối Modbus TCP'], ['b', 'Nhiệt độ lên tới điểm đặt'], ['e', 'Giữ trong ±2 °C suốt 2 phút'], ['g', 'Đổi điểm đặt lên cao hơn và xác lập lại']] },
    d3: { n: 'Đề 3: thu thập dữ liệu (DAQ)', hk: 1, req: [['BT1', 'I0.0'], ['BT2', 'I0.1'], ['VR1', 'AI1'], ['Q0.0', 'DO1'], ['Q0.1', 'DO2'], ['Q0.2', 'DO3'], ['ETH', 'PC']], goal: 'S7-1200 làm Modbus server, lấy mẫu 500 ms: 2 ngõ vào, Q0.0 phát PWM chu kỳ 2 s, Q0.1 và Q0.2 đóng cắt thường, 1 ngõ analog 0..10 V có đồ thị.', t: [['w', 'Cắm đủ 7 dây'], ['a', 'Kết nối Modbus TCP'], ['di', 'Hiện đúng cả hai ngõ vào'], ['do', 'Bật được Q0.1 và Q0.2 bằng nút'], ['pw', 'Đặt duty hợp lệ, DO1 chớp chu kỳ 2 s'], ['er', 'Nhập sai (chữ hoặc trên 100): có báo lỗi'], ['ai', 'Xoay VR1, đồ thị thay đổi hơn 3 V']] },
    d4: { n: 'Đề 4: lò nhiệt ON-OFF', hk: 1, req: [['Q0.0', 'PLS1'], ['TRANS', 'AI1'], ['OUT', 'PLUG'], ['ETH', 'PC']], goal: 'PLC tự điều khiển ON-OFF, lấy mẫu 500 ms: ON là PWM 50 %, OFF là 0 %, chu kỳ PWM 5 s. Máy tính chỉ đặt nhiệt độ và giám sát.', t: [['w', 'Cắm đủ 4 dây'], ['a', 'Kết nối Modbus TCP'], ['er', 'Nhập sai (chữ hoặc ngoài 0..230): có báo lỗi'], ['b', 'Nhiệt độ lên tới điểm đặt'], ['c', 'Đóng cắt đủ 2 lần quanh điểm đặt'], ['s', 'Bấm STOP: CV về 0 %']] }
  },
  get jacks() { return S.exp[3] === 'd3' ? [J('BT1', 90, 128, '', 'in'), J('BT2', 190, 128, '', 'in'), J('VR1', 320, 128, '', 'ana'), J('I0.0', 90, 222, 'I0.0', 'in', 30), J('I0.1', 190, 222, 'I0.1', 'in', 30), J('AI1', 320, 222, 'AI1', 'ana', 30), J('AI2', 420, 222, 'AI2', 'ana', 30), J('ETH', 630, 222, 'PROFINET', 'net'), J('PC', 790, 222, 'Cáp mạng', 'net'), ...[0, 1, 2, 3].flatMap(i => [J('Q0.' + i, 90 + i * 100, 446, 'Q0.' + i, 'out'), J('DO' + (i + 1), 90 + i * 100, 506, '', 'out')])] : [J('Q0.0', 80, 520, 'Q0.0', 'out', 32), J('AI1', 180, 520, 'AI1', 'ana', 32), J('AI2', 280, 520, 'AI2', 'ana', 32), J('VR1', 80, 104, 'VR1', 'ana', -22), J('ETH', 290, 104, 'PROFINET', 'net', -22), J('PC', 420, 114, 'Cáp mạng', 'net'), J('PLS1', 410, 520, 'PLS1', 'out', 32), J('TRANS', 500, 520, 'Transmitter', 'ana', 32), J('OUT', 610, 520, 'OUT 220 V', 'ac', 32), J('PLUG', 760, 520, 'Phích lò', 'ac', 32), J('WALL', 1020, 520, 'Ổ tường 220 V', 'ac', 32)]; },
  svg() {
    if (S.exp[3] === 'd3') return zone(16, 16, 680, 136, '') + ['#19a04b', '#d42a1e'].map((c, i) => btn('BT' + (i + 1), 90 + i * 100, 78, 'BT' + (i + 1), c) + `<text class="s m" x="${90 + i * 100}" y="44">BT${i + 1}</text>`).join('') + `<circle cx="320" cy="78" r="24" fill="#2a3b3e"/><path id="vk" d="M320 78V58" stroke="#ffc21a" stroke-width="5" stroke-linecap="round"/><text class="s m" x="320" y="44">VR1</text><text class="s" x="356" y="84" id="vv"></text><text class="t" x="500" y="84">Nút, biến trở</text>`
      + zone(16, 184, 680, 286, '') + cpu(62, 266, 614, 136, 'S7-1200 CPU 1214C', 'Modbus server') + `<rect x="76" y="312" width="586" height="82" rx="4" fill="#0f2a2e"/>${range(4, i => `<text id="c${i}" class="s w" x="${90 + (i % 2) * 290}" y="${342 + (i >> 1) * 30}"></text>`).join('')}`
      + zone(16, 482, 680, 104, '') + range(4, i => lamp('L' + i, 90 + i * 100, 542) + `<text class="s m" x="${90 + i * 100}" y="576">DO${i + 1}</text>`).join('') + `<text class="t" x="500" y="548">DO: đèn</text>`
      + zone(712, 16, 392, 570, 'Máy tính 192.168.0.10') + `<rect x="752" y="290" width="312" height="190" rx="8" fill="#22373a"/><rect x="766" y="304" width="284" height="162" fill="#0f2a2e"/><path d="M728 512L752 482H1064L1088 512Z" fill="#8a9a9b"/><text id="p0" class="t w m" x="908" y="374"></text><text id="p1" class="s w m" x="908" y="406"></text>`;
    return zone(16, 16, 328, 568, '') + cpu(40, 140, 280, 320, 'S7-1200', 'Modbus server') + `<rect x="58" y="196" width="244" height="206" rx="4" fill="#0f2a2e"/>${range(6, i => `<text id="c${i}" class="s w" x="72" y="${224 + i * 32}"></text>`).join('')}` + led('qL0', 80, 436) + `<text class="s w" x="94" y="441">Q0.0</text>`
      + zone(358, 16, 316, 204, 'Máy tính 192.168.0.10') + `<rect x="484" y="54" width="170" height="88" rx="5" fill="#22373a"/><text id="p0" class="s w m" x="569" y="92"></text><text id="p1" class="s w m" x="569" y="118"></text>`
      + zone(358, 234, 316, 350, 'HEAT CONTROL') + `<rect x="390" y="286" width="252" height="150" rx="5" fill="#33484c"/><text class="s w" x="408" y="316">SSR đóng cắt pha L</text><path d="M412 374H470M560 374H620" stroke="#fff" stroke-width="4"/><path id="ssr" d="M470 374L550 340" stroke="#ffc21a" stroke-width="6" stroke-linecap="round"/><circle cx="560" cy="374" r="6" fill="#fff"/><text id="hp" class="s w" x="408" y="418"></text>`
      + zone(688, 16, 416, 568, 'Lò nhiệt') + `<rect x="722" y="64" width="348" height="300" rx="14" fill="#55676a"/><rect x="744" y="86" width="236" height="256" rx="8" fill="#1a1412"/><rect id="gl" x="744" y="86" width="236" height="256" rx="8" fill="#ff5a1f" opacity="0"/>${[0, 1].map(i => `<path id="ht${i}" d="M762 ${116 + i * 196}h200" stroke="#6b3a2a" stroke-width="9" stroke-linecap="round"/>`).join('')}<path d="M862 86V210" stroke="#dfe5e3" stroke-width="6"/><circle cx="862" cy="214" r="8" fill="#dfe5e3"/><text id="ot" x="862" y="272" style="fill:#fff;font-size:38px" class="m"></text>`
      + `<circle cx="1025" cy="150" r="30" fill="#dfe5e3"/><path id="k1" d="M1025 150V126" stroke="#d42a1e" stroke-width="5"/><text id="kt" class="s w m" x="1025" y="206"></text><circle cx="1025" cy="264" r="30" fill="#dfe5e3"/><path id="k2" d="M1025 264V240" stroke="#1a2a2c" stroke-width="5"/><text id="km" class="s w m" x="1025" y="320"></text><text class="s" x="722" y="400">Cảm biến nối sẵn vào transmitter 2..10 V</text><text class="s" x="722" y="426">ứng với 0..500 °C</text>`;
  },
  reset() { D = { t: 0, f: new Furnace, buf: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], con: 0, ctl: 0, next: 0, h: [], ht: -9, oo: new OnOff, pid: new PidT, left: (S.form.min ?? 60) * 60, fr: '', tid: 0, ext: [], cyc: 0, p: 0 }; },
  daq(s) {
    const b = D.buf, plc = on(), I = [1, 2].map(k => +!!(S.pw && ((press.BT1 && net.on('BT1', 'I0.' + (k - 1))) || (press.BT2 && net.on('BT2', 'I0.' + (k - 1)))))); if (!S.pw) b.fill(0); D.iw = S.pw && net.on('VR1', 'AI1') ? Math.round(val('vr') * 2764.8) : 0; D.I = I;
    if (plc) { b[2] = I[0] | I[1] << 1; D.s3 = (D.s3 ?? 0) + s; if (D.s3 >= .5) { D.s3 -= .5; b[3] = D.iw; } } const du = Math.max(0, Math.min(100, b[0])); D.o = plc ? [+(D.t % 2 < du / 50), b[1] & 1, b[1] >> 1 & 1, 0] : [0, 0, 0, 0];
    if (plc && du > 0 && du < 100 && net.on('Q0.0', 'DO1')) { D.pt = (D.pt || 0) + s; if (D.pt > 4) pass('pw'); } else D.pt = 0;
    if (D.con && !this.link()) { D.con = 0; log('Mất kết nối Modbus TCP.', 1); }
    if (D.con && D.t >= D.next) {
      D.next = Math.max(D.t, D.next + .5); D.g = [...b]; if (D.g[2] === 1) D.d0 = 1; if (D.g[2] === 2) D.d1 = 1; if (D.g[2] === 3 || D.d0 && D.d1) pass('di'); const v = b[3] / 2764.8; D.h.push([D.t - D.t0, [v]]); if (D.h.length > 2400) D.h.shift(); if (net.on('VR1', 'AI1')) { D.mx = Math.max(D.mx ?? v, v); D.mn = Math.min(D.mn ?? v, v); if (D.mx - D.mn > 3) pass('ai'); }
      const id = D.tid = D.tid + 1 & 65535, w = z => [z >> 8 & 255, z & 255]; D.fr = `Đọc  FC03  ${hex([...w(id), 0, 0, 0, 6, 1, 3, 0, 0, 0, 4])}\nĐáp  FC03  ${hex([...w(id), 0, 0, 0, 11, 1, 3, 8, ...b.slice(0, 4).flatMap(w)])}${D.wr ? '\nGhi  FC16  ' + D.wr : ''}`;
    }
  },
  wreg(a, v) { const w = z => [z >> 8 & 255, z & 255]; v.forEach((x, i) => D.buf[a + i] = x); D.wr = hex([...w(D.tid = D.tid + 1 & 65535), 0, 0, ...w(7 + 2 * v.length), 1, 16, ...w(a), ...w(v.length), 2 * v.length, ...v.flatMap(w)]); },
  step(dt) {
    if (S.exp[3] === 'd3') { D.t += dt / 1000; return this.daq(dt / 1000); }
    const s = dt / 1000, d4 = S.exp[3] === 'd4'; D.t += s; const plc = on(), b = D.buf, a1 = net.on('TRANS', 'AI1') && S.pw, v1 = net.on('VR1', 'AI1') && S.pw;
    const vr = val('vr') * 2764.8; D.iw = a1 && v1 ? Math.round((D.f.iw + vr) / 2) : a1 ? D.f.iw : v1 ? Math.round(vr) : 0; if (a1 && v1) log('AI1 đang nhận cả transmitter lẫn biến trở VR1, số đo sai. Rút một dây.', 1);
    if (!S.pw) b.fill(0); else if (plc && d4) { D.s3 = (D.s3 ?? 0) + s; if (D.s3 >= .5) { D.s3 -= .5; const pv = toC(D.iw), e = b[0] / 10 - pv, o = D.r4; if (e > 1) D.r4 = 1; else if (e < -1) D.r4 = 0; if (b[1] !== 1) D.r4 = 0; b[3] = D.r4 ? 50 : 0; b[2] = Math.round(pv * 10); if (b[1] === 1 && a1) { if (pv >= b[0] / 10) pass('b'); if (o && !D.r4 && ++D.cyc >= 2) pass('c'); } } } else if (plc) b[6] = D.iw;
    D.qw = plc ? Math.max(0, Math.min(100, b[d4 ? 3 : 0])) : 0; const wall = net.on('PLUG', 'WALL'), out = net.on('PLUG', 'OUT') && S.pw && net.on('Q0.0', 'PLS1');
    if (wall) log('Lò cắm thẳng ổ tường: nóng 100 %, PLC không điều khiển được. Cắm phích vào ổ OUT.', 1);
    D.pwm = d4 ? D.t % 5 < D.qw / 20 : D.t % 1 < D.qw / 100; D.p = wall ? 100 : out ? D.qw : 0; if (D.left > 0) { if (D.p > 0) D.left -= s; if (D.left <= 0) log('Núm hẹn giờ của lò về 0, lò tự ngắt.', 1); } else D.p = 0;
    D.f.step(s, D.p, S.form.knob ?? 230);
    if (D.con && !this.link()) { D.con = 0; if (d4) log('Mất kết nối. PLC vẫn tự điều khiển lò vì thuật toán nằm trong PLC.', 1); if (D.ctl) log(`Mất kết nối. BUFF.data[0] vẫn giữ ${b[0]} %, lò tiếp tục nhận mức đó. Vì vậy PLC cần tự cắt khi mất truyền thông.`, 1); D.ctl = 0; }
    if (d4 && D.con && D.t >= D.next) { D.next = Math.max(D.t, D.next + .5); const T = D.t - D.t0, id = D.tid = D.tid + 1 & 65535, w = z => [z >> 8 & 255, z & 255]; D.g = [...b]; if (T - D.ht >= 1) { D.ht = T; D.h.push([T, [b[2] / 10, b[0] / 10, b[3]]]); if (D.h.length > 5000) D.h.shift(); } D.fr = `Đọc  FC03  ${hex([...w(id), 0, 0, 0, 6, 1, 3, 0, 0, 0, 4])}\nĐáp  FC03  ${hex([...w(id), 0, 0, 0, 11, 1, 3, 8, ...b.slice(0, 4).flatMap(w)])}${D.wr ? '\nGhi  FC16  ' + D.wr : ''}`; }
    if (D.ctl && D.t >= D.next) {
      const pid = S.exp[3] === 'pid', Ts = pid ? .2 : .5, sp = val('spv'), pv = toC(b[6]); D.next += Ts; if (D.t - D.next > 1) D.next = D.t;
      const u = Math.round(pid ? D.pid.u(sp, pv, val('kp'), val('ti'), val('td'), Ts) : D.oo.u(sp, pv)); this.frames(u); b[0] = u; const T = D.t - D.t0;
      if (!a1 && !v1) log('IW64 = 0 nên máy tính tính ra -125 °C và đốt 100 % mãi. Kiểm tra dây transmitter về AI1.', 1);
      if (D.sp0 !== sp) { D.up = 0; D.stay = 0; D.ext = []; D.hi = D.lo = null; if (D.sp0 && sp > D.sp0 && D.good) D.higher = 1; D.sp0 = sp; }
      if (pv >= sp && a1) { pass('b'); D.up = 1; }
      if (Math.abs(pv - sp) < 2) { D.stay += Ts; if (D.stay >= 120) { pass('e'); D.good = 1; if (D.higher) pass('g'); } } else D.stay = 0;
      if (D.hi != null) { D.hi = Math.max(D.hi, pv); D.lo = Math.min(D.lo, pv); }
      if (D.pv0 < sp && pv >= sp) { if (D.tc0 != null && D.hi != null && D.t - D.tc0 > 5) { D.M = (D.hi - D.lo) / 2; D.Tc = D.t - D.tc0; if (++D.cyc >= 2) pass('c'); } D.tc0 = D.t; D.hi = D.lo = pv; } D.pv0 = pv;
      if (T - D.ht >= 1) { D.ht = T; D.h.push([T, [pv, sp, u]]); if (D.h.length > 5000) D.h.shift(); }
    }
  },
  link() { return on() && net.on('ETH', 'PC'); },
  volt(id) {
    const d3 = S.exp[3] === 'd3', k = jk(id).k, dc = v => v.toFixed(2) + ' V DC'; if (k === 'net') return 'cổng mạng, không đo bằng VOM'; if (id === 'WALL') return '220 V AC, nguy hiểm'; if (k === 'ac') return net.on(id, 'WALL') ? '220 V AC, nguy hiểm' : D.p > 0 && D.pwm && net.on(id, 'OUT') ? '220 V AC (đang đóng)' : '0 V AC'; if (!S.pw) return '0 V';
    if (k === 'ana') { if (!d3 && net.on(id, 'TRANS')) return dc(2 + D.f.pv * .016); return net.on(id, 'VR1') ? dc(val('vr')) : '0 V, chưa có tín hiệu'; }
    if (d3) return (press.BT1 && net.on(id, 'BT1')) || (press.BT2 && net.on(id, 'BT2')) || [0, 1, 2, 3].some(i => D.o?.[i] && net.on(id, 'Q0.' + i)) ? '24 V DC' : '0 V'; return net.on(id, 'Q0.0') && D.pwm && D.qw ? '24 V DC' : '0 V';
  },
  frames(u) { const id = D.tid = D.tid + 2 & 65535, w = v => [v >> 8, v]; D.fr = `Ghi  FC16  ${hex([...w(id - 1), 0, 0, 0, 9, 1, 16, 0, 0, 0, 1, 2, ...w(u)])}\nĐọc  FC03  ${hex([...w(id), 0, 0, 0, 6, 1, 3, 0, 6, 0, 1])}\nĐáp  FC03  ${hex([...w(id), 0, 0, 0, 5, 1, 3, 2, ...w(D.buf[6])])}`; },
  view() {
    const g = D.con && D.g || null; if (S.exp[3] === 'd3') {
      const b = D.buf; range(4, k => fill('L' + k, range(4, i => i).some(i => D.o?.[i] && net.on('Q0.' + i, 'DO' + (k + 1))) ? LON : LOFF)); [`40001 PWM = ${b[0]} %`, `40002 Q0.1, Q0.2 = ${b[1] & 1}, ${b[1] >> 1 & 1}`, `40003 I0.0, I0.1 = ${b[2] & 1}, ${b[2] >> 1 & 1}`, `40004 IW64 = ${b[3]}`].forEach((t, i) => txt('c' + i, !S.pw ? '' : S.run ? t : i ? '' : 'STOP'));
      $('vk').setAttribute('transform', `rotate(${val('vr') * 27 - 135} 320 78)`); txt('vv', val('vr').toFixed(1) + ' V'); txt('p0', D.con ? 'Đã kết nối' : 'Chưa kết nối'); txt('p1', D.con ? 'đọc mỗi 500 ms' : ''); txt('cn', D.con ? 'Ngắt' : 'Connect'); txt('fr', D.fr || 'Chưa có khung nào'); txt('av', g ? (g[3] / 2764.8).toFixed(2) + ' V' : '--');
      [0, 1].forEach(k => { $('g' + k).style.background = g && g[2] >> k & 1 ? '#ffd21a' : ''; $('o' + k).setAttribute('aria-pressed', !!(g && g[1] >> k & 1)); }); return;
    }
    const d4 = S.exp[3] === 'd4', pv = d4 ? g ? g[2] / 10 : null : D.iw ? toC(D.iw) : null, b = D.buf; fill('qL0', D.pwm && D.qw ? GON : GOFF); (d4 ? [S.run ? 'OB30 ON-OFF, 500 ms' : 'STOP', `SP x10 (40001) = ${b[0]}`, `Run (40002) = ${b[1]}`, `PV x10 (40003) = ${b[2]}`, `CV (40004) = ${b[3]} %`, 'PWM Q0.0, chu kỳ 5 s'] : [S.pw ? S.run ? 'MB_SERVER, cổng 502' : 'STOP' : '', `BUFF.data[0] = ${b[0]} %`, `BUFF.data[6] = ${b[6]}`, `IW64 = ${D.iw ?? 0}`, `QW1000 = ${D.qw ?? 0}`, `PWM Q0.0, chu kỳ 1 s`]).forEach((s, i) => txt('c' + i, S.pw ? s : ''));
    txt('p0', D.con ? 'Đã kết nối' : 'Chưa kết nối'); txt('p1', D.ctl ? 'đang điều khiển' : ''); $('ssr').setAttribute('d', D.pwm && D.qw && net.on('Q0.0', 'PLS1') && S.pw ? 'M470 374H554' : 'M470 374L548 338'); txt('hp', `Công suất ra lò: ${Math.round(D.p)} %`);
    $('ht0').setAttribute('stroke', D.f.h > 5 ? '#ff6a2b' : '#6b3a2a'); $('ht1').setAttribute('stroke', D.f.h > 5 ? '#ff6a2b' : '#6b3a2a'); $('gl').setAttribute('opacity', (Math.max(0, D.f.T - 25) / 420).toFixed(2)); txt('ot', D.f.T.toFixed(0) + ' °C');
    const kn = S.form.knob ?? 230; $('k1').setAttribute('transform', `rotate(${kn / 250 * 270 - 135} 1025 150)`); txt('kt', kn + ' °C'); $('k2').setAttribute('transform', `rotate(${D.left / 3600 * 270 - 135} 1025 264)`); txt('km', Math.ceil(Math.max(0, D.left) / 60) + ' phút');
    txt('pv', pv == null ? '--' : pv.toFixed(1) + ' °C'); txt('uu', d4 ? g ? g[3] + ' %' : '--' : D.buf[0] + ' %'); txt('mm', D.M ? D.M.toFixed(1) + ' °C' : '--'); txt('tc', D.Tc ? D.Tc.toFixed(0) + ' s' : '--'); txt('cn', D.con ? 'Ngắt' : 'Connect'); txt('go', d4 ? b[1] === 1 && D.con ? 'STOP' : 'START' : D.ctl ? 'Dừng' : 'Chạy'); txt('fr', D.fr || 'Chưa có khung nào');
  },
  side() {
    const p = S.exp[3] === 'pid', F = S.form, d4 = S.exp[3] === 'd4', cn = `<label>IP PLC<input type="text" id="ip" value="192.168.0.1"></label><label>Port<input type="number" id="pt" value="502"></label><label>Modbus TCP<button id="cn"></button></label>`;
    if (S.exp[3] === 'd3') return `<h2>Giao diện C#</h2><div class="f">${cn}<label>Duty Q0.0 (%)<input type="text" id="du" value="30"></label><label>&nbsp;<button class="p" id="set">SET</button></label></div><div class="lts">${[0, 1].map(k => `<div>I0.${k} <span class="lt" id="g${k}"></span></div>`).join('')}${[0, 1].map(k => `<button class="sw" id="o${k}"><i></i>Q0.${k + 1}</button>`).join('')}</div><div class="kv"><div><span>Analog</span><b class="big" id="av"></b></div></div><svg class="ch" id="ln" style="height:260px"></svg><p>Khung Modbus TCP gần nhất</p><pre id="fr"></pre><div class="f"><label>Biến trở VR1 trên kit (0..10 V)<input type="range" id="vr" min="0" max="10" step=".1" value="${F.vr ?? 5}"></label></div>`;
    return `<h2>Giao diện C#</h2><div class="f"><label>IP PLC<input type="text" id="ip" value="192.168.0.1"></label><label>Port<input type="number" id="pt" value="502"></label><label>Modbus TCP<button id="cn"></button></label><label>Điểm đặt (°C)<input type="${d4 ? 'text' : 'number'}" id="spv" value="${F.spv ?? 100}" min="30" max="220"></label><label>${d4 ? 'Điều khiển' : p ? 'PID' : 'ON-OFF'}<button class="p" id="go"></button></label></div>`
      + (p ? `<div class="f"><label>Kp<input type="number" step="any" id="kp" value="${F.kp ?? .02}"></label><label>Ti (s)<input type="number" step="any" id="ti" value="${F.ti ?? 120}"></label><label>Td (s)<input type="number" step="any" id="td" value="${F.td ?? 20}"></label></div>` : '')
      + `<div class="kv"><div><span>Nhiệt độ đo</span><b class="big" id="pv"></b></div><div><span>${d4 ? 'CV' : 'Điều khiển u'}</span><b class="big" id="uu"></b></div>${p || d4 ? '' : `<div><span>Biên độ M</span><b class="big" id="mm"></b></div><div><span>Chu kỳ Tc</span><b class="big" id="tc"></b></div><button id="tu">Tính PID từ M, Tc</button>`}</div><svg class="ch" id="ln" style="height:290px"></svg><p>Khung Modbus TCP gần nhất</p><pre id="fr"></pre>`
      + `<h3 style="margin-top:18px">Núm trên lò và kit</h3><div class="f"><label>Núm nhiệt độ lò<input type="range" id="knob" min="0" max="250" step="5" value="${F.knob ?? 230}"></label><label>Hẹn giờ (phút)<input type="range" id="min" min="0" max="60" value="${F.min ?? 60}"></label><label>Biến trở VR1 (0..10 V)<input type="range" id="vr" min="0" max="10" step=".1" value="${F.vr ?? 5}"></label></div>`;
  },
  bind() {
    for (const k of ['spv', 'kp', 'ti', 'td', 'knob', 'min', 'vr']) if ($(k)) $(k).oninput = e => { if (!Number.isFinite(+e.target.value)) return; S.form[k] = +e.target.value; if (k === 'min') D.left = e.target.value * 60; save(); };
    $('cn').onclick = () => { if (D.con) { if (D.ctl) $('go').click(); D.con = 0; return; } if (!net.on('ETH', 'PC')) return log('Timeout: chưa cắm cáp mạng.', 1); if (!on()) return log('Timeout: PLC chưa có nguồn hoặc đang STOP.', 1); if ($('ip').value.trim() !== '192.168.0.1' || $('pt').value !== '502') return log('Không kết nối được: PLC ở 192.168.0.1, cổng 502.', 1); D.con = 1; if (S.exp[3][0] === 'd') { D.t0 = D.next = D.t; D.h = []; D.ht = -9; } pass('a'); log('Đã kết nối Modbus TCP.'); };
    if (S.exp[3] === 'd3') { $('set').onclick = () => { const t = $('du').value.trim(); if (!/^\d+$/.test(t) || +t > 100) { pass('er'); return log('Báo lỗi: duty phải là số nguyên từ 0 đến 100.', 1); } if (!D.con) return log('Bấm Connect trước.', 1); this.wreg(0, [+t]); log(`Đã ghi duty ${t} %.`); }; [0, 1].forEach(k => $('o' + k).onclick = () => { if (!D.con) return log('Bấm Connect trước.', 1); this.wreg(1, [D.buf[1] ^ 1 << k]); D.dq = (D.dq || 0) | D.buf[1]; if (D.dq === 3) pass('do'); }); return; }
    if (S.exp[3] === 'd4') { $('go').onclick = () => { if (!D.con) return log('Bấm Connect trước.', 1); if (D.buf[1] === 1) { this.wreg(1, [0]); pass('s'); return log('Đã STOP, CV về 0 %.'); } const t = $('spv').value.trim(), v = +t; if (!t || !Number.isFinite(v) || v < 0 || v > 230) { pass('er'); return log('Báo lỗi: nhiệt độ đặt phải là số từ 0 đến 230 °C.', 1); } if (v > 170) log('Với duty 50 %, lò trên web chỉ lên khoảng 175 °C nên khó đạt điểm đặt này.', 1); D.cyc = 0; this.wreg(0, [Math.round(v * 10), 1]); }; return; }
    $('go').onclick = () => { if (D.ctl) { D.ctl = 0; D.buf[0] = 0; log('Dừng điều khiển, ghi 0 % ra lò.'); return; } if (!D.con) return log('Bấm Connect trước.', 1); D.ctl = 1; D.t0 = D.t; D.next = D.t; D.h = []; D.ht = -9; D.pid = new PidT; D.oo = new OnOff; D.sp0 = null; D.cyc = 0; D.tc0 = null; D.pv0 = 999; D.M = D.Tc = 0; };
    if ($('tu')) $('tu').onclick = () => { if (!D.M || D.cyc < 2) return log('Chờ ít nhất 2 chu kỳ dao động rồi tính.', 1); const [a, b, c] = relayTune(D.M, D.Tc); Object.assign(S.form, { kp: +a.toFixed(4), ti: +b.toFixed(1), td: +c.toFixed(1) }); pass('d'); save(); log(`Kp = ${a.toFixed(4)}, Ti = ${b.toFixed(1)} s, Td = ${c.toFixed(1)} s. Đã điền sẵn cho TN 2.2.`); };
  },
  slow() { if (S.exp[3] === 'd3') { const T = D.h.at(-1)?.[0] ?? 0; return plot('ln', [['AI (V)', 'c1', 2.5]], D.h, 60, 0, 10, Math.max(60, T)); } const T = D.h.at(-1)?.[0] ?? 0, m = Math.max(120, (S.form.spv ?? 100) * 1.25); plot('ln', [['T (°C)', 'c1', 2.5], ['Đặt', 'c2', 1.5], ['u (%)', 'c3', 1.2]], D.h, Math.min(1200, Math.ceil((T + 1) / 300) * 300), 0, Math.ceil(m / 40) * 40, Math.max(Math.ceil((T + 1) / 300) * 300 * (T < 1200), T)); }
};

// ---------- Bài 4 ----------
const MW = [['PLS1', 'mPLS1'], ['PLS2', 'mPLS2'], ['A', 'mA'], ['B', 'mB'], ['5V', 'm5V'], ['12V', 'm12V'], ['GND', 'mGND'], ['USB', 'PC']];
const lab4 = {
  name: 'Card USB', sub: 'STM32, động cơ', sp: [.2, 1, 5], dt: 2,
  exps: {
    card: { n: 'TN 2, 3 Thử card', req: [['USB', 'PC'], ['AO1', 'AI1'], ['AO2', 'AI2']], goal: 'Đọc 8 DI, 2 AI; ghi 8 DO, 2 AO qua USB. Trên panel, AI đọc được một nửa điện áp AO.', t: [['w', 'Cắm đủ 3 dây'], ['a', 'Kết nối card'], ['b', 'Đặt AO1 = 2,0 V, đọc AI1 khoảng 1,0 V'], ['c', 'Nhấn nút, thấy bit DI đổi'], ['d', 'Bật một đèn DO từ máy tính']] },
    pid: { n: 'TN 4 PID vị trí động cơ', req: MW, goal: 'Thử hở trước: duty dương thì counter phải tăng. Sau đó đặt vị trí và chạy PID, lấy mẫu 10 ms.', t: [['w', 'Cắm đủ 8 dây, đúng 5 V và 12 V'], ['a', 'Kết nối card'], ['b', 'Chạy hở duty dương, counter tăng'], ['e', 'PID đứng ở điểm đặt, lệch dưới 10 xung'], ['f', 'Đạt vọt lố dưới 5 %']] },
    d5: { n: 'Đề 5: DI, DO, PWM, AI', hk: 1, req: [['USB', 'PC'], ['VR1', 'AI1']], goal: 'Giao diện C# cho card USB, lấy mẫu 50 ms: 2 DI, 2 DO (nút bấm), 2 PWM (ô nhập), 1 AI quy ra Volt có đồ thị. Phải báo khi không có card.', t: [['nc', 'Rút cáp USB rồi bấm Kết nối: có báo không có card'], ['w', 'Cắm đủ 2 dây'], ['a', 'Kết nối card'], ['di', 'Hiện đúng DI1 và DI2'], ['do', 'Bật được cả hai DO'], ['pw', 'Đặt được cả hai PWM'], ['er', 'Nhập PWM sai: có báo lỗi'], ['ai', 'Xoay VR1, đồ thị thay đổi hơn 1 V']] },
    d6: { n: 'Đề 6: PID vị trí (độ)', hk: 1, req: MW, goal: 'Đặt góc theo độ, 400 xung là 360 độ, lấy mẫu 50 ms. Nhập điểm đặt, Kp, Ki, Kd bằng ô chữ và phải báo lỗi khi nhập sai.', t: [['nc', 'Rút cáp USB rồi bấm Kết nối: có báo không có card'], ['w', 'Cắm đủ 8 dây'], ['a', 'Kết nối card'], ['er', 'Nhập sai: có báo lỗi'], ['e', 'Đứng ở góc đặt, lệch dưới 5 độ'], ['g', 'Đổi góc đặt khi đang chạy, bám lại được']] }
  },
  jacks: [J('AI1', 52, 104, 'AI1', 'ana'), J('AI2', 108, 104, 'AI2', 'ana'), J('VR1', 164, 104, 'VR1', 'ana'), J('AO1', 226, 104, 'AO1', 'ana'), J('AO2', 286, 104, 'AO2', 'ana'), J('12V', 440, 104, '12 V +', 'p'), J('5V', 520, 104, '5 V +', 'p'), J('GND', 600, 104, 'GND', 'g'), J('PLS1', 380, 234, 'PLS1', 'out'), J('PLS2', 450, 234, 'PLS2', 'out'), J('A', 530, 234, 'A', 'enc'), J('B', 600, 234, 'B', 'enc'), J('USB', 60, 234, 'USB card', 'net'), J('PC', 180, 234, 'Máy tính', 'net'), J('m5V', 720, 104, '5V', 'p'), J('m12V', 790, 104, '12V', 'p'), J('mGND', 860, 104, 'GND', 'g'), J('mPLS1', 740, 234, 'PLS1', 'out'), J('mPLS2', 810, 234, 'PLS2', 'out'), J('mA', 900, 234, 'A', 'enc'), J('mB', 970, 234, 'B', 'enc')],
  svg() {
    return zone(16, 16, 640, 568, 'Panel') + `<path d="M330 40V296M30 300H642M330 160H642" stroke="#8a9a9b" stroke-width="2"/><text class="s" x="344" y="186">PWM-PTO CONTROL</text><text class="s" x="344" y="54">Nguồn DC</text><text class="s" x="30" y="186">Cáp USB</text>`
      + `<text class="s" x="34" y="326">DO</text>${range(8, i => lamp('L' + i, 60 + i * 78, 356) + `<text class="s m" x="${60 + i * 78}" y="${391}">DO${i + 1}</text>`).join('')}<text class="s" x="34" y="420">DI (nối sẵn)</text>${range(4, i => btn('BT' + (i + 1), 60 + i * 78, 460, 'BT' + (i + 1), ['#19a04b', '#d42a1e', '#e0b400', '#1668d8'][i]) + swt('SW' + (i + 1), 372 + i * 78, 460, 'SW' + (i + 1)) + `<text class="s m" x="${60 + i * 78}" y="504">DI${i + 1}</text><text class="s m" x="${372 + i * 78}" y="504">DI${i + 5}</text>` + led('iL' + i, 60 + i * 78, 528) + led('iL' + (i + 4), 372 + i * 78, 528)).join('')}`
      + zone(670, 16, 434, 568, 'MOTOR CONTROL') + `<circle cx="886" cy="450" r="124" fill="#33484c"/>${range(24, i => `<path d="M886 332V${i % 6 ? 341 : 350}" stroke="#dfe5e3" stroke-width="3" transform="rotate(${i * 15} 886 450)"/>`).join('')}<circle cx="886" cy="450" r="94" fill="#dfe5e3"/><g id="rot"><path d="M886 450V366" stroke="#d42a1e" stroke-width="12" stroke-linecap="round"/><circle cx="886" cy="450" r="18" fill="#1c2c2f"/></g><text id="ms" class="t" x="690" y="566"></text>`;
  },
  reset() { D = { t: 0, m: new Motor, c: 0, c0: 0, tick: 0, open: 0, du: Array(8).fill(0), ao: [0, 0], ai: [0, 0], di: 0, u: 0, pid: new PidX, h: [], mode: 0, burnt: D.burnt && S.lab === 4 ? D.burnt : 0 }; },
  volt(id) {
    const k = jk(id).k, w = net; if (k === 'net') return 'cổng USB, không đo bằng VOM'; if (!S.pw) return '0 V'; if (k === 'g') return w.on(id, 'GND') ? '0 V (mass)' : 'hở, chưa nối GND'; if (w.on(id, '12V')) return '12.0 V DC'; if (w.on(id, '5V')) return '5.0 V DC';
    for (const j of [1, 2]) { if (w.on(id, 'AO' + j)) return (D.ao[j - 1] / (id[1] === 'I' ? 2 : 1)).toFixed(2) + ' V DC'; if (w.on(id, 'PLS' + j)) return `${(3.3 * D.du[j - 1] / 100).toFixed(2)} V trung bình (PWM ${D.du[j - 1]} %)`; } if (w.on(id, 'VR1')) return val('v4').toFixed(2) + ' V DC';
    if (k === 'enc') { const m = ['mA', 'mB'].find(x => w.on(id, x)); return m && w.on('5V', 'm5V') && w.on('GND', 'mGND') && !D.burnt ? (Math.floor(D.m.x + (m === 'mB' ? 1 : 0)) & 2 ? '5 V' : '0 V') + ' (đổi mức khi trục quay)' : '0 V, encoder chưa có nguồn hoặc hở dây'; } return '0 V';
  },
  step(dt) {
    const s = dt / 1000, w = net; D.t += s; const P = S.pw;
    if (P) for (const [a, b] of [['12V', '5V'], ['12V', 'GND'], ['5V', 'GND']]) if (w.on(a, b)) { S.pw = false; bar(); log(`Chập ${a} với ${b}, nguồn tự ngắt. Rút dây sai rồi bật lại.`, 1); return; }
    if (P && w.on('12V', 'm5V') && w.on('GND', 'mGND') && !D.burnt) { D.burnt = 1; log('Cắm 12 V vào jack 5 V: hỏng encoder! Bấm "Rút hết dây" để thay encoder mới.', 1); }
    let di = 0; range(8, i => di |= +!!(P && (i < 4 ? press['BT' + (i + 1)] : sws['SW' + (i - 3)])) << i);
    const link = P && w.on('USB', 'PC'); if (D.open && !link) { D.open = 0; log('Mất kết nối card USB.', 1); }
    if (!P) { D.du.fill(0); D.ao = [0, 0]; }
    const g = w.on('GND', 'mGND'), vf = g ? w.on('12V', 'm12V') ? 1 : w.on('5V', 'm12V') ? .4 : 0 : 0, pin = n => (w.on('PLS1', n) ? D.du[0] : 0) || (w.on('PLS2', n) ? D.du[1] : 0), eff = P ? (pin('mPLS1') - pin('mPLS2')) * vf : 0;
    const x0 = Math.floor(D.m.x); D.m.step(s, eff); const dx = Math.floor(D.m.x) - x0, enc = P && g && w.on('5V', 'm5V') && !D.burnt;
    if (enc) { if (w.on('A', 'mA') && w.on('B', 'mB')) D.c += dx; else if (w.on('A', 'mB') && w.on('B', 'mA')) D.c -= dx; else if (dx && ['A', 'B'].some(a => w.on(a, 'mA') || w.on(a, 'mB'))) D.jt = 1 - (D.jt || 0); } if (!P) D.c = 0;
    D.tick += dt; if (D.tick < 10) return; D.tick -= 10; if (!D.open) { D.y = 0; return; }
    D.di = di; D.y = ((D.c - D.c0 + (D.jt || 0) + 32768) % 65536 + 65536) % 65536 - 32768;
    [1, 2].forEach(k => { let v = 0; for (const j of [1, 2]) if (w.on('AO' + j, 'AI' + k)) v = D.ao[j - 1] / 2; if (w.on('VR1', 'AI' + k)) v = val('v4'); D.ai[k - 1] = Math.round(v / 3.3 * 4095); });
    if (S.exp[4] === 'd5') {
      if ((D.tk5 = (D.tk5 || 0) + 1) % 5) return; const v = D.ai[0] * 3.3 / 4095; D.h.push([D.t - D.t0, [v]]); if (D.h.length > 1200) D.h.shift(); if (D.di & 1) D.a1 = 1; if (D.di & 2) D.a2 = 1; if (D.a1 && D.a2) pass('di'); if (w.on('VR1', 'AI1')) { D.mx = Math.max(D.mx ?? v, v); D.mn = Math.min(D.mn ?? v, v); if (D.mx - D.mn > 1) pass('ai'); } return;
    }
    if (S.exp[4] === 'd6') {
      if ((D.tk5 = (D.tk5 || 0) + 1) % 5) return; const y = D.y * .9, G = D.G; D.pos = y; D.u = D.mode === 2 ? Math.round(D.pid.u(G[0], y, G[1], G[2], G[3], .05)) : 0; D.du[0] = D.u > 0 ? D.u : 0; D.du[1] = D.u < 0 ? -D.u : 0;
      if (D.mode === 2) { D.h.push([D.t - D.t0, [y, G[0]]]); if (D.h.length > 1200) D.h.shift(); if (Math.abs(G[0] - y) < 5) { if ((D.st += .05) > .6 && Math.abs(G[0] - D.y0) > 45) { pass('e'); if (D.re) pass('g'); } } else D.st = 0; if (Math.abs(G[0] - y) > Math.abs(G[0] - D.y0) * 1.7 + 300) log('Góc chạy xa dần điểm đặt: đảo dây A/B hoặc PLS1/PLS2.', 1); } return;
    }
    if (S.exp[4] === 'pid') {
      const sp = val('spx'); if (D.mode === 2) D.u = Math.round(D.pid.u(sp, D.y, val('kpx'), val('kix'), val('kdx'), .01)); else D.u = D.mode === 1 ? val('ol') : 0; D.du[0] = D.u > 0 ? D.u : 0; D.du[1] = D.u < 0 ? -D.u : 0;
      if (D.mode === 1 && D.u > 5 && D.y - D.y0 > 200) pass('b'); if (D.mode === 1 && D.u > 5 && D.y - D.y0 < -50) log('Duty dương mà counter giảm: đổi chỗ dây A và B (hoặc PLS1 và PLS2) trước khi bật PID.', 1);
      if (D.mode === 1 && Math.abs(D.u) > 5 && Math.abs(D.m.v) > 100 && Math.abs(D.y - D.y0) < 3 && D.t - D.t0 > .6) log('Động cơ quay mà counter đứng yên: kiểm tra dây A, B, 5 V.', 1);
      if (D.mode === 2) {
        D.pk = Math.max(D.pk, (D.y - D.y0) * Math.sign(sp - D.y0)); const go = Math.abs(sp - D.y0); if (Math.abs(sp - D.y) < 10 && go >= 100) { D.st += .01; if (D.st > .5) { pass('e'); D.os = Math.max(0, D.pk / go - 1) * 100; if (D.os < 5) pass('f'); } } else D.st = 0;
        if (D.sp0 !== sp) { D.sp0 = sp; D.y0 = D.y; D.pk = 0; D.st = 0; D.os = null; D.t0 = D.t; D.h = []; } if (Math.abs(sp - D.y) > go * 1.7 + 300) log('Vị trí chạy xa dần điểm đặt: hồi tiếp dương, hai dây A/B hoặc PLS1/PLS2 bị đảo.', 1);
      }
      if (D.mode) { D.h.push([D.t - D.t0, [D.y, D.mode === 2 ? sp : D.y]]); if (D.h.length > 3000) D.h.shift(); }
    } else { if (Math.abs(D.ao[0] - 2) < .06 && Math.abs(D.ai[0] * 3.3 / 4095 - 1) < .05) pass('b'); if (D.di) pass('c'); if (D.du.some(x => x > 0)) pass('d'); }
  },
  view() {
    range(8, i => { fill('L' + i, S.pw && D.du[i] ? (D.du[i] > 60 ? LON : '#b0392f') : LOFF); fill('iL' + i, (i < 4 ? press['BT' + (i + 1)] : sws['SW' + (i - 3)]) && S.pw ? GON : GOFF); }); $('rot').setAttribute('transform', `rotate(${(D.m.x * .9 % 360).toFixed(1)} 886 450)`); txt('ms', D.burnt ? 'Encoder đã hỏng' : `${Math.round(D.m.v / 400 * 60)} vòng/phút`);
    txt('cn', D.open ? 'Ngắt' : 'Kết nối'); const y = D.y ?? 0;
    if (S.exp[4] === 'card') { [0, 1].forEach(k => { txt('v' + k, D.ao[k].toFixed(2) + ' V'); txt('i' + k, (D.ai[k] * 3.3 / 4095).toFixed(2) + ' V'); }); txt('db', D.open ? D.di.toString(2).padStart(8, '0') : '--------'); document.querySelectorAll('[data-do]').forEach(b => b.setAttribute('aria-pressed', D.du[b.dataset.do] > 0)); }
    else if (S.exp[4] === 'd5') { txt('av', D.open ? (D.ai[0] * 3.3 / 4095).toFixed(3) + ' V' : '--'); [0, 1].forEach(k => { $('g' + k).style.background = D.open && D.di >> k & 1 ? '#ff3b2f' : ''; $('o' + k).setAttribute('aria-pressed', D.du[k] > 0); }); }
    else if (S.exp[4] === 'd6') { txt('yy', D.open ? (y * .9).toFixed(1) + '°' : '--'); txt('ux', (D.u || 0) + ' %'); txt('g2', D.mode === 2 ? 'Stop' : 'Start'); }
    else { txt('yy', D.open ? y : '--'); txt('ux', (D.u || 0) + ' %'); txt('os', D.os == null ? '--' : D.os.toFixed(1) + ' %'); txt('g1', D.mode === 1 ? 'Dừng' : 'Chạy hở'); txt('g2', D.mode === 2 ? 'Dừng' : 'Chạy PID'); }
    const w = v => [v >> 8, v], q = v => [v >> 24, v >> 16, v >> 8, v], m = D.ao.map(v => Math.round(v * 1000));
    txt('fr', D.open ? `Card gửi (13 byte)  ${hex([D.di, 0, 0, ...w(y), ...q(D.ai[0]), ...q(D.ai[1])])}\nPC gửi (15 byte)    ${hex([14, 78, ...D.du, ...w(m[0]), ...w(m[1]), 0])}` : 'Chưa kết nối');
  },
  side() {
    const F = S.form, tail = `<svg class="ch" id="ln" style="height:270px"></svg><p>Khung USB gần nhất</p><pre id="fr"></pre>`, cn = `<label>USB Device Connection<button class="p" id="cn"></button></label>`;
    if (S.exp[4] === 'd5') return `<h2>Giao diện C#</h2><div class="f">${cn}<label>PWM.0 (%)<input type="text" id="w0" value="0"></label><label>PWM.1 (%)<input type="text" id="w1" value="0"></label><label>&nbsp;<button id="set">Đặt PWM</button></label></div><div class="lts">${[0, 1].map(k => `<div>DI${k + 1} <span class="lt" id="g${k}"></span></div>`).join('')}${[0, 1].map(k => `<button class="sw" id="o${k}"><i></i>DO${k + 1}</button>`).join('')}</div><div class="kv"><div><span>AI1</span><b class="big" id="av"></b></div></div>${tail}<p>PWM.0 ra đèn DO4, PWM.1 ra đèn DO7 vì hai chân này có timer.</p><div class="f"><label>Biến trở VR1 trên panel (giả định 0..3,3 V)<input type="range" id="v4" min="0" max="3.3" step=".05" value="1"></label></div>`;
    if (S.exp[4] === 'd6') return `<h2>Giao diện C#</h2><div class="f">${cn}${[['Đặt (độ)', 180], ['Kp', .3], ['Ki', .3], ['Kd', .01]].map(([n, v], i) => `<label>${n}<input type="text" id="q${i}" value="${v}"></label>`).join('')}</div><div class="row"><button id="set">Set</button><button class="p" id="g2"></button></div><div class="kv"><div><span>Vị trí</span><b class="big" id="yy"></b></div><div><span>Duty u</span><b class="big" id="ux"></b></div></div>${tail}`;
    return `<h2>Giao diện C#</h2>` + (S.exp[4] === 'card'
      ? `<div class="f"><label>VID 0483, PID 5762<button class="p" id="cn"></button></label><label>AO1<input type="range" id="a0" min="0" max="3.3" step=".05" value="0"></label><label>AO2<input type="range" id="a1" min="0" max="3.3" step=".05" value="0"></label><label>Duty khi bật DO (%)<input type="range" id="dt" min="10" max="100" step="10" value="100"></label></div><div class="kv">${['AO1', 'AI1', 'AO2', 'AI2'].map((n, i) => `<div><span>${n}</span><b class="big" id="${i % 2 ? 'i' : 'v'}${i >> 1}"></b></div>`).join('')}<div><span>DI8 ... DI1</span><b class="big" id="db"></b></div></div><p>Bật tắt DO</p><div class="row">${range(8, i => `<button class="sw" data-do="${i}"><i></i>DO${i + 1}</button>`).join('')}</div>`
      : `<div class="f"><label>Card USB<button id="cn"></button></label><label>Duty chạy hở (%)<input type="number" id="ol" value="${F.ol ?? 20}" min="-100" max="100"></label><label>&nbsp;<button id="g1"></button></label><label>Đặt (xung)<input type="number" id="spx" value="${F.spx ?? 1000}"></label></div><div class="f"><label>Kp<input type="number" step="any" id="kpx" value="${F.kpx ?? .5}"></label><label>Ki<input type="number" step="any" id="kix" value="${F.kix ?? 0}"></label><label>Kd<input type="number" step="any" id="kdx" value="${F.kdx ?? 0}"></label><label>&nbsp;<button class="p" id="g2"></button></label><label>&nbsp;<button id="z0">Xóa counter</button></label></div><div class="kv"><div><span>Counter (xung)</span><b class="big" id="yy"></b></div><div><span>Duty u</span><b class="big" id="ux"></b></div><div><span>Vọt lố</span><b class="big" id="os"></b></div></div><svg class="ch" id="ln" style="height:290px"></svg>`) + `<p>Khung USB gần nhất</p><pre id="fr"></pre>`;
  },
  bind() {
    $('cn').onclick = () => { if (D.open) { D.open = 0; D.mode = 0; D.du.fill(0); return; } if (!S.pw || !net.on('USB', 'PC')) { pass('nc'); return log('Không tìm thấy card: kiểm tra nguồn và cáp USB.', 1); } D.open = 1; D.t0 = D.t; D.h = []; if (S.exp[4] === 'd6') { D.c0 = D.c; D.G = [0, 1, 2, 3].map(i => +$('q' + i).value || 0); } pass('a'); log('Đã kết nối card USB.'); };
    const need = f => () => D.open ? f() : log('Kết nối card trước.', 1);
    if (S.exp[4] === 'd5') { [0, 1].forEach(k => $('o' + k).onclick = need(() => { D.du[k] = D.du[k] ? 0 : 100; if (D.du[k]) D['z' + k] = 1; if (D.z0 && D.z1) pass('do'); })); $('set').onclick = () => { const v = [$('w0').value.trim(), $('w1').value.trim()]; if (v.some(t => !/^\d+$/.test(t) || +t > 100)) { pass('er'); return log('Báo lỗi: PWM phải là số nguyên từ 0 đến 100.', 1); } if (!D.open) return log('Kết nối card trước.', 1); D.du[3] = +v[0]; D.du[6] = +v[1]; if (D.du[3] && D.du[6]) pass('pw'); }; return; }
    if (S.exp[4] === 'd6') {
      const rd = () => { const t = [0, 1, 2, 3].map(i => $('q' + i).value.trim()), v = t.map(Number); if (t.some(x => !x) || v.some(x => !Number.isFinite(x)) || v.slice(1).some(x => x < 0) || Math.abs(v[0]) > 29000) { pass('er'); log('Báo lỗi: giá trị nhập không hợp lệ (phải là số, Kp, Ki, Kd không âm).', 1); return null; } return v; };
      $('set').onclick = () => { const v = rd(); if (!v) return; if (D.mode === 2 && v[0] !== D.G[0]) { D.re = 1; D.y0 = D.pos; D.st = 0; } D.G = v; }; $('g2').onclick = need(() => { if (D.mode === 2) { D.mode = 0; D.du.fill(0); return; } const v = rd(); if (!v) return; D.G = v; D.mode = 2; D.h = []; D.t0 = D.t; D.y0 = D.y * .9; D.st = 0; D.re = 0; D.pid = new PidX; }); return;
    }
    if ($('a0')) { [0, 1].forEach(k => $('a' + k).oninput = e => { if (!D.open) { e.target.value = 0; return log('Kết nối card trước.', 1); } D.ao[k] = +e.target.value; }); document.querySelectorAll('[data-do]').forEach(b => b.onclick = need(() => { const i = b.dataset.do; D.du[i] = D.du[i] ? 0 : val('dt'); })); $('dt').oninput = () => D.du = D.du.map(x => x ? val('dt') : 0); return; }
    for (const k of ['ol', 'spx', 'kpx', 'kix', 'kdx']) $(k).oninput = e => { S.form[k] = +e.target.value; save(); };
    const go = m => need(() => { D.mode = D.mode === m ? 0 : m; D.h = []; D.t0 = D.t; D.y0 = D.y; D.pk = 0; D.st = 0; D.os = null; D.sp0 = val('spx'); D.pid = new PidX; if (!D.mode) D.du.fill(0); });
    $('g1').onclick = go(1); $('g2').onclick = go(2); $('z0').onclick = need(() => { D.c0 = D.c; D.jt = 0; D.y0 = 0; D.h = []; D.t0 = D.t; });
  },
  slow() { if (S.exp[4] === 'card') return; if (S.exp[4] === 'd5') { const T = D.h.at(-1)?.[0] ?? 0; return plot('ln', [['AI (V)', 'c1', 2.5]], D.h, 20, 0, 4, Math.max(20, T)); } const T = D.h.at(-1)?.[0] ?? 0, a = D.h.flatMap(s => s[1]), hi = Math.max(100, ...a), lo = Math.min(0, ...a), k = 10 ** Math.floor(Math.log10(hi - lo)), st = k * (hi - lo > 5 * k ? 2 : hi - lo > 2 * k ? 1 : .5); plot('ln', D.mode === 1 ? [['Vị trí', 'c1', 2.5]] : [['Vị trí', 'c1', 2.5], ['Đặt', 'c2', 1.5]], D.h, Math.max(2, Math.min(10, T)), Math.floor(lo / st) * st, Math.ceil(hi * 1.02 / st) * st, Math.max(2, T)); }
};
const LABS = { 1: lab1, 2: lab2, 3: lab3, 4: lab4 };

// ---------- khung chung ----------
const press = {}, sws = {}, ex = () => L.exps[S.exp[S.lab]], key = () => S.lab + S.exp[S.lab], W = () => S.w[key()] ??= [], jk = id => L.jacks.find(j => j.id === id);
const same = (a, b) => a[0] === b[0] && a[1] === b[1] || a[0] === b[1] && a[1] === b[0];
const save = () => { try { localStorage.setItem('ee3017', JSON.stringify(S)); } catch { } };
function kit() {
  $('kit').setAttribute('viewBox', '0 0 1120 600');
  $('kit').innerHTML = L.svg() + `<g id="js">${L.jacks.map(j => `<g class="j" data-j="${j.id}" tabindex="0" role="button" aria-label="Lỗ cắm ${j.l || j.id}"><circle cx="${j.x}" cy="${j.y}" r="22" fill="transparent"/><circle class="r" cx="${j.x}" cy="${j.y}" r="11" fill="${COL[j.k]}"/><circle cx="${j.x}" cy="${j.y}" r="5" fill="#111"/></g>`).join('')}</g><g id="ws"></g><path id="pv0" fill="none" stroke="#d43d0b" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 9" pointer-events="none"/><g>${L.jacks.filter(j => j.l).map(j => `<text class="lb" x="${j.x}" y="${j.y + j.dy}">${j.l}</text>`).join('')}</g>`;
}
function wires() {
  const w = W(); net = new Net(w.filter(x => !x[2]));
  $('ws').innerHTML = w.map(([a, b], i) => {
    const p = jk(a), q = jk(b), d = Math.hypot(p.x - q.x, p.y - q.y), s = 24 + d * .16 + (i % 5) * 7, up = p.y > 470 && q.y > 470 ? -1 : 1;
    const k = p.k === 'p' || p.k === 'g' ? p.k : q.k === 'p' || q.k === 'g' ? q.k : p.id[0] === 'Q' ? 'out' : q.id[0] === 'Q' ? 'out' : p.k, y = z => Math.min(596, Math.max(6, z.y + s * up));
    let path = `M${p.x} ${p.y}C${p.x + (q.x - p.x) * .15} ${y(p)} ${q.x - (q.x - p.x) * .15} ${y(q)} ${q.x} ${q.y}`;
    const o = [p, q].find(z => /^Q/.test(z.id)), n = [p, q].find(z => /^I/.test(z.id));
    if (S.lab === 1 && o && n) { const g = +n.id.slice(-1) % 4 * 7; path = `M${o.x} ${o.y}Q${o.x} ${462 + g / 3} ${o.x - 16} ${462 + g / 3}H${50 - g}Q${30 - g / 2} ${462 + g / 3} ${30 + 3 - g / 2} ${440}V214Q${33 - g / 2} ${194 + g / 3} ${56} ${194 + g / 3}H${n.x - 16}Q${n.x} ${194 + g / 3} ${n.x} ${n.y}`; }
    else if ((S.lab === 1 || S.exp[3] === 'd3' && S.lab === 3) && p.y !== q.y) path = `M${p.x} ${p.y}C${p.x} ${(p.y * 2 + q.y) / 3 + 14} ${q.x} ${(q.y * 2 + p.y) / 3 - 14} ${q.x} ${q.y}`;
    return `<path class="wh" data-w="${i}" d="${path}"/><path class="wr" data-w="${i}" d="${path}" stroke="${COL[k]}"><title>${esc(a)} nối ${esc(b)} (bấm để rút)</title></path>` + [p, q].map(z => `<circle cx="${z.x}" cy="${z.y}" r="7" fill="${COL[k]}" pointer-events="none"/>`).join('');
  }).join('');
  const rq = ex().req, ok = rq.filter(([a, b]) => net.on(a, b)), exn = w.filter(x => !rq.some(r => same(r, x)));
  $('wn').textContent = `Bảng đấu dây: đúng ${ok.length}/${rq.length}${exn.length ? `, thừa ${exn.length}` : ''}`;
  $('wt').tBodies[0].innerHTML = rq.map(r => `<tr><td>${esc(nm(r[0]))}</td><td>${esc(nm(r[1]))}</td><td class="${net.on(...r) ? 'ok' : ''}">${net.on(...r) ? 'đã nối' : 'chưa nối'}</td></tr>`).join('') + exn.map(r => `<tr><td>${esc(nm(r[0]))}</td><td>${esc(nm(r[1]))}</td><td>dây thừa</td></tr>`).join('');
  const full = ok.length === rq.length && !exn.length; if (full && !S.flt) pass('w'); $('wd').hidden = !!S.flt || !!S.ex;
  if (S.flt && full) { const t = Math.round((Date.now() - S.flt) / 1000); S.flt = 0; log(`Đã sửa đúng chỗ hỏng, hết ${Math.floor(t / 60)} phút ${t % 60} giây.`); bar(); wires(); }
}
const nm = i => i[0] === 'm' ? i.slice(1) + ' (động cơ)' : jk(i)?.l || i;
const hint = () => { $('hint').textContent = sel ? `Đang cầm đầu dây ở ${nm(sel)}. Thả hoặc bấm vào lỗ thứ hai để cắm, bấm lại lỗ này để bỏ.` : 'Nối dây: kéo từ lỗ này thả sang lỗ kia, hoặc bấm lần lượt hai lỗ. Rút dây: bấm vào giữa dây. Trên điện thoại, vuốt ngang ở chỗ trống để xem hết panel.'; document.querySelectorAll('.j').forEach(e => e.classList.toggle('sel', e.dataset.j === sel)); if (!sel) $('pv0')?.setAttribute('d', ''); };
const setW = (w, q) => { undo.push(W()); S.w[key()] = w; if (S.pw && !q) log('Vừa đổi dây khi kit đang có điện. Ở phòng lab phải tắt nguồn trước.'); wires(); save(); };
function jack(id) {
  if (!sel) sel = id; else if (sel === id) sel = null; else {
    const n = [sel, id], [a, b] = n.map(i => jk(i).k); sel = null;
    if (a !== b && (a === 'ac' || b === 'ac')) log('Không cắm được: một đầu là 220 V, đầu kia là mạch điều khiển. Nối thật là cháy PLC và giật điện.', 1);
    else if (a !== b && (a === 'net' || b === 'net')) log('Không cắm được: đầu cáp truyền thông khác loại với lỗ cắm tín hiệu.', 1);
    else if (!W().some(w => same(w, n))) setW([...W(), n]);
  } hint();
}
const cnt = k => { const [l, e] = [k[0], k.slice(1)], t = LABS[l].exps[e].t; return [t.filter(([x]) => S.done[k + x]).length, t.length]; };
function opts() { for (const o of $('exp').options) { const [a, b] = cnt(S.lab + o.value); o.textContent = `${L.exps[o.value].n} (${a}/${b})`; } }
const tests = () => { $('tests').innerHTML = ex().t.map(([k, s]) => `<li class="${S.done[S.lab + S.exp[S.lab] + k] ? 'ok' : ''}">${s}</li>`).join(''); opts(); const c = cnt(key()); $('tn').textContent = `${c[0]}/${c[1]}`; };
function bar() {
  $('tabs').innerHTML = [1, 2, 3, 4].map(i => `<button role="tab" aria-selected="${i === S.lab}" data-l="${i}"><b><em>Bài ${i}:</em> ${LABS[i].name.replace('-', '\u2011')}</b><span>${LABS[i].sub}</span></button>`).join(''); $('auto').hidden = !!S.ex || !!S.flt; $('flt').textContent = S.flt ? 'Xem chỗ hỏng' : 'Tập dò lỗi'; $('rnd').hidden = !!S.ex; $('flt').hidden = !!S.ex;
  $('pw').setAttribute('aria-pressed', S.pw); $('rn').setAttribute('aria-pressed', S.run); $('rn').hidden = S.lab === 4; $('rn').lastChild.textContent = S.run ? 'PLC RUN' : 'PLC STOP';
}
function open() {
  L = LABS[S.lab]; if (!L.exps[S.exp[S.lab]]) S.exp[S.lab] = Object.keys(L.exps)[0]; sel = null; undo = []; for (const k in press) press[k] = 0; for (const k in sws) sws[k] = 0; logs = []; $('log').innerHTML = '';
  S.w[key()] = W().filter(w => jk(w[0]) && jk(w[1])).map(w => w.slice(0, 2)); S.flt = 0; vm = null; if (S.ex && S.exk !== key()) { S.ex = 0; log('Đã thoát bài thi thử vì bạn chuyển sang bài khác.'); }
  const op = f => Object.entries(L.exps).filter(([, e]) => !!e.hk === f).map(([k, e]) => `<option value="${k}" ${k === S.exp[S.lab] ? 'selected' : ''}>${e.n}</option>`).join('');
  $('exp').innerHTML = `<optgroup label="Thí nghiệm">${op(false)}</optgroup>${op(true) ? `<optgroup label="Đề thi thí nghiệm HK222">${op(true)}</optgroup>` : ''}`;
  $('goal').textContent = ex().goal; bar(); L.reset(); kit(); tests(); wires(); hint();
  $('side').innerHTML = L.side(); L.bind?.(); $('spd').innerHTML = `<span>Tốc độ</span>${L.sp.map(v => `<button data-sp="${v}" aria-pressed="${S.sp[S.lab] === v}">×${String(v).replace('.', ',')}</button>`).join('')}`;
  const c = $('ln') && S.lab > 2; if (c) { $('ln').insertAdjacentHTML('afterend', '<div class="row"><button id="csv">Copy số liệu đồ thị</button></div>'); $('csv').onclick = csv; }
  const src = $('src'); if (src) src.onkeydown = e => { if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); src.setRangeText('   ', src.selectionStart, src.selectionEnd, 'end'); src.oninput({ target: src }); } };
  if (S.lab === 2) { const b = $('kit').parentNode; b.scrollLeft = b.scrollWidth * .4; } else $('kit').parentNode.scrollLeft = 0;
  log(W().length ? 'Đã khôi phục dây bạn cắm lần trước ở thí nghiệm này.' : `Panel chưa có dây. Kéo từ lỗ này sang lỗ kia để nối${S.pw ? '' : ', xong bấm "Nguồn kit"'}.`); save();
}
const errLine = m => { const n = +/Dòng (\d+)/.exec(m)?.[1], a = $('src'); if (!n || !a) return; const l = a.value.split('\n'), p = l.slice(0, n - 1).join('\n').length + (n > 1); a.focus({ preventScroll: true }); a.setSelectionRange(p, p + (l[n - 1]?.length ?? 0)); a.scrollTop = Math.max(0, (n - 5) * 20); };
function csv() {
  const h = S.lab === 4 ? S.exp[4] === 'd5' ? ['t (s)', 'AI (V)'] : ['t (s)', S.exp[4] === 'd6' ? 'vi tri (do)' : 'vi tri (xung)', 'dat'] : S.exp[3] === 'd3' ? ['t (s)', 'AI (V)'] : ['t (s)', 'T (do C)', 'dat (do C)', 'u (%)'];
  if (!D.h.length) return log('Chưa có số liệu, chạy thử trước đã.', 1); const t = [h.join('\t'), ...D.h.map(x => [x[0], ...x[1]].map(v => (+v).toFixed(3)).join('\t'))].join('\n');
  const ok = () => log(`Đã copy ${D.h.length} dòng, dán thẳng vào Excel được. Đây là số liệu mô phỏng, không dùng làm số đo trong báo cáo.`), bk = () => { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); const r = document.execCommand('copy'); a.remove(); r ? ok() : log('Trình duyệt không cho copy.', 1); };
  navigator.clipboard?.writeText ? navigator.clipboard.writeText(t).then(ok, bk) : bk();
}
function submit(late) { const [a, b] = cnt(key()), t = Math.min(3000, Math.round((3e6 - (S.ex - Date.now())) / 1000)); S.ex = 0; log(`${late ? 'Hết giờ. ' : 'Đã nộp bài. '}Đạt ${a}/${b} mục trong ${Math.floor(t / 60)} phút ${t % 60} giây.${a < b ? ' Mục chưa đạt là mục còn trống ở danh sách bên trên.' : ''}`); bar(); wires(); save(); }
function fault() {
  if (S.flt) { const b = W().findIndex(w => w[2]); if (b >= 0) { document.querySelectorAll(`#ws .wr[data-w="${b}"]`).forEach(e => e.classList.add('bad')); log(`Dây đứt ngầm: ${nm(W()[b][0])} tới ${nm(W()[b][1])}. Rút dây đó rồi cắm dây mới.`, 1); } else log('Có hai dây bị cắm tráo đầu. So lại với bảng đấu dây.', 1); $('wd').hidden = false; $('wd').open = true; return; }
  const w = ex().req.map(r => [...r]), i = Math.random() * w.length | 0, m = w.map((x, k) => k).filter(k => k !== i && jk(w[k][1]).k === jk(w[i][1]).k && jk(w[k][0]).k === jk(w[i][0]).k && !w.some(y => y !== w[k] && y !== w[i] && (y[1] === w[k][1] || y[1] === w[i][1])));
  if (m.length && Math.random() < .4) { const k = m[Math.random() * m.length | 0]; [w[i][1], w[k][1]] = [w[k][1], w[i][1]]; } else w[i][2] = 1;
  setW(w, 1); L.reset(); S.flt = Date.now(); S.pw = true; bar(); wires(); if (!S.flt) return fault(); log('Kit có một chỗ hỏng: đứt ngầm một dây hoặc tráo hai dây. Chạy thử, dùng VOM tìm ra rồi cắm lại cho đúng.');
}
$('tabs').onclick = e => { const b = e.target.closest('[data-l]'); if (b) { S.lab = +b.dataset.l; open(); } };
$('exp').onchange = e => { S.exp[S.lab] = e.target.value; open(); };
$('rnd').onclick = () => { const a = [[2, 'd1'], [2, 'd2'], [3, 'd3'], [3, 'd4'], [4, 'd5'], [4, 'd6']], [l, e] = a[Math.random() * 6 | 0]; S.lab = l; S.exp[l] = e; for (const k in S.done) if (k.startsWith(l + e)) delete S.done[k]; S.w[l + e] = []; S.ex = Date.now() + 3e6; S.exk = l + e; S.pw = false; open(); log(`Bốc thăm trúng ${LABS[l].exps[e].n}. Bắt đầu tính 50 phút.`); save(); };
$('tmr').onclick = () => submit(); $('flt').onclick = fault; $('again').onclick = () => { for (const [k] of ex().t) delete S.done[key() + k]; D = {}; S.flt = 0; S.w[key()] = W().map(w => w.slice(0, 2)); undo = []; kit(); for (const k in sws) sws[k] = 0; L.reset(); bar(); tests(); wires(); hint(); log('Đã làm lại từ đầu, dây vẫn giữ nguyên.'); save(); };
let vm = null; $('vom').onclick = () => { const o = $('vom').getAttribute('aria-pressed') !== 'true'; $('vom').setAttribute('aria-pressed', o); vm = null; sel = null; hint(); document.querySelectorAll('.j.v').forEach(e => e.classList.remove('v')); $('vr0').hidden = !o; $('vr0').textContent = 'VOM: bấm vào một lỗ cắm để đo so với 0 V.'; };
const vomOn = () => $('vom').getAttribute('aria-pressed') === 'true', probe = id => { vm = id; document.querySelectorAll('.j').forEach(e => e.classList.toggle('v', e.dataset.j === id)); };
$('spd').onclick = e => { const b = e.target.closest('[data-sp]'); if (!b) return; S.sp[S.lab] = +b.dataset.sp; $('spd').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); save(); };
$('hold').onclick = () => { hold = !hold; $('hold').setAttribute('aria-pressed', hold); if (!hold) for (const i of [1, 2, 3, 4]) if (press['BT' + i]) down('BT' + i, 0); };
$('pw').onclick = () => { S.pw = !S.pw; bar(); save(); }; $('rn').onclick = () => { S.run = !S.run; bar(); save(); };
$('auto').onclick = () => { setW(ex().req.map(r => [...r]), 1); }; $('clr').onclick = () => { setW([]); if (D.burnt) { D.burnt = 0; log('Đã thay encoder mới.'); } }; $('undo').onclick = () => { if (undo.length) { S.w[key()] = undo.pop(); wires(); save(); } };
let hold = false; const K = $('kit'), flip = id => { sws[id] = !sws[id]; const e = $('k' + id); e.setAttribute('y', +e.getAttribute('y') + (sws[id] ? -18 : 18)); e.parentNode.setAttribute('aria-checked', sws[id]); };
const down = (id, v) => { const e = K.querySelector(`[data-b="${id}"] .cap`); if (v) { press[id] = 1; press['t' + id] = performance.now(); e.setAttribute('r', 11); } else setTimeout(() => { press[id] = 0; e?.setAttribute('r', 15); }, Math.max(0, 150 - (performance.now() - press['t' + id]))); };
const at = e => { const m = K.getScreenCTM(), x = (e.clientX - m.e) / m.a, y = (e.clientY - m.f) / m.d; return { x, y }; };
const near = (p, d) => { let b = null; for (const j of L.jacks) { const q = Math.hypot(j.x - p.x, j.y - p.y); if (q < d) { d = q; b = j.id; } } return b; };
let drag = null;
const line = p => { const a = jk(sel); if (a) $('pv0').setAttribute('d', `M${a.x} ${a.y}Q${(a.x + p.x) / 2} ${Math.max(a.y, p.y) + 20} ${p.x} ${p.y}`); };
K.addEventListener('pointerdown', e => { if (e.button) return; const p = at(e), id = near(p, 20); if (!id) return; if (vomOn()) { probe(id); return; } drag = { id, p, had: sel, moved: false, pid: e.pointerId }; e.target.releasePointerCapture?.(e.pointerId); if (!sel) { sel = id; hint(); } });
K.addEventListener('touchstart', e => { if (near(at(e.touches[0]), 20)) e.preventDefault(); }, { passive: false });
addEventListener('pointermove', e => { if (!sel) return; const p = at(e); if (drag && !drag.moved && Math.hypot(p.x - drag.p.x, p.y - drag.p.y) > 9) { drag.moved = true; if (drag.had && drag.had !== drag.id) { sel = drag.id; hint(); } } if (drag || e.pointerType === 'mouse') { const n = near(p, 24); line(n && n !== sel ? jk(n) : p); } });
addEventListener('pointerup', e => { if (!drag || e.pointerId !== drag.pid) return; const d = drag; drag = null; if (d.moved) { const t = near(at(e), 30); if (t && t !== sel) jack(t); else { sel = null; hint(); } } else if (d.had) jack(d.id); });
addEventListener('pointercancel', () => { if (drag) { drag = null; sel = null; hint(); } });
K.addEventListener('pointerdown', e => { const b = e.target.closest('[data-b]'); if (b) { const id = b.dataset.b; if (hold) { down(id, !press[id]); return; } down(id, 1); const up = () => { down(id, 0); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); }; addEventListener('pointerup', up); addEventListener('pointercancel', up); } });
K.addEventListener('click', e => { if (e.target.closest('[data-j]') || near(at(e), 20)) return; const s = e.target.closest('[data-s]'), w = e.target.closest('[data-w]'); if (s) flip(s.dataset.s); else if (w && !vomOn()) setW(W().filter((_, i) => i !== +w.dataset.w)); });
K.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const t = e.target; if (t.dataset.j) vomOn() ? probe(t.dataset.j) : jack(t.dataset.j); else if (t.dataset.s) flip(t.dataset.s); else if (t.dataset.b && !e.repeat) down(t.dataset.b, 1); else return; e.preventDefault(); });
K.addEventListener('keyup', e => { if (e.target.dataset?.b && (e.key === 'Enter' || e.key === ' ')) down(e.target.dataset.b, 0); });
$('sw').innerHTML = [
  ['Bài 1: S7-1200', 'TIA Portal (STEP 7 Basic hoặc Professional)', 'Cáp mạng tới PLC', 'S7-PLCSIM đi kèm; CPU đặt firmware từ V4.0'],
  ['Bài 2: S7-200', 'STEP 7-Micro/WIN V4.0 SP9', 'Visual Studio (C# WinForms), cáp PC/PPI, Hercules để xem ký tự COM', 'Web này chạy trực tiếp file STL'],
  ['Bài 3: Modbus TCP, lò nhiệt', 'TIA Portal', 'Visual Studio (C# WinForms, Chart)', 'Modbus Slave hoặc web này thay PLC và lò'],
  ['Bài 4: card USB STM32', 'STM32CubeMX, Keil MDK, ST-Link', 'Visual Studio, LibUsbDotNet 2.2.8 (có trong tài liệu lab)', 'Biên dịch được firmware; phần động cơ thử trên web này']
].map(r => `<tr>${r.map((c, i) => `<td data-l="${['', 'Lập trình', 'Máy tính', 'Ở nhà'][i]}">${c}</td>`).join('')}</tr>`).join('');

let last = 0, acc = 0, sl = 0;
function loop(n) {
  const d = Math.min(100, n - last); last = n; acc += d * S.sp[S.lab]; let k = 0; const dt = L.dt; while (acc >= dt && k++ < 1200) { L.step(dt); acc -= dt; } if (k >= 1200) acc = 0;
  L.view(); if (n - sl > 120) { sl = n; L.slow?.(); const m = S.ex - Date.now(); $('tmr').hidden = !S.ex; if (S.ex) { if (m <= 0) submit(1); else txt('tmr', `Nộp bài (còn ${Math.floor(m / 6e4)}:${String(Math.floor(m / 1e3) % 60).padStart(2, '0')})`); } if (vm && vomOn() && jk(vm)) txt('vr0', `VOM tại ${nm(vm)}: ${L.volt(vm)}`); } requestAnimationFrame(loop);
}
const start = d => { try { const o = d?.S ?? JSON.parse(localStorage.getItem('ee3017')); if (o) for (const k in S) if (o[k] !== undefined && typeof o[k] === typeof S[k]) S[k] = typeof S[k] === 'object' ? { ...S[k], ...o[k] } : o[k]; if (o?.stlLoaded) S.stlLoaded = o.stlLoaded; } catch { } if (!LABS[S.lab]) S.lab = 1; open(); requestAnimationFrame(loop); };
window.claude?.hot?.snapshot?.(() => ({ S }));
window.lab = { S, get D() { return D; }, get logs() { return logs; }, get wires() { return W(); } };
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
