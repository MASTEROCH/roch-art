/* ROCH · «Самолёт из сарая»: те же детали, другая вещь.
   Тринадцать фанерных пластин лежат вразброс, собираются в биплан, взлетают — и из них же складывается экран приложения.
   Canvas 2D: контуры пластин — точки, повороты — кватернионы, порядок — по глубине. Без библиотек, ES5.
   RochPlane.mount(box, {reduced, touch, label, only:'plane', scrub, onPhase(n)}) → {replay(), label(text), seek(сек)}.
   scrub — время ведёт страница: seek() ставит цель, сцена плавно к ней подъезжает и замирает (статья Journal).
   Нагрев: кадры идут, только пока сцена на экране и ещё движется; потом холст замирает. */
(function(){
  'use strict';
  var N = 52, TAU = Math.PI * 2;
  /* ---- контуры: любой многоугольник → N точек равным шагом по периметру, старт — верхняя левая ---- */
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
  function rr(w, h, r){ /* скруглённый прямоугольник, по часовой от левого верхнего */
    var p = [], c = [[-w / 2 + r, h / 2 - r, Math.PI], [w / 2 - r, h / 2 - r, Math.PI / 2], [w / 2 - r, -h / 2 + r, 0], [-w / 2 + r, -h / 2 + r, -Math.PI / 2]];
    c.forEach(function(o){ for(var i = 0; i <= 5; i++){ var a = o[2] - i / 5 * Math.PI / 2; p.push([o[0] + Math.cos(a) * r, o[1] + Math.sin(a) * r]); } });
    return sample(p);
  }
  function disc(r){ var p = []; for(var i = 0; i < 40; i++){ var a = Math.PI - i / 40 * TAU; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return sample(p); }
  function poly(p){ return sample(p); }
  /* ---- кватернионы ---- */
  function qa(x, y, z, a){ var s = Math.sin(a / 2), l = Math.hypot(x, y, z) || 1; return [x / l * s, y / l * s, z / l * s, Math.cos(a / 2)]; }
  function qm(a, b){ return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]; }
  function slerp(a, b, t){
    var d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if(d < 0){ d = -d; s = -1; }
    var k0 = 1 - t, k1 = t * s; if(d < .9995){ var th = Math.acos(d), sn = Math.sin(th); k0 = Math.sin((1 - t) * th) / sn; k1 = Math.sin(t * th) / sn * s; }
    var q = [a[0] * k0 + b[0] * k1, a[1] * k0 + b[1] * k1, a[2] * k0 + b[2] * k1, a[3] * k0 + b[3] * k1], l = Math.hypot(q[0], q[1], q[2], q[3]);
    return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
  }
  function rot(q, v){
    var x = q[0], y = q[1], z = q[2], w = q[3], tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
    return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
  }
  var ID = [0, 0, 0, 1], FLAT = qa(1, 0, 0, -Math.PI / 2), FACE = qa(0, 1, 0, Math.PI / 2);
  /* ---- детали: [самолёт: контур, место, поворот] · [экран: контур, место, вид] · th — толщина фанеры ----
     Самолёт: нос по +x, верх +y, размах по z. Экран: плоскость xy, 1.56 × 3.2 */
  var FUS = [[1.42, .12], [1.5, -.02], [1.36, -.2], [.4, -.27], [-1.5, -.02], [-1.62, .1], [-1.5, .16], [-.35, .24], [-.1, .16], [.25, .16], [.42, .3], [1.1, .26]].reverse();
  var PARTS = [
    { a: [poly(FUS), [0, 0, .17], ID], b: [rr(1.6, 3.2, .24), [0, 0, -.06], 'body'], th: .05 },
    { a: [poly(FUS), [0, 0, -.17], ID], b: [rr(1.36, 1.12, .13), [0, .56, .05], 'hero'], th: .05 },
    { a: [rr(.66, 3.5, .2), [.42, .74, 0], qm(FLAT, ID)], b: [rr(1.36, .3, .15), [0, -1.3, .06], 'cta'], th: .055 },
    { a: [rr(.6, 3.0, .18), [.36, -.24, 0], qm(FLAT, ID)], b: [rr(1.36, .46, .1), [0, -.86, .05], 'row'], th: .055 },
    { a: [rr(.075, 1.0, .03), [.58, .25, 1.18], ID], b: [rr(.3, .24, .08), [-.53, -.36, .06], 'chip'], th: .05 },
    { a: [rr(.075, 1.0, .03), [.24, .25, 1.18], ID], b: [rr(.3, .24, .08), [-.177, -.36, .06], 'chipon'], th: .05 },
    { a: [rr(.075, 1.0, .03), [.58, .25, -1.18], ID], b: [rr(.3, .24, .08), [.177, -.36, .06], 'chip'], th: .05 },
    { a: [rr(.075, 1.0, .03), [.24, .25, -1.18], ID], b: [rr(.3, .24, .08), [.53, -.36, .06], 'chip'], th: .05 },
    { a: [rr(.42, 1.25, .13), [-1.36, .12, 0], qm(FLAT, ID)], b: [rr(.72, .1, .05), [-.32, -.12, .06], 'text'], th: .045 },
    { a: [poly([[-.3, .5], [-.02, .5], [.3, -.02], [-.26, -.02]]), [-1.36, .14, 0], ID], b: [rr(.22, .22, .07), [.5, 1.33, .06], 'icon'], th: .045 },
    { a: [rr(.13, 1.3, .06), [1.56, .02, 0], FACE], b: [rr(.5, .09, .045), [-.1, 1.36, .06], 'title'], th: .04, prop: true },
    { a: [disc(.21), [.62, -.62, .36], ID], b: [disc(.12), [-.54, 1.33, .06], 'ava'], th: .07 },
    { a: [disc(.21), [.62, -.62, -.36], ID], b: [disc(.085), [.5, -.86, .1], 'dot'], th: .07 }
  ];
  /* вразброс: места и повороты заданы, а не случайны — кадр одинаковый у всех */
  PARTS.forEach(function(p, i){
    var g = i * 2.39996, r = .55 + 1.25 * Math.sqrt((i + .6) / PARTS.length), s = Math.sin(i * 12.9898) * 43758.5453; s -= Math.floor(s);
    p.s = [[Math.cos(g) * r * 1.12, Math.sin(g) * r * .82 - .05, (s - .5) * 1.5], qm(qa(Math.sin(i * 3.1), Math.cos(i * 1.7), .6, .7 + s * 1.9), p.a[2])];
    p.ph = s * TAU; p.i = i;
  });
  var ORDER_A = [0, 1, 3, 4, 5, 6, 7, 2, 8, 9, 11, 12, 10], ORDER_B = [0, 11, 10, 9, 1, 8, 4, 5, 6, 7, 3, 12, 2];
  ORDER_A.forEach(function(k, j){ PARTS[k].ia = j; }); ORDER_B.forEach(function(k, j){ PARTS[k].ib = j; });
  var UI = { body: [14, 20, 16], hero: [38, 56, 40], cta: [212, 255, 79], row: [26, 36, 29], chip: [34, 46, 37], chipon: [212, 255, 79], text: [190, 206, 194], icon: [44, 60, 48], title: [228, 238, 230], ava: [212, 255, 79], dot: [212, 255, 79] };
  var WOOD = [236, 206, 158], EDGE = [168, 126, 80];
  /* ---- ход: пружина в замкнутом виде — кадр зависит только от времени ---- */
  function spr(t, w, z){ if(t <= 0) return 0; var wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t)); }
  function ss(a, b, x){ x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function mix(a, b, t){ return a + (b - a) * t; }
  var T_A = .75, T_B = 5.1, T_END = 9.2;

  function mount(box, o){
    var cv = box.querySelector('canvas'), g = cv.getContext('2d'), only = o.only === 'plane', word = o.label || '';
    var W = 0, H = 0, dpr = 1, t = 0, last = 0, raf = 0, vis = false, mx = 0, my = 0, tx = 0, ty = 0, phase = -1, began = false, want = 0;
    function size(){
      var r = box.getBoundingClientRect(); if(!r.width) return;
      dpr = Math.min(o.touch ? 1.75 : 2, window.devicePixelRatio || 1); W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); draw();
    }
    function setPhase(n){ if(n !== phase){ phase = n; if(o.onPhase) o.onPhase(n); } }
    function draw(){
      if(!W) return;
      var tb = only ? 1e9 : T_B, k = ss(tb - .1, tb + 1.2, t), fly = ss(T_A + 1.5, T_A + 2.6, t) * (1 - ss(tb - .35, tb + .15, t));
      /* камера: стол → три четверти самолёта → экран почти анфас */
      var yaw = mix(mix(-.32, .62, ss(.5, 2.4, t)), .3, k) + mx * .22 + Math.sin(t * .55) * .05 * (1 - k) + fly * Math.sin(t * 1.1) * .06;
      var pit = mix(mix(.5, .34, ss(.5, 2.4, t)), .06, k) + my * .14, rol = fly * Math.sin(t * 1.25) * .1 - .06 * fly;
      var cam = qm(qa(1, 0, 0, pit), qm(qa(0, 1, 0, -yaw), qa(1, 0, 0, rol)));
      var fit = Math.min(W / mix(mix(4.9, 3.75, ss(.5, 2, t)), 2.5, k), H / mix(mix(3.5, 2.75, ss(.5, 2, t)), 3.75, k)), D = 9;
      var oy = H / 2 + (fly * Math.sin(t * 1.9) * .05 - mix(.12, 0, k) * ss(.5, 2, t)) * fit;
      var L = [.42, .74, .52], faces = []; ty0 = oy;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      PARTS.forEach(function(p){
        var a = spr(t - T_A - p.ia * .085, 8.2, .66), b = spr(t - tb - p.ib * .07, 8.6, .74), bc = Math.max(0, Math.min(1, b));
        var A = p.a, Bp = p.b, ac = Math.max(0, Math.min(1, a));
        var drift = (1 - ac), sx = p.s[0][0] + Math.sin(t * .8 + p.ph) * .035, sy = p.s[0][1] + Math.cos(t * .7 + p.ph) * .045;
        var pos = [mix(sx, A[1][0], a), mix(sy, A[1][1], a) + Math.sin(ac * Math.PI) * .32, mix(p.s[0][2], A[1][2], a)];
        var q = slerp(qm(qa(.3, 1, .2, Math.sin(t * .5 + p.ph) * .16 * drift), p.s[1]), A[2], ac);
        if(p.prop){ var sp = Math.max(0, t - T_A - 1.6); q = qm(q, qa(0, 0, 1, (sp * sp * 5 / (1 + sp * .35)) * (1 - ss(0, .5, bc)))); }
        /* пересборка: деталь отлетает от центра и садится в экран */
        var out = Math.sin(bc * Math.PI);
        pos = [mix(pos[0], Bp[1][0], b) + pos[0] * out * .45, mix(pos[1], Bp[1][1], b) + (pos[1] + .15) * out * .4, mix(pos[2], Bp[1][2], b) + out * .7];
        q = slerp(q, ID, bc);
        var m = ss(.45, .95, bc), th = mix(p.th, .03, m), nq = qm(cam, q), n = rot(nq, [0, 0, 1]), front = [], rear = [], z = 0;
        for(var i = 0; i < N; i++){
          var u = mix(A[0][i][0], Bp[0][i][0], bc), v = mix(A[0][i][1], Bp[0][i][1], bc);
          for(var f = 0; f < 2; f++){
            var w = rot(q, [u, v, f ? -th / 2 : th / 2]), c = rot(cam, [w[0] + pos[0], w[1] + pos[1], w[2] + pos[2]]), pr = D / (D - c[2]);
            (f ? rear : front).push([W / 2 + c[0] * fit * pr, oy - c[1] * fit * pr]); z += c[2];
          }
        }
        faces.push({ p: p, z: z / N / 2 + (m > .5 ? Bp[1][2] * 2 : 0), fr: n[2] >= 0 ? front : rear, bk: n[2] >= 0 ? rear : front, n: n, m: m, nq: nq, q: q, pos: pos, cam: cam, b: bc, fit: fit });
      });
      faces.sort(function(x, y){ return x.z - y.z; });
      /* тень на столе */
      var sh = (1 - k) * .5; if(sh > .01){ var gs = g.createRadialGradient(W / 2, oy + fit * 1.28, 0, W / 2, oy + fit * 1.28, fit * 1.7); gs.addColorStop(0, 'rgba(0,0,0,' + sh.toFixed(3) + ')'); gs.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(0, (oy + fit * 1.28) * .8); g.scale(1, .2); g.fillStyle = gs; g.fillRect(0, 0, W, H * 6); g.restore(); }
      faces.forEach(function(f){ plate(f, L); });
    }
    /* пластина экрана — со скруглёнными углами: кривая идёт через середины отрезков */
    function soft(P){ var n = P.length, a = P[n - 1], b = P[0]; g.beginPath(); g.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); for(var i = 0; i < n; i++){ a = P[i]; b = P[(i + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } g.closePath(); }
    function path(P){ g.beginPath(); g.moveTo(P[0][0], P[0][1]); for(var i = 1; i < P.length; i++) g.lineTo(P[i][0], P[i][1]); g.closePath(); }
    function rgb(c, l, a){ return 'rgba(' + Math.min(255, c[0] * l | 0) + ',' + Math.min(255, c[1] * l | 0) + ',' + Math.min(255, c[2] * l | 0) + ',' + (a === undefined ? 1 : a) + ')'; }
    function pt(f, u, v){ var w = rot(f.q, [u, v, .02]), c = rot(f.cam, [w[0] + f.pos[0], w[1] + f.pos[1], w[2] + f.pos[2]]), pr = 9 / (9 - c[2]); return [W / 2 + c[0] * f.fit * pr, ty0 - c[1] * f.fit * pr]; }
    var ty0 = 0;
    function plate(f, L){
      var shape = f.m > .35 ? soft : path, n = f.n, s = n[2] >= 0 ? 1 : -1, l = Math.max(0, (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) * s), m = f.m, ui = UI[f.p.b[2]], tint = 1 - (f.p.i % 4) * .035;
      var lw = .66 + .46 * l, i, j;
      var ec = [mix(EDGE[0], ui[0] * .6, m), mix(EDGE[1], ui[1] * .6, m), mix(EDGE[2], ui[2] * .6, m)];
      g.fillStyle = rgb(ec, .72 + .3 * l); g.strokeStyle = g.fillStyle; g.lineWidth = .6; g.lineJoin = 'round';
      shape(f.bk); g.fill();
      for(i = 0; i < N; i++){ j = (i + 1) % N; g.beginPath(); g.moveTo(f.bk[i][0], f.bk[i][1]); g.lineTo(f.bk[j][0], f.bk[j][1]); g.lineTo(f.fr[j][0], f.fr[j][1]); g.lineTo(f.fr[i][0], f.fr[i][1]); g.closePath(); g.fill(); g.stroke(); }
      /* слой фанеры — светлая нитка посередине торца */
      if(m < .9){ g.strokeStyle = 'rgba(238,212,170,' + (.5 * (1 - m)).toFixed(3) + ')'; g.lineWidth = Math.max(.6, f.fit * .008); g.beginPath(); for(i = 0; i <= N; i++){ j = i % N; var ex = (f.bk[j][0] + f.fr[j][0]) / 2, ey = (f.bk[j][1] + f.fr[j][1]) / 2; if(i) g.lineTo(ex, ey); else g.moveTo(ex, ey); } g.stroke(); }
      var bright = mix(lw * tint, 1, m), fc = [mix(WOOD[0], ui[0], m), mix(WOOD[1], ui[1], m), mix(WOOD[2], ui[2], m)];
      shape(f.fr); g.fillStyle = rgb(fc, bright); g.fill();
      if(m < .98){ /* волокно */
        g.save(); g.clip(); g.globalAlpha = (1 - m) * .42; g.strokeStyle = 'rgb(140,98,56)'; g.lineWidth = Math.max(.5, f.fit * .007);
        var o0 = f.p.a[0], x0 = 9, x1 = -9, y0 = 9, y1 = -9; o0.forEach(function(c){ x0 = Math.min(x0, c[0]); x1 = Math.max(x1, c[0]); y0 = Math.min(y0, c[1]); y1 = Math.max(y1, c[1]); });
        var tall = y1 - y0 > x1 - x0, cnt = Math.max(2, Math.round((tall ? x1 - x0 : y1 - y0) / .085));
        for(i = 1; i < cnt; i++){
          g.beginPath();
          for(j = 0; j <= 8; j++){ var e = j / 8, wv = Math.sin(e * 5 + i * 1.7 + f.p.ph) * .014, q = tall ? pt(f, mix(x0, x1, i / cnt) + wv, mix(y0, y1, e)) : pt(f, mix(x0, x1, e), mix(y0, y1, i / cnt) + wv); if(j) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }
          g.stroke();
        }
        g.restore();
      }
      /* контровой лайм по кромке — свет сайта */
      shape(f.fr); g.lineWidth = mix(1, f.p.b[2] === 'body' ? 1.6 : .8, m); g.strokeStyle = f.p.b[2] === 'body' ? 'rgba(212,255,79,' + mix(.18, .55, m).toFixed(3) + ')' : 'rgba(' + (m > .5 ? '255,255,255,' + (.14 * m).toFixed(3) : '255,240,205,' + (.3 * (1 - m)).toFixed(3)) + ')'; g.stroke();
      if(m > .6) detail(f, ss(.75, 1, f.b));
    }
    /* то, чем пластина стала: слова, картинка, время */
    function detail(f, a){
      if(a <= 0) return; var kind = f.p.b[2], fs = f.fit, c0 = pt(f, 0, 0), cx = pt(f, .5, 0), an = Math.atan2(cx[1] - c0[1], cx[0] - c0[0]);
      function bar(u, v, w, h, col){ var A = pt(f, u, v), B = pt(f, u + w, v); g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = h * fs; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke(); }
      g.save(); g.globalAlpha = a;
      if(kind === 'hero'){ /* самолёт остаётся в продукте */
        soft(f.fr); g.clip(); var gr = g.createLinearGradient(c0[0] - fs * .6, c0[1] - fs * .5, c0[0] + fs * .6, c0[1] + fs * .5); gr.addColorStop(0, 'rgba(212,255,79,.34)'); gr.addColorStop(1, 'rgba(123,224,168,.08)'); g.fillStyle = gr; g.fillRect(c0[0] - fs, c0[1] - fs, fs * 2, fs * 2);
        var pl = [[-.34, -.06], [.36, .22], [.06, -.26], [-.02, -.1]], q; g.fillStyle = 'rgba(244,255,214,.95)'; g.beginPath(); pl.forEach(function(v, i){ q = pt(f, v[0], v[1]); if(i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); g.fill();
        g.strokeStyle = 'rgba(244,255,214,.5)'; g.lineWidth = fs * .018; g.setLineDash([fs * .05, fs * .05]); g.beginPath(); for(var i = 0; i <= 14; i++){ var e = i / 14; q = pt(f, -.62 + e * .42, -.34 + e * e * .22); if(i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); } g.stroke();
      }
      else if(kind === 'cta'){ g.translate(c0[0], c0[1]); g.rotate(an); g.fillStyle = '#0B1409'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 ' + (fs * .135).toFixed(1) + 'px Inter,-apple-system,sans-serif'; g.fillText(word, 0, fs * .005); }
      else if(kind === 'chip' || kind === 'chipon') bar(-.07, 0, .14, .035, kind === 'chip' ? 'rgba(234,244,238,.55)' : '#0B1409');
      else if(kind === 'row'){ bar(-.56, .07, .5, .05, 'rgba(255,255,255,.85)'); bar(-.56, -.08, .72, .036, 'rgba(234,244,238,.4)'); }
      else if(kind === 'icon'){ bar(-.045, .035, .09, .02, 'rgba(255,255,255,.75)'); bar(-.045, -.035, .09, .02, 'rgba(255,255,255,.75)'); }
      g.restore();
    }
    function phases(){ setPhase(t < .3 ? 0 : t < T_A + 1.35 ? 1 : t < T_B + 1.15 || only ? 2 : 3); }
    var acc = 0;
    function frame(ts){
      raf = 0; if(!vis || document.hidden){ last = 0; return; }
      var dt = last ? Math.min(.05, (ts - last) / 1000) : .016; last = ts;
      acc += dt; if(o.touch && acc < 1 / 38){ raf = requestAnimationFrame(frame); return; } dt = acc; acc = 0;
      if(o.scrub) t += (want - t) * Math.min(1, dt * 6); else t += dt; mx += (tx - mx) * Math.min(1, dt * 5); my += (ty - my) * Math.min(1, dt * 5);
      phases(); draw();
      var end = only ? 14 : T_END;
      if((o.scrub ? Math.abs(want - t) > .004 : t < end) || Math.abs(tx - mx) + Math.abs(ty - my) > .01) raf = requestAnimationFrame(frame); else last = 0;
    }
    function kick(){ if(!raf && vis && !o.reduced){ last = 0; raf = requestAnimationFrame(frame); } }
    if(window.ResizeObserver) new ResizeObserver(size).observe(box); else window.addEventListener('resize', size);
    size();
    if(o.reduced){ t = 3.3; draw(); setPhase(3); return { seek: function(){}, replay: function(){}, label: function(x){ word = x; } }; }
    t = .2; draw(); t = o.scrub ? .2 : 0; if(o.scrub) began = true;
    if('IntersectionObserver' in window) new IntersectionObserver(function(en){
      var r = en[0].intersectionRatio; vis = en[0].isIntersecting; if(r > .45) began = true; if(vis && began) kick();
    }, { threshold: [0, .25, .5] }).observe(box); else { vis = began = true; kick(); }
    document.addEventListener('visibilitychange', function(){ if(!document.hidden && began) kick(); });
    if(!o.touch) box.addEventListener('pointermove', function(e){ var r = box.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1; if(began) kick(); });
    box.addEventListener('pointerleave', function(){ tx = ty = 0; if(began) kick(); });
    return { seek: function(x){ want = x; kick(); }, replay: function(){ if(t < 2.4 || o.scrub) return; t = 0; began = true; kick(); }, label: function(x){ word = x; draw(); } };
  }
  window.RochPlane = { mount: mount };
})();
