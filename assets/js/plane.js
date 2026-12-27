/* ROCH · «Самолёт из сарая»: те же детали, другая вещь.
   Фанерные детали лежат вразброс, собираются в биплан, кисть его красит, он взлетает — и из них же складывается экран приложения.
   WebGL без библиотек, ES5: у каждой детали есть объём, глубину считает видеокарта, поэтому крыло не может лечь поверх корпуса.
   RochPlane.mount(box, {reduced, touch, label, only:'plane', scrub, onPhase(n)}) → {replay(), label(text), seek(сек)}.
   scrub — время ведёт страница: seek() ставит цель, сцена плавно к ней подъезжает и замирает (статья Journal).
   Кадр зависит только от времени. Нагрев: кадры идут, пока сцена на экране и ещё движется; потом холст замирает. */
(function(){
  'use strict';
  var N = 116, TAU = Math.PI * 2;
  /* ---- контуры: любой многоугольник → N точек равным шагом по периметру, по часовой от верхней левой ---- */
  function sample(p){
    var L = 0, i, j, d = [], out = [];
    for(i = 0; i < p.length; i++){ j = (i + 1) % p.length; d.push(Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1])); L += d[i]; }
    var step = L / N, acc = 0; i = 0;
    for(var k = 0; k < N; k++){
      var at = k * step; while(acc + d[i] < at - 1e-9){ acc += d[i]; i = (i + 1) % p.length; }
      j = (i + 1) % p.length; var q = d[i] ? (at - acc) / d[i] : 0;
      out.push([p[i][0] + (p[j][0] - p[i][0]) * q, p[i][1] + (p[j][1] - p[i][1]) * q]);
    }
    return out;
  }
  function rr(w, h, r){
    var p = [], c = [[-w / 2 + r, h / 2 - r, Math.PI], [w / 2 - r, h / 2 - r, Math.PI / 2], [w / 2 - r, -h / 2 + r, 0], [-w / 2 + r, -h / 2 + r, -Math.PI / 2]];
    c.forEach(function(o){ for(var i = 0; i <= 6; i++){ var a = o[2] - i / 6 * Math.PI / 2; p.push([o[0] + Math.cos(a) * r, o[1] + Math.sin(a) * r]); } });
    return sample(p);
  }
  function disc(r){ var p = []; for(var i = 0; i < 48; i++){ var a = Math.PI - i / 48 * TAU; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return sample(p); }
  /* ---- кватернионы ---- */
  function qa(x, y, z, a){ var s = Math.sin(a / 2), l = Math.hypot(x, y, z) || 1; return [x / l * s, y / l * s, z / l * s, Math.cos(a / 2)]; }
  function qm(a, b){ return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; }
  function slerp(a, b, t){
    var d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if(d < 0){ d = -d; s = -1; }
    var k0 = 1 - t, k1 = t * s; if(d < .9995){ var th = Math.acos(d), sn = Math.sin(th); k0 = Math.sin((1 - t) * th) / sn; k1 = Math.sin(t * th) / sn * s; }
    var q = [a[0] * k0 + b[0] * k1, a[1] * k0 + b[1] * k1, a[2] * k0 + b[2] * k1, a[3] * k0 + b[3] * k1], l = Math.hypot(q[0], q[1], q[2], q[3]);
    return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
  }
  function nrm(v){ var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  /* поворот, который кладёт ось y вдоль направления */
  function toY(d){ d = nrm(d); var c = [d[2], 0, -d[0]], s = Math.hypot(c[0], c[2]); if(s < 1e-6) return d[1] > 0 ? [0, 0, 0, 1] : [1, 0, 0, 0]; return qa(c[0], 0, c[2], Math.atan2(s, d[1])); }
  var ID = [0, 0, 0, 1], FLAT = qa(1, 0, 0, -Math.PI / 2), FACE = qa(0, 1, 0, Math.PI / 2);

  /* ---- конструкция. Нос по +x, верх +y, размах по z ----
     Корпус — брусок со стенками, к хвосту сужается. Нижнее крыло подведено под днище, верхнее стоит на стойках от корпуса и нижнего крыла,
     шасси — четыре раскоса, ось, два колеса. Все стыки в касание: стойка кончается там, где начинается крыло. */
  var FUS = [[-1.5, .16], [-.42, .24], [-.14, .15], [.2, .15], [.38, .3], [1.1, .26], [1.42, .12], [1.5, -.02], [1.38, -.2], [.72, -.27], [.04, -.27], [-1.5, -.02], [-1.62, .1]];
  var CORE = FUS.map(function(p){ return [p[0] * .985 - .004, p[1] * .95]; });
  function rod(a, b, w){ var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]); return [rr(w, l, w * .3), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], toY(d)]; }
  function hid(w, h){ return [rr(w, h, .1), [0, 0, -.1], 'none']; }
  var fus = sample(FUS), WT = .76, WB = -.2975, strut = rr(.085, WT - WB - .055, .035), sy = (WT + WB) / 2;
  /* g — что красим: 1 верхнее крыло · 2 корпус · 3 нижнее крыло · 4 стабилизатор · 5 киль · 6 колесо · 7 винт · 8 кок · 9 стекло */
  var PARTS = [
    { a: [fus, [0, 0, .17], ID], b: [rr(1.6, 3.2, .24), [0, 0, -.06], 'body'], th: .045, g: 2, tp: 1, logo: 1 },
    { a: [fus, [0, 0, -.17], ID], b: [rr(1.36, 1.12, .13), [0, .56, .05], 'hero'], th: .045, g: 2, tp: 1 },
    { a: [rr(.68, 3.6, .26), [.42, WT, 0], FLAT], b: [rr(1.36, .3, .15), [0, -1.3, .06], 'cta'], th: .055, g: 1 },
    { a: [rr(.6, 3.1, .23), [.38, WB, 0], FLAT], b: [rr(1.36, .46, .1), [0, -.86, .05], 'row'], th: .055, g: 3 },
    { a: [strut, [.6, sy, 1.24], ID], b: [rr(.3, .24, .08), [-.53, -.36, .06], 'chip'], th: .05, g: 0 },
    { a: [strut, [.24, sy, 1.24], ID], b: [rr(.3, .24, .08), [-.177, -.36, .06], 'chipon'], th: .05, g: 0 },
    { a: [strut, [.6, sy, -1.24], ID], b: [rr(.3, .24, .08), [.177, -.36, .06], 'chip'], th: .05, g: 0 },
    { a: [strut, [.24, sy, -1.24], ID], b: [rr(.3, .24, .08), [.53, -.36, .06], 'chip'], th: .05, g: 0 },
    { a: [rr(.42, 1.3, .16), [-1.33, .09, 0], FLAT], b: [rr(.72, .1, .05), [-.32, -.12, .06], 'text'], th: .045, g: 4 },
    { a: [sample([[-.27, .52], [-.02, .5], [.3, 0], [-.27, 0]]), [-1.31, .145, 0], ID], b: [rr(.22, .22, .07), [.5, 1.33, .06], 'icon'], th: .045, g: 5 },
    { a: [rr(.14, 1.34, .065), [1.555, -.01, 0], FACE], b: [rr(.5, .09, .045), [-.1, 1.36, .06], 'title'], th: .04, g: 7 },
    { a: [disc(.22), [.66, -.68, .36], ID], b: [disc(.12), [-.54, 1.33, .06], 'ava'], th: .08, g: 6 },
    { a: [disc(.22), [.66, -.68, -.36], ID], b: [disc(.085), [.5, -.86, .1], 'dot'], th: .08, g: 6 },
    { a: [sample(CORE), [0, 0, 0], ID], b: hid(1.5, 3.1), th: .3, g: 2, tp: 1, core: 1 },
    { a: [rr(.055, .64, .02), [.62, .42, .2], ID], b: hid(1, 1), th: .035, g: 0 },
    { a: [rr(.055, .64, .02), [.24, .42, .2], ID], b: hid(1, 1), th: .035, g: 0 },
    { a: [rr(.055, .64, .02), [.62, .42, -.2], ID], b: hid(1, 1), th: .035, g: 0 },
    { a: [rr(.055, .64, .02), [.24, .42, -.2], ID], b: hid(1, 1), th: .035, g: 0 },
    { a: rod([.66, -.68, -.4], [.66, -.68, .4], .05), b: hid(1, 1), th: .05, g: 0 },
    { a: rod([.5, -.31, .16], [.655, -.68, .27], .055), b: hid(1, 1), th: .04, g: 0 },
    { a: rod([.86, -.24, .16], [.665, -.68, .27], .055), b: hid(1, 1), th: .04, g: 0 },
    { a: rod([.5, -.31, -.16], [.655, -.68, -.27], .055), b: hid(1, 1), th: .04, g: 0 },
    { a: rod([.86, -.24, -.16], [.665, -.68, -.27], .055), b: hid(1, 1), th: .04, g: 0 },
    { a: [disc(.095), [1.585, -.01, 0], FACE], b: hid(1, 1), th: .13, g: 8 },
    { a: [rr(.24, .24, .07), [.33, .36, 0], qm(qa(0, 0, 1, .5), FACE)], b: hid(1, 1), th: .022, g: 9 }
  ];
  var ORDER_A = [13, 0, 1, 3, 19, 20, 21, 22, 18, 11, 12, 14, 15, 16, 17, 4, 5, 6, 7, 2, 8, 9, 24, 10, 23], ORDER_B = [13, 0, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 11, 10, 9, 1, 8, 4, 5, 6, 7, 3, 12, 2];
  ORDER_A.forEach(function(k, j){ PARTS[k].ia = j; }); ORDER_B.forEach(function(k, j){ PARTS[k].ib = j * .55; });
  /* вразброс: места и повороты заданы, а не случайны — кадр одинаковый у всех */
  PARTS.forEach(function(p, i){
    var g = i * 2.39996, r = .5 + 1.5 * Math.sqrt((i + .6) / PARTS.length), s = Math.sin(i * 12.9898) * 43758.5453; s -= Math.floor(s);
    p.s = [[Math.cos(g) * r * 1.02, Math.sin(g) * r * .74 - .05, (s - .5) * 1.5], qm(qa(Math.sin(i * 3.1), Math.cos(i * 1.7), .6, .7 + s * 1.9), p.a[2])];
    p.ph = s * TAU; p.i = i;
  });
  var UI = { body: [14, 20, 16], hero: [38, 56, 40], cta: [212, 255, 79], row: [26, 36, 29], chip: [34, 46, 37], chipon: [212, 255, 79], text: [190, 206, 194], icon: [44, 60, 48], title: [228, 238, 230], ava: [212, 255, 79], dot: [212, 255, 79], none: [14, 20, 16] };
  var LIME = [.69, .90, .16], CREAM = [1.03, .965, .815];

  /* ---- ход: пружина в замкнутом виде ---- */
  function spr(t, w, z){ if(t <= 0) return 0; var wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t)); }
  function cl(x){ return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ss(a, b, x){ x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }
  function mix(a, b, t){ return a + (b - a) * t; }
  function mix3(a, b, t){ return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; }
  var T_A = .5, T_D = 7.0, T_B = 9.1, T_END = 12.6;
  /* покраска: мазок идёт вдоль along от r[0] к r[1], соседние мазки ложатся по band от r[2] к r[3], через один — в обратную сторону */
  var X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  var JOBS = {
    1: { t: 2.95, n: 3, d: .46, c: LIME, al: Z, bd: X, r: [-1.86, 1.86, .06, .78], up: Y, at: function(a, b){ return [b, WT + .03, a]; } },
    2: { t: 4.55, n: 2, d: .56, c: CREAM, al: X, bd: Y, r: [1.62, -1.72, .33, -.3], up: Z, at: function(a, b){ var lo = a < .04 ? mix(-.02, -.27, cl((a + 1.5) / 1.54)) : -.27, hi = a < -.42 ? mix(.16, .24, cl((a + 1.5) / 1.08)) : .24; return [a, Math.max(lo + .06, Math.min(hi - .05, b)), .2 * tap(a)]; } },
    3: { t: 5.85, n: 2, d: .3, c: LIME, al: Z, bd: X, ab: 1, r: [1.62, .1, .06, .7], up: Y, at: function(a, b){ return [b, WB + .03, a]; } },
    4: { t: 6.55, n: 1, d: .4, c: LIME, al: Z, bd: X, ab: 1, r: [.72, -.05, -1.58, -1.08], up: Y, at: function(a, b){ return [b, .12, a]; } },
    5: { t: 6.62, n: 1, d: .4, c: LIME, al: Y, bd: X, r: [.7, .1, -1.62, -.98] }
  };
  function tap(x){ return 1 - .62 * (1 - ss(-1.7, .1, x)); }
  /* поза кисти: точка касания, наклон, цвет. Между заданиями — дуга по воздуху */
  function stroke(j, t){
    var q = (t - j.t) / j.d, k = Math.max(0, Math.min(j.n - 1, Math.floor(q))), s = cl(q - k), back = k % 2, a = mix(j.r[0], j.r[1], back ? 1 - s : s);
    var bb = function(i){ return mix(j.r[2], j.r[3], (i + .5) / j.n); }, b = k ? mix(bb(k - 1), bb(k), ss(0, .16, s)) : bb(0);
    var dir = (back ? -1 : 1) * (j.r[1] > j.r[0] ? 1 : -1) * Math.sin(Math.PI * s);
    return { p: j.at(a, b), h: nrm([j.up[0] * .9 - j.al[0] * dir * .55 + .12, j.up[1] * .9 - j.al[1] * dir * .55 + .34, j.up[2] * .9 - j.al[2] * dir * .55 + .2]), c: j.c };
  }
  var SEQ = [JOBS[1], JOBS[2], JOBS[3], JOBS[4]];
  function brush(t){
    var first = SEQ[0], last = SEQ[3], e = last.t + last.d * last.n;
    if(t < first.t - .55 || t > e + .6) return null;
    if(t < first.t){ var s0 = stroke(first, first.t), k = ss(first.t - .55, first.t, t); return { p: mix3([1.7, 2.7, 1.4], s0.p, k), h: s0.h, c: s0.c, o: k }; }
    if(t > e){ var s1 = stroke(last, e), k1 = ss(e, e + .6, t); return { p: mix3(s1.p, [-1.5, 2.6, 1.8], k1), h: s1.h, c: s1.c, o: 1 - k1 }; }
    for(var i = 0; i < SEQ.length; i++){
      var j = SEQ[i], end = j.t + j.d * j.n; if(t <= end){ var r = stroke(j, t); r.o = 1; return r; }
      var nx = SEQ[i + 1]; if(nx && t < nx.t){ var A = stroke(j, end), B = stroke(nx, nx.t), m = ss(end, nx.t, t), l = Math.sin(m * Math.PI) * .42, p = mix3(A.p, B.p, m); return { p: [p[0], p[1] + l * .7, p[2] + l], h: nrm(mix3(A.h, B.h, m)), c: mix3(A.c, B.c, m), o: 1 }; }
    }
    return null;
  }
  /* камера: время, поворот, наклон, крупность, подъём */
  var CAM = [[0, -.34, .5, 4.9, 0], [.5, -.32, .5, 4.9, 0], [2.7, .6, .36, 3.95, .1], [3.5, .78, .74, 3.95, .04], [4.4, .34, .3, 3.8, .12], [5.5, .26, .24, 3.7, .12], [6.1, .62, .5, 3.85, .1], [6.8, .98, .44, 3.85, .1], [7.7, .5, .26, 3.95, .1], [9, .34, .2, 3.95, .1]];
  function cam(t){
    var i = 0; while(i < CAM.length - 2 && t > CAM[i + 1][0]) i++;
    var a = CAM[i], b = CAM[i + 1], p = CAM[Math.max(0, i - 1)], n = CAM[Math.min(CAM.length - 1, i + 2)], k = cl((t - a[0]) / (b[0] - a[0])), o = [];
    for(var j = 1; j < 5; j++){ var d = b[0] - a[0], m0 = (b[j] - p[j]) / Math.max(.01, b[0] - p[0]) * d, m1 = (n[j] - a[j]) / Math.max(.01, n[0] - a[0]) * d, k2 = k * k, k3 = k2 * k; if(i === 0) m0 = 0; if(i === CAM.length - 2) m1 = 0; o.push((2 * k3 - 3 * k2 + 1) * a[j] + (k3 - 2 * k2 + k) * m0 + (-2 * k3 + 3 * k2) * b[j] + (k3 - k2) * m1); }
    return o;
  }

  /* ---- сетка пластины: две крышки и торец ---- */
  function ears(P){
    var n = P.length, idx = [], tri = [], A = 0, i; for(i = 0; i < n; i++){ var q = P[(i + 1) % n]; A += P[i][0] * q[1] - q[0] * P[i][1]; idx.push(i); }
    var sg = A > 0 ? 1 : -1, cr = function(a, b, c){ return ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * sg; }, guard = 0, conv = true;
    for(i = 0; i < n && conv; i++) if(cr(P[i], P[(i + 1) % n], P[(i + 2) % n]) < -1e-7) conv = false;
    if(conv){ for(i = 0; i < n / 2 - 1; i++){ var j = n - 1 - i; tri.push(i, i + 1, j, i + 1, j - 1, j); } return tri; } /* выпуклая деталь — лентой, без перебора */
    while(idx.length > 3 && guard++ < 4000){
      var done = false, best = -1, bw = -1;
      for(i = 0; i < idx.length; i++){
        var a = P[idx[(i + idx.length - 1) % idx.length]], b = P[idx[i]], c = P[idx[(i + 1) % idx.length]]; if(cr(a, b, c) < -1e-9) continue;
        var ok = true; for(var k = 0; k < idx.length && ok; k++){ var v = P[idx[k]]; if(v === a || v === b || v === c) continue; if(cr(a, b, v) > 1e-7 && cr(b, c, v) > 1e-7 && cr(c, a, v) > 1e-7) ok = false; }
        if(!ok) continue; var w = 1 / (1 + Math.hypot(a[0] - c[0], a[1] - c[1])); if(w > bw){ bw = w; best = i; } done = true;
      }
      if(!done) best = 0;
      tri.push(idx[(best + idx.length - 1) % idx.length], idx[best], idx[(best + 1) % idx.length]); idx.splice(best, 1);
    }
    tri.push(idx[0], idx[1], idx[2]); return tri;
  }
  function mesh(p){
    var A = p.a[0], B = p.b[0], v = [], t = ears(A), ix = [], i, s;
    for(s = 0; s < 2; s++) for(i = 0; i < N; i++) v.push(A[i][0], A[i][1], B[i][0], B[i][1], 0, 0, 0, 0, s ? -1 : 1, 0);
    for(i = 0; i < t.length; i++) ix.push(t[i]); for(i = 0; i < t.length; i++) ix.push(t[i] + N);
    var no = function(P, i, j){ var x = P[j][0] - P[i][0], y = P[j][1] - P[i][1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; };
    for(i = 0; i < N; i++){ var j = (i + 1) % N, a = no(A, i, j), b = no(B, i, j), o = v.length / 10;
      [[i, 1], [j, 1], [j, -1], [i, -1]].forEach(function(e){ v.push(A[e[0]][0], A[e[0]][1], B[e[0]][0], B[e[0]][1], a[0], a[1], b[0], b[1], e[1], 1); }); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    return { v: new Float32Array(v), i: new Uint16Array(ix) };
  }
  /* кисть: тело вращения, у щетины сечение плоское. Цвет: 0 щетина · 1 обойма · 2 ручка */
  function brushMesh(){
    var pr = [[0, .035, 0], [.05, .1, 0], [.17, .125, 0], [.27, .125, 0], [.27, .135, 1], [.45, .12, 1], [.45, .06, 2], [.62, .078, 2], [.95, .06, 2], [1.35, .036, 2], [1.5, .05, 2], [1.56, .02, 2]], S = 20, v = [], ix = [];
    for(var k = 0; k < pr.length - 1; k++){ var a = pr[k], b = pr[k + 1]; if(a[0] === b[0]) continue; var o = v.length / 7, sl = (a[1] - b[1]) / (b[0] - a[0]);
      for(var i = 0; i <= S; i++){ var g = i / S * TAU, c = Math.cos(g), s = Math.sin(g); [a, b].forEach(function(r){ var fx = r[2] < 2 && a[2] < 2 ? 1.45 : 1, fz = r[2] < 2 && a[2] < 2 ? .5 : 1; var n = nrm([c / fx, sl, s / fz]); v.push(c * r[1] * fx, r[0], s * r[1] * fz, n[0], n[1], n[2], a[2]); }); }
      for(i = 0; i < S; i++){ var q = o + i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
    return { v: new Float32Array(v), i: new Uint16Array(ix) };
  }

  /* ---- шейдеры ---- */
  var HEAD = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  var VCAM = 'uniform vec4 C,V;uniform vec3 Lr,Lu,Ld;uniform float SH;varying vec3 vN,vS;vec3 rt(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}' +
    'void place(vec3 w,vec3 n){vec3 c=rt(C,w);vN=rt(C,n);vS=vec3(dot(c,Lr),dot(c,Lu),dot(c,Ld))/3.3;if(SH>.5){gl_Position=vec4(vS.xy,-vS.z,1.);}else{float d=V.w-c.z,k=d/V.w;gl_Position=vec4(c.x*V.x,c.y*V.y+V.z*k,((d-4.)/5.-1.)*k,k);}}';
  var VS = 'attribute vec4 aU,aN;attribute vec2 aS;uniform vec4 Q,QA;uniform vec3 P,PA;uniform vec3 H;varying vec3 vA,vL;varying vec3 vU;' + VCAM +
    'void main(){vec2 u=mix(aU.xy,aU.zw,H.y);float z=aS.x*H.x*.5;vec3 n=aS.y>.5?vec3(normalize(mix(aN.xy,aN.zw,H.y)+vec2(1e-5)),0.):vec3(0.,0.,aS.x);' +
    'float tp=1.-.62*H.z*(1.-H.y)*(1.-smoothstep(-1.7,.1,aU.x));vec3 l=vec3(u,(z+PA.z*H.z)*tp-PA.z*H.z);' +
    'vA=rt(QA,vec3(aU.xy,z))+PA;vL=vec3(aU.xy,aS.x);vU=vec3(aU.zw,aS.y);place(rt(Q,l)+P,rt(Q,n));}';
  var LIT = 'uniform sampler2D SM;uniform float SZ;varying vec3 vN,vS;float up(vec4 e){return dot(e,vec4(1.,1./255.,1./65025.,1./16581375.));}' +
    'float shade(float nl){vec2 q=vS.xy*.5+.5;float d=vS.z*.5+.5+.0035+.006*(1.-nl),s=0.;for(int x=0;x<3;x++)for(int y=0;y<3;y++){s+=step(up(texture2D(SM,q+(vec2(float(x),float(y))-1.)*SZ)),d);}return s/9.;}';
  var NOISE = 'float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}';
  var FS = HEAD + 'uniform sampler2D TX;uniform vec3 H,L,PC,UC,AL,AB;uniform vec4 R,CE;uniform vec3 K;uniform vec2 EX;uniform vec4 M;uniform float SEED,TALL,LOGO;varying vec3 vA,vL;varying vec3 vU;' + LIT + NOISE +
    'void main(){vec3 n=normalize(vN);float nl=max(dot(n,L),0.),sh=mix(.0,1.,shade(nl));' +
    /* фанера: волокно вдоль длинной стороны, на торце — слои шпона */
    'vec2 g=TALL>.5?vL.yx:vL.xy;float w1=ns(vec2(g.x*1.3+SEED,g.y*4.)),ring=abs(fract(g.y*9.+w1*1.7+SEED)-.5)*2.,fine=ns(vec2(g.x*5.+SEED*3.,g.y*95.));' +
    'vec3 wood=mix(vec3(.93,.80,.60),vec3(.74,.55,.35),smoothstep(.62,1.,ring)*.55+fine*.24);wood*=.95+.1*ns(g*2.2+SEED);' +
    'float ply=smoothstep(.25,.4,abs(fract(vL.z*.5*2.5+.25)-.5)*2.);if(vU.z>.5)wood=mix(vec3(.60,.42,.26),vec3(.88,.72,.50),ply)*(.9+.2*fine);' +
    'vec3 col=wood;float wet=0.,cov=0.;int gr=int(M.x+.5);' +
    /* мазки */
    'if(K.x>.5){float a=dot(vA,AL),b=dot(vA,AB);if(K.z>.5)a=abs(a);a=(a-R.x)/(R.y-R.x);b=(b-R.z)/(R.w-R.z)*K.x;' +
    'for(int i=0;i<3;i++){float k=float(i);if(k<K.x){float p=clamp(K.y-k,0.,1.),q=mod(k,2.)>.5?1.-a:a,br=ns(vec2(b*34.,k*7.+q*1.5))*.10+ns(vec2(b*90.,q*4.))*.05,e=p*1.2-br-q;' +
    'float by=ns(vec2(q*9.,k*3.))*.10,inb=smoothstep(k-.20-by,k-.08-by,b)*(1.-smoothstep(k+1.08+by,k+1.2+by,b));if(k<.5)inb=max(inb,step(b,.5));if(k>K.x-1.5)inb=max(inb,step(K.x-.5,b));' +
    'float c=inb*smoothstep(0.,.035,e)*step(.001,p);cov=max(cov,c);wet=max(wet,c*exp(-e*5.)*step(p,.999));}}' +
    'vec3 pc=PC;if(gr==2){float lim=smoothstep(1.04,1.05,vA.x);pc=mix(pc,vec3(.69,.90,.16),lim);pc=mix(pc,vec3(.07,.12,.08),smoothstep(.985,.99,vA.x)*(1.-lim));}' +
    'pc*=.955+.07*ns(vec2(b*30.,a*3.))+.02*fine-.05*smoothstep(.7,1.,ring);col=mix(col,pc,cov);}' +
    /* отделка: полосы, номер, подпись, колёса, концы винта */
    'float D=M.y;vec3 ink=vec3(.07,.12,.08);' +
    'if(gr==1||gr==3){float z=abs(vA.z),e=gr==1?1.34:1.12,s=smoothstep(e-.07,e-.06,z)*(1.-smoothstep(e+.06,e+.07,z));col=mix(col,vec3(.965,.95,.885),s*step(abs(vA.x-.41),D*.5));float s2=smoothstep(e-.13,e-.12,z)*(1.-smoothstep(e-.105,e-.095,z));col=mix(col,ink,s2*step(abs(vA.x-.41),D*.5));}' +
    'if(gr==6){float r=length(vL.xy);col=mix(col,ink*1.35,smoothstep(.150,.156,r)*D);col=mix(col,vec3(.69,.90,.16),(1.-smoothstep(.070,.076,r))*D);}' +
    'if(gr==7)col=mix(col,vec3(.69,.90,.16),smoothstep(.50,.51,abs(vL.y))*D);if(gr==8)col=mix(col,vec3(.69,.90,.16),D);if(gr==9)col=vec3(.55,.72,.70);' +
    'if(LOGO>.5&&vU.z<.5&&vL.z>0.){vec2 q=(vL.xy-vec2(-.98,-.075))/vec2(.74,.312);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){float s=texture2D(TX,vec2(mix(.52,.99,q.x),mix(.985,.79,q.y))).a;col=mix(col,ink,s*smoothstep(q.x-.05,q.x+.05,D*1.1));}}' +
    'if(gr==5&&vU.z<.5){vec2 q=(vL.xy-vec2(-.235,.10))/vec2(.23,.30);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec2 f=vL.z>0.?q:vec2(1.-q.x,q.y);float s=texture2D(TX,vec2(mix(.80,.90,f.x),mix(.77,.64,f.y))).a;col=mix(col,ink,s*D);}}' +
    /* кабина: вырез в бруске тёмный внутри */
    'if(M.z>.5&&vU.z>.5){float c=smoothstep(-.12,-.08,vA.x)*(1.-smoothstep(.17,.21,vA.x))*(1.-smoothstep(.105,.125,abs(vA.z)))*step(.1,vA.y);col=mix(col,vec3(.05,.06,.045),c);}' +
    /* свет: ключевой с тенью, небо сверху, лаймовый контровой */
    'float amb=.50+.15*n.y,rim=pow(1.-max(n.z,0.),3.);vec3 lit=col*(vec3(.96,1.,.98)*amb+vec3(1.04,1.,.93)*.62*nl*sh)+vec3(.62,.85,.22)*rim*.16*(1.-M.w);' +
    'vec3 hv=normalize(L+vec3(0.,0.,1.));float sp=pow(max(dot(n,hv),0.),48.);lit+=vec3(1.)*sp*sh*(cov*.16+wet*.5);lit+=PC*wet*.10;if(gr==9)lit+=vec3(.25)*pow(max(dot(n,hv),0.),12.);' +
    /* экран приложения */
    'vec3 ui=vU.z>.5?mix(UC*.62,vec3(.52,.64,.2),EX.x<0.?1.:0.):UC;vec4 t=vec4(0.);if(vU.z<.5&&vL.z>0.&&CE.z>0.){vec2 q=vU.xy/abs(EX)*.5+.5;t=texture2D(TX,CE.xy+vec2(q.x,1.-q.y)*CE.zw);ui=mix(ui,t.rgb/max(t.a,.01),t.a*K.z*0.+t.a);}' +
    'gl_FragColor=vec4(mix(lit,ui,M.w),1.);}';
  var VB = 'attribute vec3 aP,aN;attribute float aK;uniform vec4 Q;uniform vec3 P;uniform float S;varying float vK;varying vec3 vO;' + VCAM + 'void main(){vK=aK;vO=aP;place(rt(Q,aP*S)+P,rt(Q,aN));}';
  var FB = HEAD + 'uniform vec3 L,PC;varying float vK;varying vec3 vO;' + LIT + NOISE + 'void main(){vec3 n=normalize(vN);float nl=max(dot(n,L),0.),sh=shade(nl);vec3 c;float g=20.;' +
    'if(vK<.5){float hair=ns(vec2(atan(vO.z,vO.x)*9.,vO.y*3.));c=mix(vec3(.80,.68,.48),vec3(.55,.42,.27),hair);c=mix(PC*(.9+.14*hair),c,smoothstep(.13,.24,vO.y+hair*.06));}else if(vK<1.5){c=mix(vec3(.62,.64,.62),vec3(.92),.5+.5*sin(vO.y*90.)*.3);g=60.;}else{c=vec3(.90,.87,.76);g=70.;if(vO.y>1.2)c=vec3(.69,.90,.16);}' +
    'vec3 h=normalize(L+vec3(0.,0.,1.));float rim=pow(1.-max(n.z,0.),3.);gl_FragColor=vec4(c*(.44+.14*n.y+.7*nl*sh)+vec3(pow(max(dot(n,h),0.),g)*(vK<.5?.08:.55)*sh)+vec3(.62,.85,.22)*rim*.2,1.);}';
  var FD = HEAD + 'varying vec3 vN,vS;void main(){vec4 e=fract((vS.z*.5+.5)*vec4(1.,255.,65025.,16581375.));e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=e;}';
  var VF = 'attribute vec2 a;varying vec2 v;uniform vec4 B;void main(){v=a;gl_Position=vec4(B.xy+a*B.zw,0.,1.);}', FF = HEAD + 'varying vec2 v;uniform float O;void main(){float d=max(0.,1.-length(v));gl_FragColor=vec4(0.,0.,0.,d*d*O);}';

  function mount(box, o){
    var cv = box.querySelector('canvas'), only = o.only === 'plane', word = o.label || '', gl = null;
    var none = { seek: function(){}, replay: function(){}, label: function(){} };
    var phase = -1; function setPhase(n){ if(n !== phase){ phase = n; if(o.onPhase) o.onPhase(n); } }
    function still(){ var bg = getComputedStyle(box).backgroundImage; box.style.backgroundImage = 'url(/assets/journal/plane-still.webp)' + (bg && bg !== 'none' ? ',' + bg : ''); box.style.backgroundSize = 'contain,auto'; box.style.backgroundPosition = '50% 50%'; box.style.backgroundRepeat = 'no-repeat'; cv.style.display = 'none'; setPhase(3); return none; }
    try{ gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' }); }catch(e){}
    if(!gl) return still();
    function prog(v, f){
      var p = gl.createProgram(), ok = true; [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function(s){ var h = gl.createShader(s[0]); gl.shaderSource(h, s[1]); gl.compileShader(h); if(!gl.getShaderParameter(h, gl.COMPILE_STATUS)){ ok = false; if(window.console) console.warn('plane', gl.getShaderInfoLog(h)); } gl.attachShader(p, h); });
      gl.linkProgram(p); if(!ok || !gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
      var u = {}, a = {}, i, n; for(i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++){ n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } for(i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++){ n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n); }
      return { p: p, u: u, a: a };
    }
    var PL = prog(VS, FS), PD = prog(VS, FD), BR = prog(VB, FB), BD = prog(VB, FD), FL = prog(VF, FF); if(!PL || !PD || !BR || !BD || !FL) return still();
    function buf(m){ var v = gl.createBuffer(), i = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, v); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW); return { v: v, i: i, n: m.i.length }; }
    var MS = PARTS.map(function(p){ return buf(mesh(p)); }), MB = buf(brushMesh()), QF = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, QF); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    /* карта тени */
    var SS = o.touch ? 768 : 1024, st = gl.createTexture(), fb = gl.createFramebuffer(), rb = gl.createRenderbuffer();
    gl.bindTexture(gl.TEXTURE_2D, st); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SS, SS, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function(x){ gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, st, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SS, SS); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    /* ---- холст деталей: подпись и номер для корпуса, содержимое карточек экрана ---- */
    var AT = document.createElement('canvas'), g = AT.getContext('2d'), at = gl.createTexture(), U1 = 352, CELL = {}, logo = new Image(), snap = null; AT.width = AT.height = 1024;
    function cell(k, x, y, w, h){ CELL[k] = [x / 1024, y / 1024, w * U1 / 1024, h * U1 / 1024, w, h, x, y]; }
    cell('hero', 4, 4, 1.36, 1.12); cell('cta', 4, 404, 1.36, .3); cell('row', 4, 516, 1.36, .46); cell('chip', 4, 684, .3, .24); cell('chipon', 120, 684, .3, .24); cell('icon', 236, 684, .22, .22); cell('ava', 330, 684, .24, .24);
    function atlas(){
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1024, 1024);
      var inCell = function(k, f){ var c = CELL[k]; g.save(); g.translate(c[6] + c[4] * U1 / 2, c[7] + c[5] * U1 / 2); g.scale(U1, U1); f(c[4], c[5]); g.restore(); };
      var bar = function(x, y, w, h, c){ g.strokeStyle = c; g.lineCap = 'round'; g.lineWidth = h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke(); };
      inCell('hero', function(w, h){ var gr = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); gr.addColorStop(0, '#5f8a2a'); gr.addColorStop(.55, '#2c5a35'); gr.addColorStop(1, '#173522'); g.fillStyle = gr; g.fillRect(-w / 2, -h / 2, w, h); if(snap){ var s = Math.max(w / snap.width, h / snap.height) * .98; g.drawImage(snap, -snap.width * s / 2, -snap.height * s / 2 + .02, snap.width * s, snap.height * s); } });
      inCell('cta', function(){ g.fillStyle = '#0B1409'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 .135px Inter,-apple-system,sans-serif'; g.scale(.01, .01); g.font = '800 13.5px Inter,-apple-system,sans-serif'; g.fillText(word, 0, .6); });
      inCell('row', function(){ bar(-.56, -.07, .5, .05, 'rgba(255,255,255,.88)'); bar(-.56, .08, .72, .036, 'rgba(234,244,238,.42)'); });
      inCell('chip', function(){ bar(-.07, 0, .14, .035, 'rgba(234,244,238,.6)'); }); inCell('chipon', function(){ bar(-.07, 0, .14, .035, '#0B1409'); });
      inCell('icon', function(){ bar(-.045, -.035, .09, .02, 'rgba(255,255,255,.8)'); bar(-.045, .035, .09, .02, 'rgba(255,255,255,.8)'); });
      if(logo.naturalWidth) g.drawImage(logo, 1024 * .52, 1024 * .79, 1024 * .47, 1024 * .195);
      g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 150px Inter,-apple-system,sans-serif'; g.fillText('5', 1024 * .85, 1024 * .71);
      gl.bindTexture(gl.TEXTURE_2D, at); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, AT); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    var W = 0, H = 0, dpr = 1, t = 0, last = 0, raf = 0, vis = false, mx = 0, my = 0, tx = 0, ty = 0, began = false, want = 0, dead = false;
    var LD = nrm([.40, .70, .66]), LR = nrm([LD[2], 0, -LD[0]]), LU = [LD[1] * LR[2] - LD[2] * LR[1], LD[2] * LR[0] - LD[0] * LR[2], LD[0] * LR[1] - LD[1] * LR[0]];
    function size(){
      var r = box.getBoundingClientRect(); if(!r.width || dead) return; var d = Math.min(o.touch ? 2 : 2, window.devicePixelRatio || 1); if(r.width === W && r.height === H && d === dpr) return;
      dpr = d; W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); shot(); draw();
    }
    /* снимок готового самолёта уходит на карточку приложения: он остаётся в продукте */
    function shot(){ var k = t, a = mx, b = my; mx = my = 0; t = 8.05; draw(); snap = document.createElement('canvas'); var s = Math.min(1, 700 / cv.width); snap.width = Math.max(2, cv.width * s | 0); snap.height = Math.max(2, cv.height * s | 0); snap.getContext('2d').drawImage(cv, 0, 0, snap.width, snap.height); t = k; mx = a; my = b; atlas(); }
    function bindPart(P, m){ gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); [['aU', 4, 0], ['aN', 4, 16], ['aS', 2, 32]].forEach(function(x){ if(P.a[x[0]] >= 0){ gl.enableVertexAttribArray(P.a[x[0]]); gl.vertexAttribPointer(P.a[x[0]], x[1], gl.FLOAT, false, 40, x[2]); } }); }
    function bindBrush(P){ gl.bindBuffer(gl.ARRAY_BUFFER, MB.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, MB.i); [['aP', 3, 0], ['aN', 3, 12], ['aK', 1, 24]].forEach(function(x){ if(P.a[x[0]] >= 0){ gl.enableVertexAttribArray(P.a[x[0]]); gl.vertexAttribPointer(P.a[x[0]], x[1], gl.FLOAT, false, 28, x[2]); } }); }
    function off(P){ for(var k in P.a) if(P.a[k] >= 0) gl.disableVertexAttribArray(P.a[k]); }
    var u3 = function(P, n, v){ if(P.u[n]) gl.uniform3f(P.u[n], v[0], v[1], v[2]); }, u4 = function(P, n, v){ if(P.u[n]) gl.uniform4f(P.u[n], v[0], v[1], v[2], v[3]); }, u1 = function(P, n, v){ if(P.u[n]) gl.uniform1f(P.u[n], v); };
    function draw(){
      if(!W || dead) return;
      var tb = only ? 1e9 : T_B, k = ss(tb - .1, tb + 1.3, t), fly = ss(T_D - .1, T_D + 1, t) * (1 - ss(tb - .4, tb + .15, t)), c = cam(Math.min(t, 9));
      var yaw = mix(c[0], .3, k) + mx * .3 + Math.sin(t * .55) * .04 * (1 - k) + fly * Math.sin(t * 1.05) * .1, pit = mix(c[1], .06, k) + my * .2, rol = fly * (Math.sin(t * 1.25) * .16 - .05);
      var CQ = qm(qa(1, 0, 0, pit), qm(qa(0, 1, 0, -yaw), qa(1, 0, 0, rol)));
      var fit = Math.min(W / mix(c[2], 2.5, k), H / mix(c[2] * .72, 3.75, k)), oy = mix(c[3], 0, k) * .5 + fly * Math.sin(t * 1.9) * .05;
      var CV = [2 * fit / W, 2 * fit / H, 2 * fit * oy / H, 9];
      var L = PARTS.map(function(p){
        var a = spr(t - T_A - p.ia * .07, 8.4, .7), b = spr(t - tb - p.ib * .07, 8.6, .74), bc = cl(b), ac = cl(a), A = p.a, B = p.b, dr = 1 - ac;
        var pos = [mix(p.s[0][0] + Math.sin(t * .8 + p.ph) * .035, A[1][0], a), mix(p.s[0][1] + Math.cos(t * .7 + p.ph) * .045, A[1][1], a) + Math.sin(ac * Math.PI) * .32, mix(p.s[0][2], A[1][2], a)];
        var q = slerp(qm(qa(.3, 1, .2, Math.sin(t * .5 + p.ph) * .16 * dr), p.s[1]), A[2], ac);
        if(p.g === 7){ var sp = Math.max(0, t - T_D + .35); q = qm(q, qa(0, 0, 1, (sp * sp * 9 / (1 + sp * .3)) * (1 - ss(0, .5, bc)))); }
        var out = Math.sin(bc * Math.PI); /* пересборка: деталь отлетает от центра и садится в экран */
        pos = [mix(pos[0], B[1][0], b) + pos[0] * out * .45, mix(pos[1], B[1][1], b) + (pos[1] + .15) * out * .4, mix(pos[2], B[1][2], b) + out * (B[2] === 'none' ? -.2 : .7)];
        return { p: p, q: slerp(q, ID, bc), pos: pos, b: bc, m: ss(.45, .95, bc), th: mix(p.th, B[2] === 'none' ? .01 : .03, ss(.3, .9, bc)) };
      });
      var bp = brush(t), BQ = bp && toY(bp.h);
      function pass(P, D, sh){
        gl.useProgram(P.p); u4(P, 'C', CQ); u4(P, 'V', CV); u3(P, 'Lr', LR); u3(P, 'Lu', LU); u3(P, 'Ld', LD); u3(P, 'L', LD); u1(P, 'SH', sh ? 1 : 0); if(P.u.SM) gl.uniform1i(P.u.SM, 0); if(P.u.TX) gl.uniform1i(P.u.TX, 1); u1(P, 'SZ', 1 / SS); u3(P, 'AL', X);
        L.forEach(function(f, i){
          var p = f.p, j = JOBS[p.g], kind = p.b[2];
          bindPart(P, MS[i]); u4(P, 'Q', f.q); u3(P, 'P', f.pos); u4(P, 'QA', p.a[2]); u3(P, 'PA', p.a[1]); u3(P, 'H', [f.th, f.b, p.tp ? 1 : 0]);
          if(!sh){
            var co = UI[kind], ce = CELL[kind], A0 = p.a[0]; u3(P, 'UC', [co[0] / 255, co[1] / 255, co[2] / 255]); u4(P, 'CE', ce && f.m > 0 ? ce : [0, 0, 0, 0]); if(P.u.EX) gl.uniform2f(P.u.EX, ce ? ce[4] / 2 : kind === 'body' ? -1 : 1, ce ? ce[5] / 2 : 1);
            if(p.x0 === undefined){ var x0 = 9, x1 = -9, y0 = 9, y1 = -9; A0.forEach(function(e){ x0 = Math.min(x0, e[0]); x1 = Math.max(x1, e[0]); y0 = Math.min(y0, e[1]); y1 = Math.max(y1, e[1]); }); p.x0 = x0; p.tall = y1 - y0 > x1 - x0 ? 1 : 0; }
            u1(P, 'TALL', p.tall); u1(P, 'SEED', i * 3.7 % 11); u1(P, 'LOGO', p.logo ? 1 : 0); u4(P, 'M', [p.g, ss(T_D - .1, T_D + .45, t), p.core ? 1 : 0, f.m]);
            if(j){ u3(P, 'PC', j.c); u3(P, 'AL', j.al); u3(P, 'AB', j.bd); u4(P, 'R', j.r); u3(P, 'K', [j.n, Math.max(0, Math.min(j.n, (t - j.t) / j.d)), j.ab ? 1 : 0]); } else { u3(P, 'PC', LIME); u3(P, 'K', [0, 0, 0]); }
          }
          gl.drawElements(gl.TRIANGLES, MS[i].n, gl.UNSIGNED_SHORT, 0);
        });
        off(P);
        if(bp && k <= 0){ gl.useProgram(D.p); u4(D, 'C', CQ); u4(D, 'V', CV); u3(D, 'Lr', LR); u3(D, 'Lu', LU); u3(D, 'Ld', LD); u3(D, 'L', LD); u1(D, 'SH', sh ? 1 : 0); if(D.u.SM) gl.uniform1i(D.u.SM, 0); u1(D, 'SZ', 1 / SS); bindBrush(D); u4(D, 'Q', BQ); u3(D, 'P', bp.p); u1(D, 'S', .72); u3(D, 'PC', bp.c); gl.drawElements(gl.TRIANGLES, MB.n, gl.UNSIGNED_SHORT, 0); off(D); }
      }
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SS, SS); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null); pass(PD, BD, true);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      /* тень на столе */
      var so = (1 - k) * .55 * (1 - fly * .45); if(so > .01){ gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(FL.p); gl.bindBuffer(gl.ARRAY_BUFFER, QF); gl.enableVertexAttribArray(FL.a.a); gl.vertexAttribPointer(FL.a.a, 2, gl.FLOAT, false, 0, 0); u4(FL, 'B', [0, CV[2] - 1.32 * CV[1] - fly * .08, 1.75 * CV[0], .34 * CV[1]]); u1(FL, 'O', so); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); off(FL); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); }
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, at); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, st); pass(PL, BR, false);
    }
    function phases(){ setPhase(t < .3 ? 0 : t < T_A + 1.9 ? 1 : t < T_D + .2 ? 2 : 3); }
    var acc = 0;
    function frame(ts){
      raf = 0; if(!vis || document.hidden || dead){ last = 0; return; }
      var dt = last ? Math.min(.05, (ts - last) / 1000) : .016; last = ts;
      acc += dt; if(o.touch && acc < 1 / 31){ raf = requestAnimationFrame(frame); return; } dt = acc; acc = 0;
      if(o.scrub) t += (want - t) * Math.min(1, dt * 6); else t += dt; mx += (tx - mx) * Math.min(1, dt * 5); my += (ty - my) * Math.min(1, dt * 5);
      phases(); draw();
      var end = only ? 16 : T_END;
      if((o.scrub ? Math.abs(want - t) > .004 : t < end) || Math.abs(tx - mx) + Math.abs(ty - my) > .01) raf = requestAnimationFrame(frame); else last = 0;
    }
    function kick(){ if(!raf && vis && !o.reduced){ last = 0; raf = requestAnimationFrame(frame); } }
    t = o.reduced ? 8.05 : .2; atlas();
    if(window.ResizeObserver) new ResizeObserver(size).observe(box); else window.addEventListener('resize', size);
    size(); logo.onload = function(){ if(W && !dead){ shot(); draw(); } }; logo.src = '/assets/logo-foot.png';
    if(document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ if(W && !dead){ atlas(); draw(); } });
    cv.addEventListener('webglcontextlost', function(e){ e.preventDefault(); dead = true; still(); });
    if(o.reduced){ setPhase(3); return { seek: function(){}, replay: function(){}, label: function(x){ word = x; } }; }
    if(!o.scrub) t = 0; else began = true;
    if('IntersectionObserver' in window) new IntersectionObserver(function(en){
      var r = en[0].intersectionRatio; vis = en[0].isIntersecting; if(r > .45) began = true; if(vis && began) kick();
    }, { threshold: [0, .25, .5] }).observe(box); else { vis = began = true; kick(); }
    document.addEventListener('visibilitychange', function(){ if(!document.hidden && began) kick(); });
    if(!o.touch) box.addEventListener('pointermove', function(e){ var r = box.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1; if(began) kick(); });
    box.addEventListener('pointerleave', function(){ tx = ty = 0; if(began) kick(); });
    return { seek: function(x){ want = x; kick(); }, replay: function(){ if(t < 3 || o.scrub) return; t = 0; began = true; kick(); }, label: function(x){ word = x; atlas(); draw(); }, at: function(x){ t = want = x; phases(); draw(); } };
  }
  window.RochPlane = { mount: mount };
})();
