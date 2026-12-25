// Trình thông dịch STL S7-200 (phần lệnh dùng trong Bài 2). Thời gian t tính bằng ms.
class S7 {
  constructor(src) {
    this.m = {}; for (const k of ['V', 'M', 'I', 'Q', 'SM']) this.m[k] = new Uint8Array(1024);
    this.tv = Array(256).fill(0); this.tb = Array(256).fill(0); this.te = {}; this.cv = Array(256).fill(0); this.cb = Array(256).fill(0);
    this.edge = {}; this.att = {}; this.tx = []; this.t = 0; this.ac = [0, 0, 0, 0]; this.first = 1; this.ie = 0; this.blk = {};
    let cur = null;
    src.split('\n').forEach((raw, i) => {
      const l = raw.replace(/\/\/.*/, '').trim(); if (!l) return;
      if (/^ORGAN/i.test(l)) cur = this.blk.MAIN = [];
      else if (/^INTERRUPT_BLOCK/i.test(l)) cur = this.blk[l.split(/\s+/)[1].split(':')[0].toUpperCase()] = [];
      else if (/^SUBROUTINE_BLOCK/i.test(l)) throw Error(`Dòng ${i + 1}: web chưa hỗ trợ chương trình con`);
      else if (/^(END_|BEGIN|TITLE|VAR)/i.test(l)) return;
      else if (/^Network/i.test(l)) { cur ??= this.blk.MAIN = []; cur.push({ o: 'NW', n: i + 1 }); }
      else {
        cur ??= this.blk.MAIN = [];
        const p = l.match(/^(\S+)\s*(.*)$/);
        cur.push({ o: p[1].toUpperCase(), a: p[2] ? p[2].split(',').map(s => s.trim().replace(/^[a-z]+(?=[\d.])/, x => x.toUpperCase())) : [], n: i + 1 });
      }
    });
    if (!this.blk.MAIN) throw Error('Không thấy khối MAIN');
    const ok = /^(NW|(LD|A|O)([BWD](<>|>=|<=|=|>|<))|LDN?|AN?|ON?|ALD|OLD|LPS|LRD|LPP|EU|ED|NOT|=|S|R|TON|TOF|CTU|MOV[BWD]|INC[BWD]|DEC[BWD]|[-+*/][ID]|MUL|DIV|ANDB|ORB|XORB|ATCH|DTCH|ENI|DISI|XMT|CRETI|CRET|END)$/;
    for (const b in this.blk) for (const x of this.blk[b]) if (!ok.test(x.o)) throw Error(`Dòng ${x.n}: lệnh ${x.o} web chưa hỗ trợ`);
  }
  loc(a) {
    const g = /^(SM|V|M|I|Q)(B|W|D)?(\d+)(?:\.([0-7]))?$/.exec(a); if (!g || +g[3] > 1020) throw Error(`địa chỉ sai "${a}"`);
    return { r: this.m[g[1]], z: g[2], b: +g[3], i: g[4] };
  }
  bit(a) {
    if (/^T\d+$/.test(a)) return this.tb[+a.slice(1)];
    if (/^C\d+$/.test(a)) return this.cb[+a.slice(1)];
    const l = this.loc(a); if (l.i === undefined) throw Error(`cần địa chỉ bit, gặp "${a}"`);
    return l.r[l.b] >> l.i & 1;
  }
  setb(a, v) { const l = this.loc(a); if (l.i === undefined) throw Error(`cần địa chỉ bit, gặp "${a}"`); l.r[l.b] = l.r[l.b] & ~(1 << l.i) | (v << l.i); }
  rd(a) {
    if (/^'.'$/.test(a)) return a.charCodeAt(1);
    if (/^16#/.test(a)) return parseInt(a.slice(3), 16);
    if (/^2#/.test(a)) return parseInt(a.slice(2), 2);
    if (/^[-+]?\d+$/.test(a)) return +a;
    if (/^T\d+$/.test(a)) return this.tv[+a.slice(1)];
    if (/^C\d+$/.test(a)) return this.cv[+a.slice(1)];
    if (/^AC[0-3]$/.test(a)) return this.ac[+a[2]];
    const l = this.loc(a), n = { B: 1, W: 2, D: 4 }[l.z]; if (!n) throw Error(`toán hạng sai "${a}"`);
    let v = 0; for (let k = 0; k < n; k++) v = v * 256 + l.r[l.b + k];
    return n > 1 && v >= 2 ** (8 * n - 1) ? v - 2 ** (8 * n) : v;
  }
  wr(a, v) {
    if (/^AC[0-3]$/.test(a)) { this.ac[+a[2]] = v; return; }
    const l = this.loc(a), n = { B: 1, W: 2, D: 4 }[l.z]; if (!n) throw Error(`toán hạng sai "${a}"`);
    v = Math.trunc(v); for (let k = n - 1; k >= 0; k--) { l.r[l.b + k] = ((v % 256) + 256) % 256; v = Math.floor(v / 256); }
  }
  run(name) {
    let st = [], lp = [];
    const cmp = { '=': (a, b) => a === b, '<>': (a, b) => a !== b, '>=': (a, b) => a >= b, '<=': (a, b) => a <= b, '>': (a, b) => a > b, '<': (a, b) => a < b };
    for (const x of this.blk[name]) {
      const { o, a, n } = x;
      try {
        if (o === 'NW') { st = []; lp = []; continue; }
        const c = /^(LD|A|O)[BWD](<>|>=|<=|=|>|<)$/.exec(o), T = st.length - 1;
        if (c) { const v = +cmp[c[2]](this.rd(a[0]), this.rd(a[1])); if (c[1] === 'LD') st.push(v); else if (c[1] === 'A') st[T] &= v; else st[T] |= v; continue; }
        if (o === 'LD' || o === 'LDN') { st.push(this.bit(a[0]) ^ +(o === 'LDN')); continue; }
        if (['ENI', 'DISI', 'CRETI', 'CRET', 'END'].includes(o) && !st.length) { if (o === 'ENI') this.ie = 1; if (o === 'DISI') this.ie = 0; continue; }
        if (!st.length) throw Error('thiếu lệnh LD ở đầu network');
        if (o === 'A' || o === 'AN') st[T] &= this.bit(a[0]) ^ +(o === 'AN');
        else if (o === 'O' || o === 'ON') st[T] |= this.bit(a[0]) ^ +(o === 'ON');
        else if (o === 'ALD') { const v = st.pop(); st[T - 1] &= v; }
        else if (o === 'OLD') { const v = st.pop(); st[T - 1] |= v; }
        else if (o === 'LPS') lp.push(st[T]);
        else if (o === 'LRD') st[T] = lp.at(-1);
        else if (o === 'LPP') st[T] = lp.pop();
        else if (o === 'NOT') st[T] ^= 1;
        else if (o === 'EU' || o === 'ED') { const v = st[T], p = this.edge[n] ?? (o === 'EU' ? 0 : 0); this.edge[n] = v; st[T] = o === 'EU' ? +(v && !p) : +(p && !v); }
        else if (o === '=') this.setb(a[0], st[T]);
        else if (o === 'TON' || o === 'TOF') {
          const k = +a[0].slice(1), pt = this.rd(a[1]);
          const res = [32, 96].includes(k) ? 1 : (k >= 33 && k <= 36) || (k >= 97 && k <= 100) ? 10 : 100, go = o === 'TON' ? st[T] : !st[T] && (this.tb[k] || this.te[k] != null);
          if (o === 'TOF' && st[T]) { this.tb[k] = 1; this.tv[k] = 0; this.te[k] = null; }
          else if (!go) { this.tv[k] = 0; this.tb[k] = 0; this.te[k] = null; }
          else {
            this.te[k] ??= this.t; this.tv[k] = Math.min(32767, Math.floor((this.t - this.te[k]) / res));
            if (o === 'TON') this.tb[k] = +(this.tv[k] >= pt); else if (this.tv[k] >= pt) { this.tb[k] = 0; this.te[k] = null; }
          }
        }
        else if (o === 'CTU') {
          const k = +a[0].slice(1), r = st.pop(), u = st[T - 1], p = this.edge[n] ?? 0; this.edge[n] = u;
          if (r) this.cv[k] = 0; else if (u && !p) this.cv[k] = Math.min(32767, this.cv[k] + 1);
          this.cb[k] = +(this.cv[k] >= this.rd(a[1]));
        }
        else if (!st[T]) continue;
        else if (o === 'S' || o === 'R') {
          const k = this.rd(a[1]);
          if (/^[TC]\d+$/.test(a[0])) for (let j = 0; j < k; j++) { const q = +a[0].slice(1) + j; if (a[0][0] === 'T') { this.tv[q] = this.tb[q] = 0; this.te[q] = null; } else this.cv[q] = this.cb[q] = 0; }
          else { const l = this.loc(a[0]); if (l.i === undefined) throw Error(`cần địa chỉ bit, gặp "${a[0]}"`); for (let j = 0; j < k; j++) { const q = l.b * 8 + +l.i + j, m = 1 << (q % 8); if (o === 'S') l.r[q >> 3] |= m; else l.r[q >> 3] &= ~m; } }
        }
        else if (/^MOV/.test(o)) this.wr(a[1], this.rd(a[0]));
        else if (/^INC/.test(o)) this.wr(a[0], this.rd(a[0]) + 1);
        else if (/^DEC/.test(o)) this.wr(a[0], this.rd(a[0]) - 1);
        else if (/^[-+*/][ID]$/.test(o)) {
          const u = this.rd(a[0]), v = this.rd(a[1]); if (o[0] === '/' && !u) throw Error('chia cho 0');
          this.wr(a[1], { '+': v + u, '-': v - u, '*': v * u, '/': Math.trunc(v / (u || 1)) }[o[0]]);
        }
        else if (o === 'MUL') { const b = +a[1].slice(2), w = 'VW' + (b + 2); this.wr(a[1], this.rd(w) * this.rd(a[0])); }
        else if (o === 'DIV') { const b = +a[1].slice(2), q = this.rd('VW' + (b + 2)), d = this.rd(a[0]); if (!d) throw Error('chia cho 0'); this.wr('VW' + (b + 2), Math.trunc(q / d)); this.wr('VW' + b, q % d); }
        else if (o === 'ANDB') this.wr(a[1], this.rd(a[1]) & this.rd(a[0]));
        else if (o === 'ORB') this.wr(a[1], this.rd(a[1]) | this.rd(a[0]));
        else if (o === 'XORB') this.wr(a[1], this.rd(a[1]) ^ this.rd(a[0]));
        else if (o === 'ATCH') { const b = a[0].toUpperCase(); if (!this.blk[b]) throw Error(`không có khối ${b}`); this.att[+a[1]] = b; }
        else if (o === 'DTCH') delete this.att[+a[0]];
        else if (o === 'ENI') this.ie = 1;
        else if (o === 'DISI') this.ie = 0;
        else if (o === 'XMT') { const l = this.loc(a[0]), k = l.r[l.b]; this.tx.push(String.fromCharCode(...l.r.slice(l.b + 1, l.b + 1 + k))); }
        else if (/^(CRETI?|END)$/.test(o)) return;
      } catch (e) { throw Error(/^Dòng/.test(e.message) ? e.message : `Dòng ${n} (${o} ${(a || []).join(', ')}): ${e.message}`); }
    }
  }
  scan(dt) { this.m.SM[0] = 1 | this.first << 1 | (this.t % 1000 < 500) << 5; this.run('MAIN'); this.first = 0; this.t += dt; }
  rx(ch) { this.m.SM[2] = ch.charCodeAt(0); if (this.ie && this.att[8]) this.run(this.att[8]); }
}
if (typeof module !== 'undefined') module.exports = { S7 };
