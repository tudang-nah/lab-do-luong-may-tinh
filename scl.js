// Trình chạy SCL rút gọn cho Bài 1 (S7-1200). Đọc nguồn: FB, FC, DB, OB. OB "Main" chạy mỗi vòng quét, OB khác chạy mỗi 100 ms.
class SCL {
  constructor(src, tags) {
    this.I = new Uint8Array(1024); this.Q = new Uint8Array(1024); this.M = new Uint8Array(1024); this.t = 0; this.ot = 0; this.steps = 0;
    this.tags = {}; for (const [n, a] of tags) this.tags[n.toLowerCase()] = a;
    this.fb = {}; this.fc = {}; this.db = {}; this.ob = []; this.types = {}; this.lex(src); this.p = 0; const later = [];
    while (this.tk.v !== '<hết>') {
      const k = this.kw(); this.next();
      if (['FUNCTION_BLOCK', 'FUNCTION', 'ORGANIZATION_BLOCK', 'DATA_BLOCK', 'TYPE'].includes(k)) {
        const name = this.name(), b = { name, secs: {}, vars: {}, k }; if (k === 'FUNCTION') { this.need(':'); b.ret = this.type(); }
        if (k === 'DATA_BLOCK') { this.dblock(b); continue; }
        if (k === 'TYPE') this.err('web chưa hỗ trợ kiểu PLC (TYPE)');
        this.head(b); this.need('BEGIN'); const st = this.p; let d = 0; while (this.kw() !== 'END_' + k) { if (this.tk.v === '<hết>') this.err(`thiếu END_${k}`); this.next(); } later.push([b, st]); this.next();
        (k === 'FUNCTION_BLOCK' ? this.fb : this.fc)[name.toLowerCase()] = b; if (k === 'ORGANIZATION_BLOCK') this.ob.push(b);
      } else { this.p--; this.err(`cần tên khối, gặp "${this.tk.v}"`); }
    }
    for (const [b, st] of later) { this.p = st; this.b = b; b.body = this.stmts(['END_' + b.k]); }
    if (!this.ob.length) throw Error('Chưa có ORGANIZATION_BLOCK "Main" nên không có gì để chạy');
    for (const n in this.db) { const d = this.db[n]; d.o = d.fb ? this.inst({ fb: d.fb }) : this.mk(d.vars); for (const f of d.init) f(d.o); }
  }
  // ---- tách từ ----
  lex(s) {
    s = s.replace(/\(\*[\s\S]*?\*\)/g, m => m.replace(/[^\n]/g, ' ')).replace(/\{[^}]*\}/g, m => m.replace(/[^\n]/g, ' '));
    const re = /\s+|\/\/[^\n]*|(?:LTIME|TIME|T)#[-\d][\w.]*|(?:[A-Za-z]+#)?(?:16|8|2)#[0-9A-Fa-f_]+|[A-Za-z]+#-?\d+(?:\.\d+)?|\d+\.\d+(?:[eE][-+]?\d+)?|\d+(?:[eE][-+]?\d+)?|"[^"]*"|'[^']*'|%[IQMX][BWDX]?\d+(?:\.\d)?(?::P)?|#?[A-Za-z_À-ỹ][\wÀ-ỹ]*|:=|=>|<=|>=|<>|\*\*|\.\.|\+=|-=|\*=|\/=|[-+*\/()\[\]:;,.<>=&#]/gyi; let line = 1; this.T = [];
    while (re.lastIndex < s.length) { const i = re.lastIndex, m = re.exec(s); if (!m) throw Error(`Dòng ${line}: ký tự lạ "${s[i]}"`); const v = m[0]; if (!/^(\s|\/\/)/.test(v)) this.T.push({ v, n: line }); line += v.split('\n').length - 1; }
    this.T.push({ v: '<hết>', n: line });
  }
  get tk() { return this.T[this.p]; }
  kw(o = 0) { return (this.T[this.p + o]?.v ?? '').toUpperCase(); }
  next() { return this.T[this.p++]; }
  err(m) { throw Error(`Dòng ${this.tk.n}: ${m}`); }
  need(v) { if (this.kw() !== v && v === ';' && this.p) throw Error(`Dòng ${this.T[this.p - 1].n}: thiếu dấu ";" ở cuối lệnh`); if (this.kw() !== v) this.err(`cần "${v}", gặp "${this.tk.v}"`); return this.next(); }
  eat(v) { if (this.kw() === v) { this.p++; return true; } return false; }
  name() { return this.next().v.replace(/^"|"$/g, ''); }
  // ---- khai báo ----
  type() {
    if (this.eat('ARRAY')) { this.need('['); const lo = this.konst(); this.need('..'); const hi = this.konst(); this.need(']'); this.need('OF'); return { arr: [lo, hi], of: this.type() }; }
    if (this.eat('STRUCT')) { const v = {}; while (!this.eat('END_STRUCT')) { this.decl(v); } return { st: v }; }
    const t = this.next().v; if (t[0] === '"') return { fb: t.slice(1, -1).toLowerCase() };
    const u = t.toUpperCase().replace(/^IEC_TIMER$/, 'TON_TIME'), g = /^(TON|TOF|TP|TONR)(_L?TIME)?$/.exec(u); if (g) return { fb: '$' + g[1] };
    if (/^(R|F)_TRIG$/.test(u)) return { fb: '$' + u }; const c = /^(CTUD?|CTD)(_\w+)?$/.exec(u); if (c) return { fb: '$' + c[1] }; if (u === 'IEC_COUNTER') return { fb: '$CTU' };
    if (!/^(BOOL|S?INT|U?S?D?INT|UINT|USINT|UDINT|DINT|BYTE|WORD|DWORD|REAL|LREAL|TIME|VOID|CHAR)$/.test(u)) { this.p--; this.err(`kiểu dữ liệu "${t}" web chưa hỗ trợ`); } return u;
  }
  konst() { const f = this.expr(); return f.g({}); }
  decl(v) { const ns = [this.name()]; while (this.eat(',')) ns.push(this.name()); if (this.eat('AT')) this.err('web chưa hỗ trợ AT'); this.need(':'); const t = this.type(); let i; if (this.eat(':=')) { if (this.eat('[')) { i = []; do i.push(this.konst()); while (this.eat(',')); this.need(']'); } else i = this.konst(); } this.need(';'); for (const n of ns) v[n.toLowerCase()] = { t, i, n }; }
  head(b) {
    this.b = b; for (; ;) {
      const k = this.kw(); if (k === 'TITLE') { const n = this.tk.n; while (this.tk.n === n) this.next(); continue; }
      if (/^(VERSION|AUTHOR|FAMILY|NAME)$/.test(k)) { this.next(); this.need(':'); this.next(); if (this.kw() === '.') { this.next(); this.next(); } continue; }
      if (!/^VAR/.test(k)) return; this.next(); const s = this.eat('CONSTANT') ? 'CONSTANT' : k; this.eat('RETAIN'); this.eat('NON_RETAIN'); const v = {}; while (!this.eat('END_VAR')) this.decl(v); for (const n in v) { v[n].s = s; b.vars[n] = v[n]; }
    }
  }
  dblock(b) {
    b.init = []; this.b = b; for (; ;) {
      const k = this.kw(); if (k === 'VERSION') { this.next(); this.need(':'); this.next(); } else if (/^(NON_)?RETAIN$/.test(k) || k === ';') this.next();
      else if (k === 'BEGIN') { this.next(); break; } else if (/^VAR/.test(k)) { this.next(); this.eat('RETAIN'); while (!this.eat('END_VAR')) this.decl(b.vars); } else if (k === 'STRUCT') { b.vars = this.type().st; this.eat(';'); }
      else b.fb = this.type().fb ?? this.err('kiểu DB không hợp lệ');
    }
    while (!this.eat('END_DATA_BLOCK')) { const st = this.stmt(true); if (st) b.init.push(o => st({ self: o, tmp: o })); } this.db[b.name.toLowerCase()] = b;
  }
  // ---- dữ liệu ----
  zero(t, i) { if (t.arr) { const o = { $lo: t.arr[0], $a: [] }; for (let k = t.arr[0]; k <= t.arr[1]; k++) o.$a.push(this.zero(t.of, Array.isArray(i) ? i[k - t.arr[0]] : undefined)); return o; } if (t.st) return this.mk(t.st); if (t.fb) return this.inst(t); return i ?? (t === 'BOOL' ? false : 0); }
  mk(v) { const o = {}; for (const n in v) o[n] = this.zero(v[n].t, v[n].i); return o; }
  inst(t) { if (t.fb[0] === '$') return { $k: t.fb, in: false, pt: 0, q: false, et: 0, cv: 0, clk: false, pv: 0 }; const b = this.fb[t.fb]; if (!b) throw Error(`Không tìm thấy FUNCTION_BLOCK "${t.fb}"`); const v = {}; for (const n in b.vars) if (!/TEMP|CONST/.test(b.vars[n].s)) v[n] = b.vars[n]; const o = this.mk(v); o.$b = b; return o; }
  fit(t, v) {
    if (typeof t !== 'string') return v; const w = { SINT: [8, 1], INT: [16, 1], DINT: [32, 1], USINT: [8], UINT: [16], UDINT: [32], BYTE: [8], WORD: [16], DWORD: [32], CHAR: [8] }[t]; if (t === 'BOOL') return !!v; if (!w) return +v;
    const m = 2 ** w[0]; v = ((Math.trunc(+v) % m) + m) % m; return w[1] && v >= m / 2 ? v - m : v;
  }
  abs(a, n) {
    const g = /^%?([IQM])([BWDX])?(\d+)(?:\.([0-7]))?(:P)?$/i.exec(a); if (!g) throw Error(`Dòng ${n}: địa chỉ "${a}" không hợp lệ`); const r = this[g[1].toUpperCase()], b = +g[3], k = (g[2] || '').toUpperCase(); if (b > 1019) throw Error(`Dòng ${n}: địa chỉ "${a}" quá lớn`);
    if (g[4] !== undefined) { const i = +g[4]; return { t: 'BOOL', g: () => !!(r[b] >> i & 1), s: (_, v) => { r[b] = v ? r[b] | 1 << i : r[b] & ~(1 << i); } }; }
    const z = { B: 1, W: 2, D: 4 }[k]; if (!z) throw Error(`Dòng ${n}: địa chỉ "${a}" thiếu .bit`);
    return { t: { B: 'BYTE', W: 'WORD', D: 'DWORD' }[k], g: () => { let v = 0; for (let j = 0; j < z; j++) v = v * 256 + r[b + j]; return v; }, s: (_, v) => { for (let j = z - 1; j >= 0; j--) { r[b + j] = v % 256; v = Math.floor(v / 256); } } };
  }
  // ---- biến ----
  ref() {
    const k = this.next(), n = k.n; let v = k.v, cur; if (v[0] === '%') return this.abs(v, n); const q = v[0] === '"', id = v.replace(/^[#"]|"$/g, '').toLowerCase(), loc = this.b?.vars[id];
    if (loc && !q) { const c = loc.s === 'VAR_TEMP' || this.b.k === 'FUNCTION' || this.b.k === 'ORGANIZATION_BLOCK' ? 'tmp' : 'self'; if (loc.s === 'CONSTANT') { const x = loc.i; cur = { t: loc.t, g: () => x }; } else cur = { t: loc.t, g: e => e[c][id], s: (e, x) => { e[c][id] = x; } }; }
    else if (this.b?.k === 'FUNCTION' && id === this.b.name.toLowerCase()) cur = { t: this.b.ret, g: e => e.ret, s: (e, x) => { e.ret = x; } };
    else if (q && this.tags[id]) return this.abs(this.tags[id], n);
    else if (q && this.db[id]) { const d = this.db[id]; cur = { t: d.fb ? { fb: d.fb } : { st: d.vars }, g: () => d.o }; }
    else throw Error(`Dòng ${n}: chưa khai báo ${q ? `tag hoặc DB ${v}` : v}`);
    for (; ;) {
      if (this.kw() === '[') { this.next(); const i = this.expr(), a = cur; this.need(']'); if (!a.t.arr) this.err('biến này không phải mảng'); cur = { t: a.t.of, g: e => { const o = a.g(e), x = i.g(e) - o.$lo; if (!(x in o.$a)) throw Error(`Dòng ${n}: chỉ số mảng ${x + o.$lo} vượt giới hạn`); return o.$a[x]; }, s: (e, v) => { const o = a.g(e), x = i.g(e) - o.$lo; if (!(x in o.$a)) throw Error(`Dòng ${n}: chỉ số mảng ${x + o.$lo} vượt giới hạn`); o.$a[x] = v; } }; }
      else if (this.kw() === '.' && !(cur.t.fb?.[0] === '$' && /^(TON|TOF|TP|TONR)$/.test(this.kw(1)) && this.kw(2) === '(')) {
        this.next(); const f = this.name().toLowerCase(), a = cur; if (/^%x\d+$/.test(f)) this.err('web chưa hỗ trợ truy cập lát cắt %X'); let t;
        if (a.t.fb?.[0] === '$') { t = { q: 'BOOL', in: 'BOOL', clk: 'BOOL', et: 'TIME', pt: 'TIME', cv: 'INT', pv: 'INT', qu: 'BOOL', qd: 'BOOL' }[f]; } else t = (a.t.fb ? this.fb[a.t.fb]?.vars : a.t.st)?.[f]?.t; if (!t) { this.p--; this.err(`không có thành phần "${f}"`); }
        const key = f === 'qu' ? 'q' : f; cur = { t, g: e => a.g(e)[key], s: (e, v) => { a.g(e)[key] = v; } };
      } else return cur;
    }
  }
  args() { const a = []; this.need('('); while (!this.eat(')')) { let n = null, o = false; if (/^[A-Z_]\w*$/.test(this.kw()) && [':=', '=>'].includes(this.kw(1))) { n = this.next().v.toLowerCase(); o = this.next().v === '=>'; } a.push({ n, o, x: o ? this.ref() : this.expr() }); if (this.kw() !== ')') this.need(','); } return a; }
  call(r, a, n, meth) {
    const t = r.t; if (!t.fb) throw Error(`Dòng ${n}: không gọi được biến này`);
    if (t.fb[0] === '$') {
      for (const x of a) if (x.n && !['in', 'pt', 'q', 'et', 'clk', 'cu', 'cd', 'r', 'ld', 'pv', 'cv', 'qu', 'qd'].includes(x.n)) throw Error(`Dòng ${n}: tham số "${x.n}" không có`); const kind = meth || t.fb.slice(1);
      return e => { const o = r.g(e), i = {}; for (const x of a) if (!x.o) i[x.n] = x.x.g(e); this.std(kind, o, i); for (const x of a) if (x.o) x.x.s(e, o[{ qu: 'q' }[x.n] ?? x.n]); };
    }
    const b = this.fb[t.fb]; if (!b) throw Error(`Dòng ${n}: không có FB "${t.fb}"`); for (const x of a) if (!b.vars[x.n]) throw Error(`Dòng ${n}: FB "${b.name}" không có tham số "${x.n}"`);
    return e => { const o = r.g(e); for (const x of a) if (!x.o) o[x.n] = this.fit(b.vars[x.n].t, x.x.g(e)); this.exec(b, o); for (const x of a) { if (x.o) x.x.s(e, this.fit(x.x.t, o[x.n])); else if (b.vars[x.n].s === 'VAR_IN_OUT') x.x.s?.(e, o[x.n]); } };
  }
  exec(b, self) { const v = {}; for (const n in b.vars) if (b.vars[n].s === 'VAR_TEMP' || b.k !== 'FUNCTION_BLOCK') v[n] = b.vars[n]; const e = { self, tmp: this.mk(v), ret: b.ret === 'BOOL' ? false : 0 }; this.run(b.body, e); return e; }
  run(l, e) { for (const s of l) { if (++this.steps > 2e5) throw Error('Vòng quét chạy quá lâu, có thể là vòng lặp vô hạn (PLC thật sẽ báo lỗi time-out)'); const r = s(e); if (r) return r; } }
  std(k, o, i) {
    if (k === 'R_TRIG') { o.q = i.clk && !o.clk; o.clk = !!i.clk; return; } if (k === 'F_TRIG') { o.q = !i.clk && o.clk; o.clk = !!i.clk; return; }
    if (/^CT/.test(k)) { if (i.pv !== undefined) o.pv = i.pv; if (i.cu && !o.pcu) o.cv++; if (i.cd && !o.pcd) o.cv--; o.pcu = i.cu; o.pcd = i.cd; if (i.r) o.cv = 0; if (i.ld) o.cv = o.pv; o.q = k === 'CTD' ? o.cv <= 0 : o.cv >= o.pv; o.qd = o.cv <= 0; return; }
    if (i.pt !== undefined) o.pt = i.pt; const x = i.in ?? o.in, up = x && !o.in; o.in = !!x;
    if (k === 'TON') { if (!x) { o.et = 0; o.q = false; o.s = null; } else { if (up || o.s == null) o.s = this.t; o.et = Math.min(o.pt, this.t - o.s); o.q = o.et >= o.pt; } }
    else if (k === 'TOF') { if (x) { o.q = true; o.s = null; o.et = 0; } else if (o.q) { o.s ??= this.t; o.et = Math.min(o.pt, this.t - o.s); if (o.et >= o.pt) o.q = false; } }
    else if (k === 'TP') { if (up && !o.q && o.s == null) { o.s = this.t; o.q = true; } if (o.s != null) { o.et = Math.min(o.pt, this.t - o.s); if (o.et >= o.pt) { o.q = false; if (!x) { o.s = null; o.et = 0; } } } }
    else if (k === 'TONR') { if (i.r) { o.et = 0; o.q = false; o.s = null; } else { if (x) { if (o.s != null) o.et = Math.min(o.pt, o.et + this.t - o.s); o.s = this.t; } else o.s = null; o.q = o.et >= o.pt; } }
  }
  // ---- câu lệnh ----
  stmts(end) { const l = []; while (!end.includes(this.kw())) { if (this.tk.v === '<hết>') this.err(`thiếu ${end[0]}`); if (/^(END_|THEN$|ELSE$|ELSIF$|UNTIL$)/.test(this.kw()) && this.kw() !== 'END_REGION') this.err(`gặp ${this.tk.v} nhưng đang chờ ${end[0]}`); const s = this.stmt(); if (s) l.push(s); } return l; }
  bool() { const x = this.expr(); if (x.t !== 'BOOL') this.err('điều kiện phải là kiểu Bool'); return x; }
  stmt() {
    const k = this.kw(), n = this.tk.n; if (this.eat(';')) return; if (k === 'REGION') { while (this.tk.n === n) this.next(); return; } if (this.eat('END_REGION')) return;
    if (this.eat('IF')) { const c = []; let els = []; do { const x = this.bool(); this.need('THEN'); c.push([x, this.stmts(['END_IF', 'ELSIF', 'ELSE'])]); } while (this.eat('ELSIF')); if (this.eat('ELSE')) els = this.stmts(['END_IF']); this.need('END_IF'); this.need(';'); return e => { for (const [x, l] of c) if (x.g(e)) return this.run(l, e); return this.run(els, e); }; }
    if (this.eat('CASE')) {
      const x = this.expr(), c = []; let els = []; this.need('OF'); while (!['END_CASE', 'ELSE'].includes(this.kw())) { const r = []; do { const a = this.konst(); r.push([a, this.eat('..') ? this.konst() : a]); } while (this.eat(',')); this.need(':'); const l = []; while (!['END_CASE', 'ELSE'].includes(this.kw()) && !/^-?\d/.test(this.kw()) && !([':', ',', '..'].includes(this.kw(1)))) { const s = this.stmt(); if (s) l.push(s); } c.push([r, l]); }
      if (this.eat('ELSE')) { this.eat(':'); els = this.stmts(['END_CASE']); } this.need('END_CASE'); this.need(';'); return e => { const v = x.g(e); for (const [r, l] of c) if (r.some(([a, b]) => v >= a && v <= b)) return this.run(l, e); return this.run(els, e); };
    }
    const lp = r => r === 'exit' ? 1 : r === 'ret' ? 2 : 0;
    if (this.eat('FOR')) { const v = this.ref(); this.need(':='); const a = this.expr(); this.need('TO'); const b = this.expr(), s = this.eat('BY') ? this.expr() : null; this.need('DO'); const l = this.stmts(['END_FOR']); this.next(); this.need(';'); return e => { const h = b.g(e), d = s ? s.g(e) : 1; for (let i = a.g(e); d > 0 ? i <= h : i >= h; i = v.g(e) + d) { v.s(e, i); const q = lp(this.run(l, e)); if (q === 1) return; if (q) return 'ret'; } }; }
    if (this.eat('WHILE')) { const x = this.bool(); this.need('DO'); const l = this.stmts(['END_WHILE']); this.next(); this.need(';'); return e => { while (x.g(e)) { this.steps++; const q = lp(this.run(l, e)); if (q === 1) return; if (q) return 'ret'; if (this.steps > 2e5) this.run([() => 0], e); } }; }
    if (this.eat('REPEAT')) { const l = this.stmts(['UNTIL']); this.next(); const x = this.bool(); this.eat(';'); this.need('END_REPEAT'); this.need(';'); return e => { do { const q = lp(this.run(l, e)); if (q === 1) return; if (q) return 'ret'; } while (!x.g(e)); }; }
    if (this.eat('EXIT')) { this.need(';'); return () => 'exit'; } if (this.eat('CONTINUE')) { this.need(';'); return () => 'cont'; } if (this.eat('RETURN')) { this.need(';'); return () => 'ret'; }
    const f = /^"/.test(this.tk.v) && this.fc[this.tk.v.slice(1, -1).toLowerCase()]; if (f && this.kw(1) === '(') { const x = this.fcall(f); this.need(';'); return e => { x.g(e); }; }
    const r = this.ref(); if (this.kw() === '.') { this.next(); const m = this.next().v.toUpperCase(), c = this.call(r, this.args(), n, m); this.need(';'); return c; }
    if (this.kw() === '(') { const c = this.call(r, this.args(), n); this.need(';'); return c; }
    const op = this.next().v; if (!/^([-+*/]|:)=$/.test(op)) { this.p--; this.err(`cần ":=" hoặc "(", gặp "${op}"`); } if (!r.s) this.err('không gán được vào hằng'); let x = this.expr(); this.need(';'); if (op !== ':=') x = this.bin(op[0], r, x, n);
    if ((r.t === 'BOOL') !== (x.t === 'BOOL')) throw Error(`Dòng ${n}: sai kiểu, gán ${x.t} vào ${typeof r.t === 'string' ? r.t : 'khối'}`); if (/INT|BYTE|WORD/.test(r.t) && /REAL/.test(x.t)) throw Error(`Dòng ${n}: phải đổi kiểu REAL sang ${r.t} (REAL_TO_INT hoặc ROUND)`);
    return e => { r.s(e, this.fit(r.t, x.g(e))); };
  }
  fcall(b) { const n = this.next().n, a = this.args(); for (const x of a) if (!b.vars[x.n]) throw Error(`Dòng ${n}: FC "${b.name}" không có tham số "${x.n}"`); return { t: b.ret, g: e => { const v = {}; for (const k in b.vars) v[k] = b.vars[k]; const q = { self: {}, tmp: this.mk(v), ret: b.ret === 'BOOL' ? false : 0 }; for (const x of a) if (!x.o) q.tmp[x.n] = this.fit(b.vars[x.n].t, x.x.g(e)); this.run(b.body, q); for (const x of a) if (x.o || b.vars[x.n].s === 'VAR_IN_OUT') x.x.s(e, q.tmp[x.n]); return this.fit(b.ret, q.ret); } }; }
  // ---- biểu thức ----
  bin(o, a, b, n) {
    const B = a.t === 'BOOL', bad = () => { throw Error(`Dòng ${n}: sai kiểu ở phép ${o}`); }; if (typeof a.t !== 'string' || typeof b.t !== 'string') bad();
    if (['OR', 'XOR', 'AND', '&'].includes(o)) { if (B !== (b.t === 'BOOL')) bad(); const f = B ? { OR: (x, y) => x || y, XOR: (x, y) => x !== y, AND: (x, y) => x && y } : { OR: (x, y) => (x | y) >>> 0, XOR: (x, y) => (x ^ y) >>> 0, AND: (x, y) => (x & y) >>> 0 }, h = f[o === '&' ? 'AND' : o]; return { t: a.t === 'LIT' ? b.t : a.t, g: e => { const x = a.g(e), y = b.g(e); return h(x, y); } }; }
    const c = { '=': (x, y) => x === y, '<>': (x, y) => x !== y, '<': (x, y) => x < y, '>': (x, y) => x > y, '<=': (x, y) => x <= y, '>=': (x, y) => x >= y }[o]; if (c) { if (B !== (b.t === 'BOOL')) bad(); return { t: 'BOOL', g: e => c(a.g(e), b.g(e)) }; }
    if (B || b.t === 'BOOL') bad(); const R = /REAL/.test(a.t) || /REAL/.test(b.t), t = R ? 'REAL' : a.t === 'LIT' ? b.t : a.t, dz = y => { if (!y) throw Error(`Dòng ${n}: chia cho 0`); return y; };
    const h = { '+': (x, y) => x + y, '-': (x, y) => x - y, '*': (x, y) => x * y, '/': (x, y) => R ? x / dz(y) : Math.trunc(x / dz(y)), DIV: (x, y) => Math.trunc(x / dz(y)), MOD: (x, y) => x % dz(y), '**': (x, y) => x ** y }[o]; return { t: o === '**' ? 'REAL' : t, g: e => h(a.g(e), b.g(e)) };
  }
  expr(l = 0) {
    const L = [['OR'], ['XOR'], ['AND', '&'], ['=', '<>'], ['<', '>', '<=', '>='], ['+', '-'], ['*', '/', 'MOD', 'DIV'], ['**']]; if (l === L.length) return this.un(); let a = this.expr(l + 1); while (L[l].includes(this.kw())) { const o = this.next(); a = this.bin(o.v.toUpperCase(), a, this.expr(l + 1), o.n); } return a;
  }
  un() {
    if (this.eat('NOT')) { const x = this.un(), w = { BYTE: 0xFF, WORD: 0xFFFF, DWORD: 0xFFFFFFFF }[x.t]; if (x.t !== 'BOOL' && !w) this.err('NOT chỉ dùng cho Bool, Byte, Word, DWord'); return { t: x.t, g: e => w ? (~x.g(e) & w) >>> 0 : !x.g(e) }; }
    if (this.eat('-')) { const x = this.un(); return { t: x.t, g: e => -x.g(e) }; } if (this.eat('+')) return this.un(); if (this.eat('(')) { const x = this.expr(); this.need(')'); return x; }
    const v = this.tk.v, u = v.toUpperCase(), K = (t, x) => { this.next(); return { t, g: () => x }; }; if (u === 'TRUE' || u === 'FALSE') return K('BOOL', u === 'TRUE');
    if (/^(L?TIME|T)#/.test(u)) { let ms = 0; const s = u.replace(/^.*?#/, '').replace(/_/g, ''); for (const g of s.matchAll(/(\d+(?:\.\d+)?)(MS|D|H|M|S)/g)) ms += g[1] * { D: 864e5, H: 36e5, M: 6e4, S: 1e3, MS: 1 }[g[2]]; if (!/^-?(\d+(\.\d+)?(MS|D|H|M|S))+$/.test(s)) this.err(`thời gian "${v}" sai cú pháp`); return K('TIME', s[0] === '-' ? -ms : ms); }
    let g = /^(?:([A-Z]+)#)?(16|8|2)#([0-9A-F_]+)$/.exec(u); if (g) return K(g[1] || 'LIT', parseInt(g[3].replace(/_/g, ''), +g[2])); g = /^([A-Z]+)#(-?[\d.]+)$/.exec(u); if (g) return K(g[1], +g[2]); if (/^\d/.test(u)) return K(/[.E]/.test(u) ? 'REAL' : 'LIT', +u);
    if (this.kw(1) === '(') { const f = this.fc[v.replace(/"/g, '').toLowerCase()]; if (f) { if (f.ret === 'VOID') this.err('FC kiểu Void không trả về giá trị'); return this.fcall(f); } if (/^[A-Z]/.test(u)) return this.fn(); } return this.ref();
  }
  fn() {
    const k = this.next(), u = k.v.toUpperCase(), a = this.args(), A = (n, i) => (a.find(x => x.n === n) ?? a[i])?.x ?? (() => { throw Error(`Dòng ${k.n}: ${u} thiếu tham số ${n.toUpperCase()}`); })(), W = t => ({ BYTE: 8, WORD: 16, DWORD: 32 })[t] ?? 16; let m = /^([A-Z]+)_TO_([A-Z]+)$/.exec(u);
    if (m) { const x = A('in', 0), t = m[2]; return { t, g: e => { let v = +x.g(e); if (/REAL/.test(m[1]) && !/REAL/.test(t)) { const r = Math.round(v); v = Math.abs(v % 1) === .5 && r % 2 ? r - 1 : r; } return this.fit(t, v); } }; }
    const one = { ABS: Math.abs, SQRT: Math.sqrt, SIN: Math.sin, COS: Math.cos, TAN: Math.tan, ATAN: Math.atan, EXP: Math.exp, LN: Math.log, SQR: x => x * x }[u]; if (one) { const x = A('in', 0); return { t: u === 'ABS' ? x.t : 'REAL', g: e => one(x.g(e)) }; }
    if (u === 'ROUND' || u === 'TRUNC') { const x = A('in', 0); return { t: 'DINT', g: e => Math[u.toLowerCase()](x.g(e)) }; }
    if (u === 'MIN' || u === 'MAX') { const l = a.map(x => x.x); return { t: l.find(x => x.t !== 'LIT')?.t ?? 'LIT', g: e => Math[u.toLowerCase()](...l.map(x => x.g(e))) }; }
    if (u === 'LIMIT') { const l = A('mn', 0), x = A('in', 1), h = A('mx', 2); return { t: x.t, g: e => Math.max(l.g(e), Math.min(h.g(e), x.g(e))) }; }
    if (u === 'SEL') { const s = A('g', 0), x = A('in0', 1), y = A('in1', 2); return { t: x.t === 'LIT' ? y.t : x.t, g: e => s.g(e) ? y.g(e) : x.g(e) }; }
    if (/^(SHL|SHR|ROL|ROR)$/.test(u)) { const x = A('in', 0), n = A('n', 1), w = W(x.t), M = 2 ** w; return { t: x.t, g: e => { const v = x.g(e), s = n.g(e); if (u === 'SHL') return v * 2 ** s % M; if (u === 'SHR') return Math.floor(v / 2 ** s); const r = (u === 'ROL' ? s : w - s % w) % w; return (v * 2 ** r % M) + Math.floor(v / 2 ** (w - r)); } }; }
    if (u === 'NORM_X') { const l = A('min', 0), x = A('value', 1), h = A('max', 2); return { t: 'REAL', g: e => (x.g(e) - l.g(e)) / (h.g(e) - l.g(e)) }; } if (u === 'SCALE_X') { const l = A('min', 0), x = A('value', 1), h = A('max', 2); return { t: 'REAL', g: e => l.g(e) + x.g(e) * (h.g(e) - l.g(e)) }; }
    throw Error(`Dòng ${k.n}: hàm ${u} web chưa hỗ trợ`);
  }
  // ---- vòng quét ----
  scan(dt) {
    this.steps = 0; const t = this.t; let c = 0;[100, 200, 400, 500, 800, 1000, 1600, 2000].forEach((p, i) => { if (t % p < p / 2) c |= 1 << i; }); this.M[800] = c;
    for (const b of this.ob) if (/^main$/i.test(b.name)) this.exec(b, {}); this.ot += dt; if (this.ot >= 100) { this.ot -= 100; for (const b of this.ob) if (!/^main$/i.test(b.name)) this.exec(b, {}); } this.t += dt;
  }
}
if (typeof module !== 'undefined') module.exports = { SCL };
