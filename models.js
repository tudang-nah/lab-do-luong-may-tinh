// Mô hình và thuật toán của các bài lab, tách khỏi giao diện để kiểm tra riêng được.
class Net { // nối dây = gộp các lỗ cắm thành một nút điện
  constructor(w) { this.p = {}; for (const [a, b] of w) this.p[this.f(a)] = this.f(b); }
  f(a) { this.p[a] ??= a; while (this.p[a] !== a) a = this.p[a]; return a; }
  on(a, b) { return this.f(a) === this.f(b); }
}
class Belt { // TN 2.1: bản JS của FB SensorSimulation, gọi mỗi 100 ms
  constructor() { this.q = []; this.p = [0, 0, 0]; this.cb = [0, 0, 0]; }
  tick(b, fast) {
    let L = 0; [40, 80, 120].forEach((v, i) => { if (b[i] && !this.p[i]) L = v; this.p[i] = b[i]; });
    if (L && this.q.length < 10) { const e = this.q.at(-1); this.q.push({ h: e ? Math.min(0, e.h - e.L - 10) : 0, L }); }
    for (const s of this.q) s.h += fast ? 2 : 1;
    this.cb = [0, 50, 100].map(x => +this.q.some(s => s.h > x && s.h - s.L <= x));
    if (this.q.length && this.q[0].h - this.q[0].L > 100) this.q.shift();
  }
}
class Sorter { // TN 2.2: bản JS của FB_PhanLoai (đếm n12, n23)
  constructor() { this.a = this.b = 0; this.p = [0, 0, 0]; this.off = [0, 0, 0]; this.cnt = [0, 0, 0]; this.last = null; }
  scan(c, t) {
    const up = i => c[i] && !this.p[i], dn = !c[0] && this.p[0]; this.last = null;
    if (up(0)) this.a++; if (up(1)) { this.a--; this.b++; } if (up(2)) this.b--;
    if (dn) { const k = this.a > 0 ? 0 : this.b > 0 ? 1 : 2; this.cnt[k]++; this.off[k] = t + 2000; this.last = k; }
    this.p = [...c]; return this.off.map(x => +(t < x));
  }
}
class Chase { // TN 1.2: bản JS của FB_ChaseLED
  constructor() { this.mode = 0; this.n = 0; this.pat = 0; this.t0 = 0; this.p = [0, 0]; }
  scan(b1, b2, t) {
    if (b1 && !this.p[0]) { this.mode = 1; this.n = 1; this.pat = 1; this.t0 = t; }
    else if (b2 && !this.p[1]) { this.mode = 2; this.n = 1; this.pat = 128; this.t0 = t; }
    this.p = [b1, b2]; this.end = 0;
    if (this.mode && t - this.t0 >= (this.mode === 1 ? 1000 : 500)) {
      this.t0 = t; if (this.n >= 8) { this.end = this.mode; this.mode = 0; } else { this.n++; this.pat = this.mode === 1 ? this.pat << 1 & 255 : this.pat >> 1; }
    }
    return this.mode ? this.pat : t % 2000 < 1000 ? 255 : 0;
  }
}
class Furnace { // tham số giả định: quán tính dây đốt 12 s, buồng 150 s, trễ 3 s, 100 % ứng 300 °C trên nhiệt độ phòng
  constructor() { this.T = 25; this.h = 0; this.d = Array(60).fill(25); this.cut = 0; this.acc = 0; }
  step(dt, u, knob) {
    if (this.T > knob) this.cut = 1; else if (this.T < knob - 6) this.cut = 0;
    this.h += dt / 12 * ((this.cut ? 0 : u) - this.h); this.T += dt / 150 * (25 + 3 * this.h - this.T);
    this.acc += dt; while (this.acc >= .05) { this.acc -= .05; this.d.push(this.T); this.d.shift(); }
  }
  get pv() { return this.d[0]; }
  get iw() { return Math.round(5529.6 + this.pv * 44.2368); }
}
const toC = iw => -125 + 500 / (27648 - 5529.6) * iw;
class OnOff { constructor() { this.on = 0; } u(sp, pv) { const e = sp - pv; if (e > 3) this.on = 1; else if (e < -3) this.on = 0; return this.on * 100; } }
class PidT { // u(k) = Kp[e + Ts/Ti*tổng e + Td/Ts*(e - e1)], chống bão hòa tích phân
  constructor() { this.s = 0; this.e1 = null; }
  u(sp, pv, Kp, Ti, Td, Ts) {
    const e = sp - pv, d = this.e1 == null ? 0 : (e - this.e1) / Ts; this.e1 = e;
    const f = s => Kp * (e + (Ti > 0 ? Ts / Ti * s : 0) + Td * d), u = f(this.s + e);
    if ((u < 1 || e < 0) && (u > 0 || e > 0)) this.s += e;
    return 100 * Math.max(0, Math.min(1, f(this.s)));
  }
}
const relayTune = (M, Tc) => { const p = 75 * Math.PI / 180, al = 6, Kp = 2 / (Math.PI * M) * Math.cos(p), Td = Tc / (4 * Math.PI) * (Math.tan(p) + Math.sqrt(4 / al + Math.tan(p) ** 2)); return [Kp, al * Td, Td]; };
class Motor { // tham số giả định: 30 xung/s cho mỗi % duty, hằng số thời gian 45 ms, vùng chết 3 %
  constructor() { this.x = 0; this.v = 0; }
  step(dt, u) { const k = Math.abs(u) < 3 ? 0 : u; this.v += dt / .045 * (30 * k - this.v); this.x += this.v * dt; }
}
class PidX { // PID vị trí: tích phân hình thang, bão hòa ±100 %
  constructor() { this.i = 0; this.e1 = null; }
  u(sp, y, Kp, Ki, Kd, Ts) {
    const e = sp - y; if (Math.abs(e) <= 1) { this.e1 = e; return 0; } this.e1 ??= e;
    const tr = this.i + Ki * Ts * (e + this.e1) / 2, u = Kp * e + tr + Kd * (e - this.e1) / Ts; this.e1 = e;
    if (Math.abs(u) <= 100) this.i = tr; return Math.max(-100, Math.min(100, u));
  }
}
if (typeof module !== 'undefined') module.exports = { Net, Belt, Sorter, Chase, Furnace, toC, OnOff, PidT, relayTune, Motor, PidX };
