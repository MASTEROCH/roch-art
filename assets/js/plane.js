/* ROCH · «Самолёт из сарая»: тот же стол, те же детали.
   Набор разложен на рабочем коврике → поднимается взрыв-схемой → встаёт на места волнами, с ударом и опилками → кисть красит →
   самолёт взлетает и разлетается вихрем, коврик встаёт и стягивается в телефон, а детали переворачиваются и садятся на него экраном:
   винт стал заголовком, борт — карточкой неба, раскосы — столбиками высоты, верхнее крыло — кнопкой. Кнопку нажимают — самолёт облетает телефон.
   WebGL без библиотек, ES5: у каждой детали есть объём, глубину и тень считает видеокарта.
   RochPlane.mount(box, {reduced, touch, lang, only:'plane', scrub, onPhase(n)}) → {replay(событие), lang(ru|en), seek(сек)}.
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
  /* скруглённый прямоугольник с частыми точками в углах: 17 на угол, 12 на сторону — корпус и карточки гладкие */
  function rd(w, h, r){
    var p = [], c = [[-w / 2 + r, h / 2 - r, Math.PI], [w / 2 - r, h / 2 - r, Math.PI / 2], [w / 2 - r, -h / 2 + r, 0], [-w / 2 + r, -h / 2 + r, -Math.PI / 2]], i, k;
    for(k = 0; k < 4; k++){ var o = c[k], n = c[(k + 1) % 4], e, b; for(i = 0; i < 17; i++){ var a = o[2] - i / 16 * Math.PI / 2; e = [o[0] + Math.cos(a) * r, o[1] + Math.sin(a) * r]; p.push(e); } b = [n[0] + Math.cos(n[2]) * r, n[1] + Math.sin(n[2]) * r]; for(i = 1; i < 13; i++) p.push([e[0] + (b[0] - e[0]) * i / 13, e[1] + (b[1] - e[1]) * i / 13]); }
    return p;
  }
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
  function rot(q, v){ var x = q[1] * v[2] - q[2] * v[1] + q[3] * v[0], y = q[2] * v[0] - q[0] * v[2] + q[3] * v[1], z = q[0] * v[1] - q[1] * v[0] + q[3] * v[2]; return [v[0] + 2 * (q[1] * z - q[2] * y), v[1] + 2 * (q[2] * x - q[0] * z), v[2] + 2 * (q[0] * y - q[1] * x)]; }
  var ID = [0, 0, 0, 1], FLAT = qa(1, 0, 0, -Math.PI / 2), FACE = qa(0, 1, 0, Math.PI / 2);

  /* ---- конструкция. Нос по +x, верх +y, размах по z ----
     Корпус — брусок со стенками, к хвосту сужается. Нижнее крыло подведено под днище, верхнее стоит на стойках от корпуса и нижнего крыла,
     шасси — четыре раскоса, ось, два колеса. Все стыки в касание: стойка кончается там, где начинается крыло. */
  var FUS = [[-1.5, .16], [-.42, .24], [-.14, .15], [.2, .15], [.38, .3], [1.1, .26], [1.42, .12], [1.5, -.02], [1.38, -.2], [.72, -.27], [.04, -.27], [-1.5, -.02], [-1.62, .1]];
  var CORE = FUS.map(function(p){ return [p[0] * .985 - .004, p[1] * .95]; });
  function rod(a, b, w){ var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]); return [rr(w, l, w * .3), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], toY(d)]; }
  /* холмы на карточке неба: гребень и скруглённый низ */
  var HILL = (function(){ var p = [], i; for(i = 0; i <= 30; i++){ var x = -.703 + 1.406 * i / 30; p.push([x, .06 + .13 * Math.sin(x * 2.6 + 2.5) + .045 * Math.sin(x * 6.4 + .6)]); }
    for(i = 0; i <= 6; i++){ var a = -i / 6 * Math.PI / 2; p.push([.58 + Math.cos(a) * .123, -.16 + Math.sin(a) * .12]); } for(i = 0; i <= 6; i++){ a = -Math.PI / 2 - i / 6 * Math.PI / 2; p.push([-.58 + Math.cos(a) * .123, -.16 + Math.sin(a) * .12]); } return sample(p); })();
  var fus = sample(FUS), WT = .76, WB = -.2975, strut = rr(.085, WT - WB - .055, .035), sy = (WT + WB) / 2, MY = -.92, bar = rd(.036, .24, .017);
  /* a — место в самолёте · b — место на экране · k — на коврике [x, z, поворот°] · e — куда отъезжает на взрыв-схеме · w — волна сборки · l — слой экрана на взрыв-схеме
     g — что красим: 1 верхнее крыло · 2 корпус · 3 нижнее крыло · 4 стабилизатор · 5 киль · 6 колесо · 7 винт · 8 кок · 9 стекло · 10 коврик */
  var PARTS = [
    { a: [fus, [0, 0, .17], ID], b: [rd(1.42, 1.36, .13), [0, .355, .08], 'hero'], th: .045, g: 2, tp: 1, logo: 1, k: [-.62, -.04, 0], e: [0, 0, .85], w: 0, l: .3 },
    { a: [fus, [0, 0, -.17], ID], b: [HILL, [0, -.045, .118], 'hill'], th: .045, g: 2, tp: 1, logo: 2, k: [-.62, .58, 0], e: [0, 0, -.85], w: 0, l: .62 },
    { a: [rr(.68, 3.6, .26), [.42, WT, 0], FLAT], b: [rd(1.42, .31, .155), [0, -1.455, .1], 'cta'], th: .055, g: 1, k: [-.5, -1.4, 90], e: [0, .78, 0], w: 6, l: .75 },
    { a: [rr(.6, 3.1, .23), [.38, WB, 0], FLAT], b: [rd(1.42, .34, .1), [0, -1.075, .085], 'row'], th: .055, g: 3, k: [-.75, -.68, 90], e: [0, -.42, 0], w: 1, l: .5 },
    { a: [strut, [.6, sy, 1.24], ID], b: [rd(.68, .44, .11), [-.37, -.62, .085], 'alt'], th: .05, g: 0, k: [-1.85, 1.73, 90], e: [.12, .3, .5], w: 5, l: .55 },
    { a: [strut, [.24, sy, 1.24], ID], b: [rd(.68, .44, .11), [.37, -.62, .085], 'spd'], th: .05, g: 0, k: [-.72, 1.73, 90], e: [-.12, .3, .5], w: 5, l: .55 },
    { a: [strut, [.6, sy, -1.24], ID], b: [rd(.036, .3, .016), [.868, .62, 0], 'key'], th: .05, g: 0, k: [.41, 1.73, 90], e: [.12, .3, -.5], w: 5, l: 0 },
    { a: [strut, [.24, sy, -1.24], ID], b: [rd(.036, .42, .016), [-.868, .72, 0], 'key'], th: .05, g: 0, k: [1.54, 1.73, 90], e: [-.12, .3, -.5], w: 5, l: 0 },
    { a: [rr(.42, 1.3, .16), [-1.33, .09, 0], FLAT], b: [rd(.9, .19, .095), [-.2, .885, .13], 'pill'], th: .045, g: 4, k: [1.72, -.1, 90], e: [-.8, 0, 0], w: 7, l: .85 },
    { a: [sample([[-.27, .52], [-.02, .5], [.3, 0], [-.27, 0]]), [-1.31, .145, 0], ID], b: [rd(.27, .27, .09), [.575, 1.23, .085], 'icon'], th: .045, g: 5, k: [1.24, -.62, 0], e: [-.5, .55, 0], w: 7, l: .5 },
    { a: [rr(.14, 1.34, .065), [1.555, -.01, 0], FACE], b: [rd(.95, .2, .06), [.09, 1.23, .075], 'title'], th: .04, g: 7, k: [1.72, .4, 90], e: [.62, 0, 0], w: 8, l: .4 },
    { a: [disc(.22), [.66, -.68, .36], ID], b: [disc(.135), [-.575, 1.23, .085], 'ava'], th: .08, g: 6, k: [1.64, -1.4, 0], e: [0, -.72, .7], w: 3, l: .5 },
    { a: [disc(.22), [.66, -.68, -.36], ID], b: [disc(.115), [.52, .855, .1], 'sun'], th: .08, g: 6, k: [2.2, -1.4, 0], e: [0, -.72, -.7], w: 3, l: .46 },
    { a: [sample(CORE), [0, 0, 0], ID], b: [rd(.44, .125, .0624), [0, 1.565, .066], 'isle'], th: .3, g: 2, tp: 1, core: 1, k: [-.62, 1.17, 0], e: [0, 0, 0], w: 0, l: .15 },
    { a: [rr(.055, .64, .02), [.62, .42, .2], ID], b: [bar, [0, 0, 0], 'bar'], th: .035, g: 0, k: [1.32, .7, 90], e: [.1, .42, .22], w: 4, l: .75 },
    { a: [rr(.055, .64, .02), [.24, .42, .2], ID], b: [bar, [0, 0, 0], 'bar'], th: .035, g: 0, k: [2.06, .7, 90], e: [-.1, .42, .22], w: 4, l: .75 },
    { a: [rr(.055, .64, .02), [.62, .42, -.2], ID], b: [bar, [0, 0, 0], 'bar'], th: .035, g: 0, k: [1.32, .84, 90], e: [.1, .42, -.22], w: 4, l: .75 },
    { a: [rr(.055, .64, .02), [.24, .42, -.2], ID], b: [bar, [0, 0, 0], 'bar'], th: .035, g: 0, k: [2.06, .84, 90], e: [-.1, .42, -.22], w: 4, l: .75 },
    { a: rod([.66, -.68, -.4], [.66, -.68, .4], .05), b: [bar, [0, 0, 0], 'bar'], th: .05, g: 0, k: [1.7, 1.34, 90], e: [0, -.72, 0], w: 3, l: .75 },
    { a: rod([.5, -.31, .16], [.655, -.68, .27], .055), b: [bar, [0, 0, 0], 'bar'], th: .04, g: 0, k: [1.3, 1.02, 90], e: [-.1, -.56, .24], w: 2, l: .75 },
    { a: rod([.86, -.24, .16], [.665, -.68, .27], .055), b: [bar, [0, 0, 0], 'bar'], th: .04, g: 0, k: [1.82, 1.02, 90], e: [.1, -.56, .24], w: 2, l: .75 },
    { a: rod([.5, -.31, -.16], [.655, -.68, -.27], .055), b: [bar, [0, 0, 0], 'bar'], th: .04, g: 0, k: [1.3, 1.16, 90], e: [-.1, -.56, -.24], w: 2, l: .75 },
    { a: rod([.86, -.24, -.16], [.665, -.68, -.27], .055), b: [bar, [0, 0, 0], 'bar'], th: .04, g: 0, k: [1.82, 1.16, 90], e: [.1, -.56, -.24], w: 2, l: .75 },
    { a: [disc(.095), [1.585, -.01, 0], FACE], b: [disc(.032), [-.555, .885, .15], 'dot'], th: .13, g: 8, k: [2.25, -.66, 0], e: [1.0, 0, 0], w: 9, l: 1 },
    { a: [rr(.24, .24, .07), [.33, .36, 0], qm(qa(0, 0, 1, .5), FACE)], b: [disc(.105), [.545, -1.455, .125], 'arr'], th: .022, g: 9, k: [1.85, -.66, 0], e: [0, .42, 0], w: 6.6, l: 1 },
    { a: [rd(5.2, 4, .2), [0, MY - .03, 0], FLAT], b: [rd(1.72, 3.5, .29), [0, 0, 0], 'body'], th: .06, g: 10, mat: 1 }
  ];
  var MAT = 25, BARS = [14, 15, 16, 17, 18, 19, 20, 21, 22], RISE = [.3, .36, .5, .46, .62, .7, .84, .92, 1];
  BARS.forEach(function(k, j){ PARTS[k].b = [bar, [.158 + j * .0585, -1.078, .11], 'bar']; PARTS[k].n = j; });
  /* очередь посадки на экран: от корпуса наружу */
  var OUT = [0, 12, 1, 13, 11, 10, 9, 6, 7, 4, 5, 3, 14, 15, 16, 17, 18, 19, 20, 21, 22, 2, 24, 8, 23];
  OUT.forEach(function(k, j){ PARTS[k].o = j; });
  PARTS.forEach(function(p, i){ var s = Math.sin(i * 12.9898) * 43758.5453; p.i = i; p.r = s - Math.floor(s); });
  var UI = { body: [14, 22, 17], hero: [40, 62, 122], hill: [16, 25, 46], cta: [212, 255, 79], row: [27, 39, 31], alt: [27, 39, 31], spd: [27, 39, 31], key: [150, 162, 152], pill: [9, 17, 12], icon: [30, 43, 35], title: [14, 22, 17], ava: [212, 255, 79], sun: [255, 240, 214], isle: [3, 4, 3], bar: [66, 86, 70], dot: [212, 255, 79], arr: [11, 20, 9] };
  var LIME = [.69, .90, .16], CREAM = [1.03, .965, .815], GLOW = [.83, 1, .31];
  var TXT = { ru: { name: 'Биплан № 5', ready: 'Готов к полёту', air: 'Курс на закат', alt: 'Высота', m: 'м', spd: 'Скорость', k: 'км/ч', way: 'Сарай → Небо', go: 'Запустить', on: 'Летим!' }, en: { name: 'Biplane No. 5', ready: 'Ready to fly', air: 'Into the sunset', alt: 'Altitude', m: 'm', spd: 'Speed', k: 'km/h', way: 'Shed → Sky', go: 'Launch', on: 'Flying!' } };

  /* ---- ход ---- */
  function spr(t, w, z){ if(t <= 0) return 0; var wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t)); }
  function cl(x){ return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ss(a, b, x){ x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }
  function io(x){ x = cl(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(2 - 2 * x, 3) / 2; }
  function out(x){ return 1 - Math.pow(1 - cl(x), 3.4); }
  function mix(a, b, t){ return a + (b - a) * t; }
  function mix3(a, b, t){ return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; }
  function add(a, b){ return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  /* сколько осталось до места: чуть отвести назад, разогнаться, удар на 72 % и короткий отскок */
  function left(x){ if(x <= 0) return 1; if(x >= 1) return 0; if(x < .72){ var u = x / .72; return 1 - u * u * u + (u < .55 ? .1 * Math.sin(Math.PI * u / .55) : 0); } var v = (x - .72) / .28; return .04 * Math.sin(v * Math.PI) * (1 - v); }
  /* T_R подъём с коврика · T_S первая деталь встаёт · T_L самолёт падает на колёса · T_D краска готова · T_B вихрь · T_C слои экрана щёлкают · T_U экран зажёгся · T_P кнопку нажали */
  var T_R = .9, T_S = 1.95, T_L = 3.13, T_D = 7.15, T_B = 8.7, T_C = T_B + 1.95, T_U = T_B + 2.75, T_P = T_U + 1.05, T_END = T_P + 5.2, SNAP = .36, WAVE = .155;
  function at0(p){ return T_S + p.w * WAVE + (p.w === 2 || p.w === 4 || p.w === 5 ? (p.i % 4) * .02 : 0); }
  /* удары: по ним вздрагивает весь самолёт и летят опилки */
  var HIT = [[0, [0, 0, .035], [0, 0, .2], 10], [1, [0, .04, 0], [.38, -.3, 0], 10], [3, [0, .025, 0], [.66, -.68, 0], 6], [5, [0, -.012, 0], [.42, .2, 0], 6], [6, [0, -.06, 0], [.42, .8, 0], 22], [7, [.04, 0, 0], [-1.3, .1, 0], 8], [9, [-.045, 0, 0], [1.56, 0, 0], 8]].map(function(h){ return { t: T_S + h[0] * WAVE + SNAP * .72, d: h[1], p: h[2], n: h[3] }; });
  var LAND = T_L + .4; HIT.push({ t: LAND, d: [0, -.05, 0], p: [.3, MY + .02, 0], n: 26, wide: 1 });
  /* покраска: мазок идёт вдоль along от r[0] к r[1], соседние мазки ложатся по band от r[2] к r[3], через один — в обратную сторону */
  var X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  var JOBS = {
    1: { t: 3.8, n: 3, d: .377, c: LIME, al: Z, bd: X, r: [-1.86, 1.86, .06, .78], up: Y, at: function(a, b){ return [b, WT + .03, a]; } },
    2: { t: 5.112, n: 2, d: .459, c: CREAM, al: X, bd: Y, r: [1.62, -1.72, .33, -.3], up: Z, at: function(a, b){ var lo = a < .04 ? mix(-.02, -.27, cl((a + 1.5) / 1.54)) : -.27, hi = a < -.42 ? mix(.16, .24, cl((a + 1.5) / 1.08)) : .24; return [a, Math.max(lo + .06, Math.min(hi - .05, b)), .2 * tap(a)]; } },
    3: { t: 6.178, n: 2, d: .246, c: LIME, al: Z, bd: X, ab: 1, r: [1.62, .1, .06, .7], up: Y, at: function(a, b){ return [b, WB + .03, a]; } },
    4: { t: 6.752, n: 1, d: .328, c: LIME, al: Z, bd: X, ab: 1, r: [.72, -.05, -1.58, -1.08], up: Y, at: function(a, b){ return [b, .12, a]; } },
    5: { t: 6.809, n: 1, d: .328, c: LIME, al: Y, bd: X, r: [.7, .1, -1.62, -.98] }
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
  /* ---- камера: время, поворот, наклон, ширина и высота кадра в единицах сцены, подъём ---- */
  var CAM = [[0, -.1, 1.16, 5.5, 4.1, .4], [.85, -.08, 1.14, 5.45, 4.1, .4], [1.95, -.66, .4, 5.2, 4.7, -.86], [2.95, .02, .35, 5.0, 4.7, -.82], [3.6, .56, .37, 4.05, 2.95, .02], [4.35, .78, .72, 4.0, 2.9, .04], [5.05, .34, .3, 3.85, 2.8, .1], [5.95, .26, .24, 3.75, 2.75, .1], [6.45, .62, .48, 3.9, 2.85, .1], [7.0, .98, .42, 3.95, 2.9, .06], [8.0, .5, .26, 5.0, 4.75, -.86], [T_B, .22, .16, 4.7, 4.2, -.7], [T_B + .75, -.2, .2, 4.5, 4.3, -.05], [T_B + 1.5, -.82, .2, 3.6, 4.25, 0], [T_B + 2.1, -.66, .17, 3.3, 4.15, 0], [T_U, .2, .08, 2.7, 3.86, 0], [T_P, .3, .06, 2.6, 3.8, 0], [T_P + 1.6, -.16, .1, 3.5, 4.15, .02], [T_P + 3.4, .34, .07, 2.6, 3.8, 0], [T_END, .3, .06, 2.6, 3.8, 0]];
  var CAMO = CAM.slice(0, 12).concat([[10.4, .36, .2, 4.5, 4.1, -.68], [16, .3, .18, 4.5, 4.1, -.68]]);
  function cam(t, C){
    t = Math.min(t, C[C.length - 1][0]); var i = 0; while(i < C.length - 2 && t > C[i + 1][0]) i++;
    var a = C[i], b = C[i + 1], p = C[Math.max(0, i - 1)], n = C[Math.min(C.length - 1, i + 2)], k = cl((t - a[0]) / (b[0] - a[0])), o = [];
    for(var j = 1; j < 6; j++){ var d = b[0] - a[0], m0 = (b[j] - p[j]) / Math.max(.01, b[0] - p[0]) * d, m1 = (n[j] - a[j]) / Math.max(.01, n[0] - a[0]) * d, k2 = k * k, k3 = k2 * k; if(i === 0) m0 = 0; if(i === C.length - 2) m1 = 0; o.push((2 * k3 - 3 * k2 + 1) * a[j] + (k3 - 2 * k2 + k) * m0 + (-2 * k3 + 3 * k2) * b[j] + (k3 - k2) * m1); }
    return o;
  }
  /* ---- самолёт целиком: подъём взрыв-схемы, падение на колёса, взлёт, бочка ---- */
  function group(t){
    var y = .92 * io((t - T_R) / .95), d = cl((t - T_L) / .4); y *= 1 - d * d; var x = 0, z = 0, a = t - LAND; if(a > 0) y += .075 * Math.abs(Math.sin(a * 10.5)) * Math.exp(-6.5 * a);
    HIT.forEach(function(h){ var u = t - h.t; if(u > 0 && u < .8 && !h.wide){ var s = Math.exp(-9 * u) * Math.sin(u * 34); x += h.d[0] * s; y += h.d[1] * s; z += h.d[2] * s; } });
    var f = ss(T_D + .05, T_D + .85, t), r = io((t - T_D - .35) / .95); y += f * (1.12 + .05 * Math.sin(t * 2.1)); x += .25 * Math.sin(cl((t - T_D) / 1.5) * Math.PI);
    var q = qm(qa(0, 0, 1, .24 * Math.sin(cl((t - T_D - .05) / 1.1) * Math.PI)), qa(1, 0, 0, -r * TAU + (f - ss(T_D, T_D + .3, t) * 0) * .1 * Math.sin(t * 1.5) * r));
    return { p: [x, y, z], q: q, prop: spin(t - T_D + .4) };
  }
  function spin(u){ u = Math.max(0, u); return u * u * 16 / (1 + u * .55); }
  function kitPose(p){ var k = p.k; return { p: [k[0], MY + p.th / 2 + .002, k[1]], q: qm(qa(0, 1, 0, (k[2] + (p.r - .5) * 3.4) * Math.PI / 180), FLAT) }; }
  PARTS.forEach(function(p){ if(!p.mat){ p.K = kitPose(p); if(p.i < 2 || p.i === 13){ p.K.p[0] += .06; } } });
  /* где деталь внутри самолёта (без общего движения): коврик → взрыв-схема → место */
  function own(p, t){
    var A = p.a, r = io((t - T_R - p.r * .22) / .8), d = left((t - at0(p)) / SNAP), e = add(A[1], [p.e[0] * d, p.e[1] * d, p.e[2] * d]);
    if(r >= 1) return { p: e, q: A[2] };
    var h = Math.sin(r * Math.PI) * .22; return { p: add(mix3(p.K.p, e, r), [0, h, 0]), q: slerp(p.K.q, A[2], r) };
  }
  /* ---- облёт телефона: по кругу, крылом внутрь ---- */
  function lap(t){ return io((t - T_P - .25) / 3.3 * .94 + .03); }
  function mini(t){
    var f = lap(t) * TAU, go = ss(T_P + .1, T_P + .8, t) * (1 - ss(T_P + 2.95, T_P + 3.75, t)), R = 1.34, Z = 1.2, s = spr(t - T_U - .1, 9, .58) * .36;
    var hov = [.04, .37 + .022 * Math.sin(t * 2.1), .74], y = .44 + .62 * Math.sin(f * .5) * Math.sin(f * .5) + .32 * Math.sin(f), p = [R * Math.sin(f), y, Z * Math.cos(f)];
    var a = Math.atan2(Z * Math.sin(f), R * Math.cos(f)); if(a < -.001) a += TAU; if(f > 5.5 && a < 1) a += TAU;
    var bank = go * (.75 * Math.sin(f * .5) + .1), climb = .34 * Math.cos(f) * go, w = Math.sin(t * 1.4) * .05;
    var q = qm(qa(0, 1, 0, a - .34 * (1 - go)), qm(qa(0, 0, 1, climb + .07 * (1 - go)), qa(1, 0, 0, bank + w)));
    return { p: mix3(hov, p, go), q: q, s: Math.max(0, s), prop: spin(t - T_U) * .6 + 9 * Math.max(0, t - T_P), go: go };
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
    var A = p.a[0], B = p.b[0], v = [], t = ears(A), t2 = p.b[2] === 'hill' ? ears(B) : null, ix = [], i, s;
    for(s = 0; s < 2; s++) for(i = 0; i < N; i++) v.push(A[i][0], A[i][1], B[i][0], B[i][1], 0, 0, 0, 0, s ? -1 : 1, 0);
    var no = function(P, i, j){ var x = P[j][0] - P[i][0], y = P[j][1] - P[i][1], l = Math.hypot(x, y) || 1; return [-y / l, x / l]; }, side = [];
    for(i = 0; i < N; i++){ var j = (i + 1) % N, a = no(A, i, j), b = no(B, i, j), o = v.length / 10;
      [[i, 1], [j, 1], [j, -1], [i, -1]].forEach(function(e){ v.push(A[e[0]][0], A[e[0]][1], B[e[0]][0], B[e[0]][1], a[0], a[1], b[0], b[1], e[1], 1); }); side.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    var lay = function(q){ var i; for(i = 0; i < q.length; i++) ix.push(q[i]); for(i = 0; i < q.length; i++) ix.push(q[i] + N); for(i = 0; i < side.length; i++) ix.push(side[i]); };
    lay(t); var n = ix.length; if(t2) lay(t2); /* вогнутому контуру на экране — своя нарезка */
    return { v: new Float32Array(v), i: new Uint16Array(ix), n: n, two: !!t2 };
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
    'void place(vec3 w,vec3 n){vec3 c=rt(C,w);vN=rt(C,n);vS=vec3(dot(c,Lr),dot(c,Lu),dot(c,Ld))/3.5;if(SH>.5){gl_Position=vec4(vS.xy,-vS.z,1.);}else{float d=V.w-c.z,k=d/V.w;gl_Position=vec4(c.x*V.x,c.y*V.y+V.z*k,((d-4.)/5.-1.)*k,k);}}';
  var VS = 'attribute vec4 aU,aN;attribute vec2 aS;uniform vec4 Q,QA;uniform vec3 P,PA,H;uniform vec2 SC;varying vec3 vA,vL,vU;' + VCAM +
    'void main(){vec2 u=mix(aU.xy,aU.zw,H.y);float z=aS.x*H.x*.5;vec3 n=aS.y>.5?vec3(normalize(mix(aN.xy,aN.zw,H.y)+vec2(1e-5)),0.):vec3(0.,0.,aS.x);' +
    'float tp=1.-.62*H.z*(1.-H.y)*(1.-smoothstep(-1.7,.1,aU.x));vec3 l=vec3(u,(z+PA.z*H.z)*tp-PA.z*H.z);' +
    'vA=rt(QA,vec3(aU.xy,z))+PA;vL=vec3(aU.xy,aS.x);vU=vec3(aU.zw,aS.y);place(rt(Q,l*vec3(SC,SC.x))+P,rt(Q,n));}';
  var LIT = 'uniform sampler2D SM;uniform float SZ;varying vec3 vN,vS;float up(vec4 e){return dot(e,vec4(1.,1./255.,1./65025.,1./16581375.));}' +
    'float shade(float nl){vec2 q=vS.xy*.5+.5;float d=vS.z*.5+.5+.0033+.006*(1.-nl),s=0.;for(int x=0;x<3;x++)for(int y=0;y<3;y++){s+=step(up(texture2D(SM,q+(vec2(float(x),float(y))-1.)*SZ*1.25)),d);}return s/9.;}';
  var NOISE = 'float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}';
  var FS = HEAD + 'uniform sampler2D TX,TY;uniform vec3 H,L,PC,UC,AL,AB,K;uniform vec4 R,CE,M;uniform vec2 EX,EO,BP;uniform vec4 WV;uniform float SEED,TALL,LOGO,PX,ON,GS,NP,LV;varying vec3 vA,vL,vU;' + LIT + NOISE +
    'float ln(float x,float p,float w){float d=abs(fract(x/p+.5)-.5)*p;return 1.-smoothstep(w,w+PX*1.6,d);}float sd(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}' +
    'void main(){vec3 n=normalize(vN);float nl=max(dot(n,L),0.),sh=shade(nl);vec3 lime=vec3(.83,1.,.31),ink=vec3(.07,.12,.08),col;float wet=0.,cov=0.;int gr=int(M.x+.5);' +
    'if(gr==10){' +
    /* рабочий коврик: сетка, рамка, подпись в углу */
    'vec2 a=vL.xy;float dd=sd(a,vec2(2.6,2.),.2),in1=1.-smoothstep(-.16-PX,-.16,dd),f=smoothstep(.06,.4,n.z);col=vec3(.050,.128,.086)*(.93+.14*ns(a*46.));' +
    'float g1=max(ln(a.x,.2,.0015),ln(a.y,.2,.0015)),g2=max(ln(a.x,1.,.004),ln(a.y,1.,.004));col+=lime*in1*f*(g1*.075+g2*.17);col+=lime*f*.3*(1.-smoothstep(.004,.004+PX*1.6,abs(dd+.16)));' +
    'float tk=step(abs(dd+.13),.03)*max(ln(a.x,.1,.002)*step(1.84,abs(a.y)),ln(a.y,.1,.002)*step(2.44,abs(a.x)));col+=lime*tk*.2*f;' +
    'vec2 q=(a-vec2(1.62,-1.72))/vec2(.62,.262);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)col+=lime*.42*texture2D(TX,vec2(mix(.60,.99,q.x),mix(.97,.807,q.y))).a;float wr=length(a-WV.xy)-WV.z;col+=lime*f*WV.w*(exp(-wr*wr*260.)*.55+exp(-abs(wr)*5.)*step(wr,0.)*(g1*.5+g2*.4+.06));if(vU.z>.5)col=vec3(.03,.075,.05);' +
    '}else{' +
    /* фанера: волокно вдоль длинной стороны, на торце — слои шпона */
    'vec2 g=TALL>.5?vL.yx:vL.xy;float w1=ns(vec2(g.x*1.3+SEED,g.y*4.)),ring=abs(fract(g.y*9.+w1*1.7+SEED)-.5)*2.,fine=ns(vec2(g.x*5.+SEED*3.,g.y*95.));' +
    'vec3 wood=mix(vec3(.93,.80,.60),vec3(.74,.55,.35),smoothstep(.62,1.,ring)*.55+fine*.24);wood*=.95+.1*ns(g*2.2+SEED);' +
    'float ply=smoothstep(.25,.4,abs(fract(vL.z*.5*2.5+.25)-.5)*2.);if(vU.z>.5)wood=mix(vec3(.60,.42,.26),vec3(.88,.72,.50),ply)*(.9+.2*fine);col=wood;' +
    /* мазки */
    'if(K.x>.5){float a=dot(vA,AL),b=dot(vA,AB);if(K.z>.5)a=abs(a);a=(a-R.x)/(R.y-R.x);b=(b-R.z)/(R.w-R.z)*K.x;' +
    'for(int i=0;i<3;i++){float k=float(i);if(k<K.x){float p=clamp(K.y-k,0.,1.),q=mod(k,2.)>.5?1.-a:a,br=ns(vec2(b*34.,k*7.+q*1.5))*.10+ns(vec2(b*90.,q*4.))*.05,e=p*1.2-br-q;' +
    'float by=ns(vec2(q*9.,k*3.))*.10,inb=smoothstep(k-.20-by,k-.08-by,b)*(1.-smoothstep(k+1.08+by,k+1.2+by,b));if(k<.5)inb=max(inb,step(b,.5));if(k>K.x-1.5)inb=max(inb,step(K.x-.5,b));' +
    'float c=inb*smoothstep(0.,.035,e)*step(.001,p);cov=max(cov,c);wet=max(wet,c*exp(-e*5.)*step(p,.999));}}' +
    'vec3 pc=PC;if(gr==2){float lim=smoothstep(1.04,1.05,vA.x);pc=mix(pc,vec3(.69,.90,.16),lim);pc=mix(pc,ink,smoothstep(.985,.99,vA.x)*(1.-lim));}' +
    'pc*=.955+.07*ns(vec2(b*30.,a*3.))+.02*fine-.05*smoothstep(.7,1.,ring);col=mix(col,pc,cov);}' +
    /* отделка: полосы, номер, подпись, колёса, концы винта */
    'float D=M.y;' +
    'if(gr==1||gr==3){float z=abs(vA.z),e=gr==1?1.34:1.12,s=smoothstep(e-.07,e-.06,z)*(1.-smoothstep(e+.06,e+.07,z));col=mix(col,vec3(.965,.95,.885),s*step(abs(vA.x-.41),D*.5));float s2=smoothstep(e-.13,e-.12,z)*(1.-smoothstep(e-.105,e-.095,z));col=mix(col,ink,s2*step(abs(vA.x-.41),D*.5));}' +
    'if(gr==6){float r=length(vL.xy);col=mix(col,ink*1.35,smoothstep(.150,.156,r)*D);col=mix(col,vec3(.69,.90,.16),(1.-smoothstep(.070,.076,r))*D);}' +
    'if(gr==7)col=mix(col,vec3(.69,.90,.16),smoothstep(.50,.51,abs(vL.y))*D);if(gr==8)col=mix(col,vec3(.69,.90,.16),D);if(gr==9)col=vec3(.55,.72,.70);' +
    '{vec2 q=(vL.xy-vec2(.245,-.238))/vec2(.70,.295);if(LOGO>1.5)q.x=1.-q.x;vec2 c=clamp(q,0.,1.),e=min(q,1.-q);float s=texture2D(TX,vec2(mix(.60,.99,c.x),mix(.97,.807,c.y))).a*smoothstep(0.,.02,min(e.x,e.y))*step(.5,LOGO)*step(vU.z,.5)*step(0.,vL.z*(1.5-LOGO));col=mix(col,ink,s*smoothstep(c.x-.05,c.x+.05,D*1.1));}' +
    '{vec2 q=(vL.xy-vec2(-.235,.10))/vec2(.23,.30),e=min(q,1.-q);if(vL.z<0.)q.x=1.-q.x;q=clamp(q,0.,1.);float s=texture2D(TX,vec2(mix(.80,.90,q.x),mix(.77,.64,q.y))).a*smoothstep(0.,.02,min(e.x,e.y))*step(vU.z,.5);if(gr==5)col=mix(col,ink,s*D);}' +
    /* кабина: вырез в бруске тёмный внутри */
    'if(M.z>.5&&vU.z>.5){float c=smoothstep(-.12,-.08,vA.x)*(1.-smoothstep(.17,.21,vA.x))*(1.-smoothstep(.105,.125,abs(vA.z)))*step(.1,vA.y);col=mix(col,vec3(.05,.06,.045),c);}' +
    '}' +
    /* свет: ключевой с тенью, небо сверху, лаймовый контровой */
    'float amb=.50+.15*n.y,rim=pow(1.-max(n.z,0.),3.);vec3 lit=col*(vec3(.96,1.,.98)*amb+vec3(1.04,1.,.93)*.62*nl*sh)+vec3(.62,.85,.22)*rim*(gr==10?.05:.16)*(1.-M.w);' +
    'if(gr==10)lit=col*(.62+1.05*nl*sh);' +
    'vec3 hv=normalize(L+vec3(0.,0.,1.));float sp=pow(max(dot(n,hv),0.),48.);lit+=vec3(1.)*sp*sh*(cov*.16+wet*.5);lit+=PC*wet*.10;if(gr==9)lit+=vec3(.25)*pow(max(dot(n,hv),0.),12.);' +
    /* экран */
    'vec3 rgb=lit;float al=1.;if(M.w>0.){vec2 ph=vU.xy+BP;float o=smoothstep(0.,.45,ON*2.9-length(ph-vec2(0.,.35))),wv=o*(1.-o)*4.;vec3 ui;' +
    'vec2 q0=(vU.xy-EO)/EX*.5+.5,qc=clamp(q0,.004,.996),uv=CE.xy+vec2(qc.x,1.-qc.y)*CE.zw;vec4 t=LV>.5?texture2D(TY,uv):texture2D(TX,uv);t*=step(vU.z,.5)*(gr==2?1.:step(0.,vL.z))*step(.0001,CE.z)*(gr==10?step(abs(q0.x-.5),.49)*step(abs(q0.y-.5),.49):1.);' +
    'if(gr==10){float d=sd(vU.xy,vec2(.86,1.75),.29);' +
    'vec3 scr=mix(vec3(.022,.034,.027),vec3(.050,.092,.066),smoothstep(-1.6,1.5,vU.y))+lime*.055*exp(-dot(ph-vec2(0.,.5),ph-vec2(0.,.5))*1.2);' +
    'vec3 blu=vec3(.022,.050,.036)+lime*(max(ln(ph.x+.86,.215,.0012),ln(ph.y,.215,.0012))*.10);if(o<1.){vec2 v=vU.xy,w=vec2(abs(v.x)-.37,v.y+.62);float s=min(min(min(sd(v-vec2(0.,.355),vec2(.71,.68),.13),sd(w,vec2(.34,.22),.11)),min(sd(v+vec2(0.,1.075),vec2(.71,.17),.1),sd(v+vec2(0.,1.455),vec2(.71,.155),.155))),min(length(v-vec2(-.575,1.23))-.135,sd(v-vec2(.575,1.23),vec2(.135),.09)));blu+=lime*((1.-smoothstep(.0035,.0035+PX*1.6,abs(s)))*.62+exp(-abs(s)*26.)*.10);}ui=mix(blu,scr,o)*(1.-t.a*o)+t.rgb*o+lime*wv*.34;' +
    'float mt=.42+.36*sin(vU.x*2.3+vU.y*1.1+1.2)*.5+.3*smoothstep(-1.,1.6,vU.y);ui=mix(ui,vec3(.010),smoothstep(-.064-PX,-.064,d));ui=mix(ui,vec3(.80,.90,.80)*mt,smoothstep(-.019-PX,-.019,d));' +
    'if(vU.z>.5)ui=vec3(.74,.84,.74)*(.20+.62*nl+.35*rim);if(vL.z<0.)ui=vec3(.08,.10,.085);ui*=vU.z>.5?1.:mix(.5,1.,sh);' +
    '}else{ui=vU.z>.5?UC*(1.1+.7*max(n.y,0.))+.045:UC;ui=ui*(1.-t.a)+t.rgb;ui*=mix(1.,mix(.58,1.,sh),smoothstep(.15,.5,nl))*mix(.86,1.,o);ui+=lime*wv*.16;}' +
    'float gl=exp(-pow((ph.x*.8+ph.y*.42-GS)*3.4,2.));if(vU.z<.5&&vL.z>0.)ui+=vec3(.92,1.,.90)*gl*.20;' +
    'if(NP>.5){ui=t.rgb*mix(.8,1.,o);al=mix(1.,t.a,M.w);}rgb=mix(lit,ui,M.w)+lime*M.w*(1.-M.w)*(NP>.5?.2:gr==10?.28:1.1);}' +
    'gl_FragColor=vec4(rgb,al);}';
  var VB = 'attribute vec3 aP,aN;attribute float aK;uniform vec4 Q;uniform vec3 P;uniform float S;varying float vK;varying vec3 vO;' + VCAM + 'void main(){vK=aK;vO=aP;place(rt(Q,aP*S)+P,rt(Q,aN));}';
  var FB = HEAD + 'uniform vec3 L,PC;varying float vK;varying vec3 vO;' + LIT + NOISE + 'void main(){vec3 n=normalize(vN);float nl=max(dot(n,L),0.),sh=shade(nl);vec3 c;float g=20.;' +
    'if(vK<.5){float hair=ns(vec2(atan(vO.z,vO.x)*9.,vO.y*3.));c=mix(vec3(.80,.68,.48),vec3(.55,.42,.27),hair);c=mix(PC*(.9+.14*hair),c,smoothstep(.13,.24,vO.y+hair*.06));}else if(vK<1.5){c=mix(vec3(.62,.64,.62),vec3(.92),.5+.5*sin(vO.y*90.)*.3);g=60.;}else{c=vec3(.90,.87,.76);g=70.;if(vO.y>1.2)c=vec3(.69,.90,.16);}' +
    'vec3 h=normalize(L+vec3(0.,0.,1.));float rim=pow(1.-max(n.z,0.),3.);gl_FragColor=vec4(c*(.44+.14*n.y+.7*nl*sh)+vec3(pow(max(dot(n,h),0.),g)*(vK<.5?.08:.55)*sh)+vec3(.62,.85,.22)*rim*.2,1.);}';
  var FD = HEAD + 'varying vec3 vN,vS;void main(){vec4 e=fract((vS.z*.5+.5)*vec4(1.,255.,65025.,16581375.));e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=e;}';
  /* ---- мир за стеклом. Карточка неба — окно: у каждой точки свой луч, дальнее едет за взглядом, ближнее стоит у рамки (E — глаз зрителя).
     Закат, луна-шар, звёзды, облака с подсветкой снизу, два хребта, лес, туман, полоса с бегущими огнями, сарай. A — высота полёта, T — время ---- */
  var VK = 'attribute vec2 a;varying vec2 v;uniform vec4 C,V;uniform float ZW;vec3 rt(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}void main(){v=a*vec2(.71,.68);vec3 c=rt(C,vec3(v.x,v.y+.355,ZW));float d=V.w-c.z,k=d/V.w;gl_Position=vec4(c.x*V.x,c.y*V.y+V.z*k,((d-4.)/5.-1.)*k,k);}';
  var FK = HEAD + 'varying vec2 v;uniform vec2 E;uniform float T,A,ON,PX,GO;const float F=1.1;' + NOISE +
    'float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*ns(p);p=vec2(1.6*p.x+1.2*p.y,1.6*p.y-1.2*p.x)+3.1;a*=.5;}return s;}' +
    'float rg(float x,float s){float h=0.,a=.5;for(int i=0;i<4;i++){float n=1.-abs(2.*ns(vec2(x,s))-1.);h+=a*n*n;x=x*2.07+1.7;s+=3.1;a*=.48;}return h;}' +
    'float st(float a,float b,float x){return smoothstep(a,b,x);}' +
    'vec2 pr(vec2 w,float z){return E+(w-E)*F/(F+z);}' +
    /* хребет: склоны к закату тёплые, от него — холодные; отроги сбегают от гребня */
    'vec3 ridge(vec3 c,float x,float b,float h,float s,float g,vec3 lo,vec3 hi,vec3 hz,float foot){float t=h-b,q=x+t*g*.35;float l=st(-.10,.12,rg(q-.03,s)-rg(q+.03,s))*.75+.25*ns(vec2(x*19.,b*60.));vec3 m=mix(lo,hi,l*exp(-t*7.));m=mix(m,hz,st(h,foot,b)*.72);return mix(c,m,st(-PX,PX,t));}' +
    'void main(){float d;{vec2 q=abs(v)-vec2(.71,.68)+.13;d=length(max(q,0.))+min(max(q.x,q.y),0.)-.13;}float al=(1.-st(-PX*1.5,0.,d))*st(0.,.45,ON*2.9-length(v));if(al<.004)discard;' +
    'vec2 r=(v-E)/F;float a=r.x,b=r.y,y=max(b,0.),sun=exp(-(a-.42)*(a-.42)*2.4);' +
    'vec3 hz=mix(vec3(.40,.33,.52),vec3(.98,.60,.44),sun),c;' +
    /* небо */
    'c=mix(mix(vec3(.72,.46,.52),vec3(1.,.80,.50),sun),mix(vec3(.50,.35,.54),vec3(1.,.52,.35),sun),st(.01,.13,y));c=mix(c,mix(vec3(.33,.28,.53),vec3(.60,.36,.52),sun),st(.09,.25,y));c=mix(c,vec3(.120,.195,.45),st(.17,.40,y));c=mix(c,vec3(.022,.042,.145),st(.30,.76,y));' +
    /* звёзды и луна */
    'if(b>.16){vec2 g=vec2(a,b)*24.,i=floor(g),f=fract(g)-.5;float h=h1(i+7.);if(h>.80){vec2 o=(vec2(h1(i+1.3),h1(i+4.7))-.5)*.7;float k=length(f-o);c+=vec3(.86,.92,1.)*(1.-st(.02,.09,k))*(h-.78)*4.2*(.55+.45*sin(T*(1.+h*3.)+h*90.))*st(.16,.42,b);}}' +
    'vec2 m=(vec2(a,b)-vec2(.352-E.x/F*.6,.585))/.088;float ml=length(m);c+=vec3(.95,.88,.80)*(exp(-ml*1.05)*.42+exp(-ml*.36)*.10);' +
    'if(ml<1.03){vec3 n=vec3(m,sqrt(max(0.,1.-ml*ml)));float mr=ns(n.xy*2.3+4.)*.6+fb(n.xy*4.6+1.)*.55,li=st(-.25,.75,dot(n,normalize(vec3(.62,-.28,.62))));vec3 mc=mix(vec3(.98,.93,.84),vec3(.68,.64,.66),st(.50,.80,mr))*(.30+.78*li);c=mix(c,mc,1.-st(.96,1.02,ml));}' +
    /* облака: высокая пелена уходит к горизонту по перспективе, у горизонта — кучевые */
    'if(b>.03){vec2 p=vec2(a*1.15+.1,.9)/(b+.16)*.95+vec2(T*.035+A*.5,A*.9);float n0=fb(p),n1=fb(p+vec2(.16,-.20)),k=st(.44,.74,n0)*st(.05,.20,b)*(1.-st(.50,.80,b)*.75),l=clamp((n0-n1)*3.2+.42,0.,1.);c=mix(c,mix(vec3(.11,.13,.31),mix(vec3(.66,.44,.60),vec3(1.,.62,.48),sun),l*(1.-st(.12,.55,b)*.72)),k*.78);' +
    'vec2 q=vec2(a*3.1+T*.014+E.x*.4,b*6.6);float c0=fb(q+9.),c1=fb(q+vec2(.26,.30)+9.),kk=st(.36,.50,c0+.24-b*2.1)*st(.02,.07,b),ll=clamp((c0-c1)*2.8+.45,0.,1.);c=mix(c,mix(vec3(.30,.25,.45),mix(vec3(.80,.56,.62),vec3(1.,.78,.58),sun),ll),kk*.86);}' +
    /* хребты и лес */
    'float x1=a*1.9+3.2,h1a=.030+.135*rg(x1,2.)*(1.-.52*sun)-A*.012;c=ridge(c,x1,b,h1a,2.,1.,vec3(.23,.23,.45),mix(vec3(.55,.42,.58),vec3(1.,.66,.52),sun),hz,-.01);' +
    'float x2=a*2.5+v.x*.35+8.4,h2=-.004+.100*rg(x2,5.)*(1.-.30*sun)-A*.03;c=ridge(c,x2,b,h2,5.,1.3,vec3(.105,.135,.30),mix(vec3(.26,.27,.46),vec3(.62,.40,.42),sun),mix(hz,vec3(.24,.24,.42),.55),-.05);' +
    'float x3=a*2.2+v.x*1.1+2.,q1=x3*27.+ns(vec2(x3*9.,1.))*1.6,q2=x3*43.+5.+ns(vec2(x3*13.,6.))*1.8,e1=(1.-abs(fract(q1)-.5)*2.)*(.004+.026*h1(vec2(floor(q1),2.))),e2=(1.-abs(fract(q2)-.5)*2.)*(.004+.016*h1(vec2(floor(q2),8.))),h3=-.050+.050*ns(vec2(x3*1.6,3.))+max(e1,e2)*(1.-A*.35)-A*.075;' +
    'if(b<h3){vec3 f=mix(vec3(.040,.062,.118),vec3(.12,.13,.22),st(h3-.09,h3,b)*.35*(.6+.8*sun));c=mix(c,f,st(0.,PX*1.5,h3-b));}' +
    /* земля */
    'float hc=.76+A*1.35,gr=0.;if(b<h3-.012){float z=(-hc-v.y)/min(b,-.0005),far=1.-exp(-z*mix(.15,.085,A));float X=v.x+a*z,Z=z+GO;' +
    'float n=fb(vec2(X*1.1,Z*1.3)),n2=ns(vec2(X*16.,Z*22.));vec3 g=mix(vec3(.030,.058,.078),vec3(.085,.135,.120),st(.28,.72,n));g*=.86+.28*n2*exp(-z*.5);g+=hz*.10*st(.5,.8,n)*sun;' +
    'vec2 dr=vec2(X+.50,Z-.72);g+=vec3(1.,.66,.28)*.60*exp(-dot(dr*vec2(3.4,4.6),dr*vec2(3.4,4.6)));' +
    'float rx=X-.34-Z*.035,e=abs(rx),w=.205,aa=PX*(1.+z)*1.6,on=(1.-st(w-aa,w+aa,e))*(1.-st(6.6,6.8,Z));vec3 as=mix(vec3(.135,.150,.205),vec3(.205,.215,.285),ns(vec2(X*9.,Z*2.2)))+hz*.10*far;' +
    'as+=vec3(.62,.66,.74)*((1.-st(.007,.007+aa,abs(e-w+.028)))+(1.-st(.008,.008+aa,e))*step(.45,fract(Z*1.55)))*.72;g=mix(g,as,on);' +
    /* река отражает закат, вдоль неё огни домов */
    'float wd=st(7.2,8.4,Z),rc=.25+1.05*sin(Z*.46)+.42*sin(Z*1.07+1.),rd=abs(X-rc),rw=.20+.09*sin(Z*.7);if(wd>0.){float wv=ns(vec2(X*7.,Z*20.-T*1.6)),k=(1.-st(rw-aa,rw+aa*2.,rd))*wd;vec3 wt=mix(mix(vec3(.62,.46,.62),vec3(1.,.70,.50),sun),vec3(.13,.24,.52),min(1.,exp(-z*.11)*1.35));wt=wt*(.80+.34*wv)+vec3(1.,.86,.72)*st(.80,.94,ns(vec2(X*13.,Z*34.-T*2.2)))*.38;g=mix(g*(1.-.45*exp(-abs(rd-rw)*8.)*wd),wt,k);' +
    'vec2 vg=vec2(X*2.6,Z*1.7),vi=floor(vg);float vh=h1(vi+3.);if(vh>.70&&k<.01){vec2 vo=(vec2(h1(vi+8.),h1(vi+5.))-.5)*.5,vc=(vi+.5+vo)/vec2(2.6,1.7);float vz=vc.y-GO,vk=length(v-pr(vec2(vc.x,-hc+.012),vz))*(F+vz)/F;g+=vec3(1.,.72,.36)*((1.-st(.012,.020+PX*vz,vk))*.95+exp(-vk*vk*520.)*.26)*wd*step(abs(vc.x-rc),1.5)*(.8+.2*sin(T*2.+vh*60.));}}' +
    'g=mix(g,mix(hz,vec3(.22,.22,.38),.62),far*.80);gr=st(h3-.012,h3-.05,b);c=mix(c,g,gr);}' +
    /* туман в долине */
    'float fg=exp(-pow((b+.052+A*.05)/.040,2.))*(.22+.85*fb(vec2(a*2.2+T*.03,b*8.+T*.01)));c=mix(c,mix(vec3(.42,.38,.56),vec3(.96,.68,.58),sun),clamp(fg*.62,0.,.62));' +
    /* ёлки у сарая и сарай: стоят на земле, поэтому сдвигаются вместе с ней */
    'for(int i=0;i<7;i++){float k=float(i),q=h1(vec2(k,3.)),zz=.62+k*.30+q*.2-GO;if(zz<-.5)continue;vec2 o=pr(vec2(-.80-.20*k+q*.24+(k>3.?1.42+k*.34:0.),-hc),zz);float s=F/(F+zz);vec2 u=(v-o)/s;float H=.24+.12*q,j=u.y/H;if(j>0.&&j<1.){float hw=.062*(1.-j)*(.62+.62*(1.-fract(j*4.6)))+.004,k2=1.-st(hw-PX*2.,hw+PX*2.,abs(u.x+.004*sin(T*1.3+k*2.)*j));vec3 tc=mix(vec3(.020,.040,.060),vec3(.105,.120,.150),st(-.2,1.,u.x/hw)*.55+j*.12);c=mix(c,mix(tc,hz*.45,clamp(zz*.10,0.,.5)),k2);}}' +
    '{float zz=.78-GO;if(zz>-.55){float s=F/(F+zz);vec2 u=(v-pr(vec2(-.50,-hc),zz))/s;float sk=.10-E.x*.12,fr=step(abs(u.x),.13)*step(0.,u.y)*step(u.y,.15),sd=step(.13,u.x)*step(u.x,.13+sk)*step((u.x-.13)*.28,u.y)*step(u.y,.15+(u.x-.13)*.20);' +
    'float pl=.80+.20*step(.12,fract(u.x*26.))+.10*ns(u*vec2(30.,160.));vec3 wf=vec3(.36,.235,.155)*pl,ws=vec3(.50,.315,.22)*(.72+.28*step(.14,fract(u.x*34.)))*(.7+.5*sun);if(fr>.5)c=wf;if(sd>.5)c=ws;' +
    'float gy=.245-abs(u.x)*.72;if(u.y>.148&&u.y<gy)c=wf*.92;float rf=abs(u.y-gy-.008);if(abs(u.x)<.158&&rf<.011&&u.y>.12)c=vec3(.15,.11,.12);' +
    'float rx=u.x-(u.y-.139)*-.0;vec2 a0=vec2(0.,.253),b0=vec2(.158,.139);float tt=(u.y-b0.y)/(a0.y-b0.y),lx=mix(b0.x,a0.x,tt);if(tt>.0&&tt<1.16&&u.x>lx&&u.x<lx+sk+.03&&u.y<.253+(u.x-lx)*.20&&u.y>.139+(u.x-lx)*.10)c=mix(vec3(.20,.155,.19),vec3(.52,.34,.32),sun*.7)*(.86+.14*step(.2,fract((u.y+u.x*.1)*46.)));' +
    'vec2 dq=abs(u-vec2(0.,.052))-vec2(.036,.052);if(max(dq.x,dq.y)<0.)c=mix(vec3(1.,.70,.30),vec3(1.,.90,.62),st(.10,.0,u.y))*(.94+.06*sin(T*7.)*sin(T*3.1));c+=vec3(1.,.60,.24)*.34*exp(-dot((u-vec2(0.,.05))*vec2(7.,6.5),(u-vec2(0.,.05))*vec2(7.,6.5)));}}' +
    /* огни полосы бегут к горизонту */
    'for(int i=0;i<9;i++){float zl=.12+float(i)*.62-mod(GO,.62);float Z=zl+GO;if(Z>6.7)continue;for(int j=0;j<2;j++){vec2 o=pr(vec2(.34+Z*.035+(j==0?-.232:.232),-hc+.008),zl);float s=F/(F+zl),k=length(v-o)/s,pu=.45+.55*pow(.5+.5*sin(T*3.4-Z*1.5),4.);c+=vec3(.83,1.,.31)*((1.-st(.008,.017,k))*(.55+.6*pu)+exp(-k*k*900.)*.42*pu);}}' +
    /* рамка окна: тень от кромки и тонкий блик */
    'c*=1.-.42*exp(d*24.)*(.55+.45*st(-.5,.68,v.y));c+=vec3(.80,.88,1.)*.15*(1.-st(.004,.004+PX*1.5,abs(d+.006)));c+=(h1(gl_FragCoord.xy*.37+fract(T))-.5)*.012;' +
    'gl_FragColor=vec4(c*al,al);}';
  /* свечение за телефоном и частицы: опилки, пунктир к местам, вихрь, кольца, след самолёта */
  var VF = 'attribute vec2 a;varying vec2 v;uniform vec4 B;void main(){v=a;gl_Position=vec4(B.xy+a*B.zw,0.,1.);}', FF = HEAD + 'varying vec2 v;uniform vec4 O;void main(){float d=max(0.,1.-length(v));d=d*d*(3.-2.*d);gl_FragColor=vec4(O.rgb*d*O.a,0.);}';
  var VP = 'attribute vec4 aP,aC;attribute float aT;uniform vec4 C,V;uniform float PX;varying vec4 vC;varying float vT;vec3 rt(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}' +
    'void main(){vec3 c=rt(C,aP.xyz);float d=V.w-c.z,k=d/V.w;gl_Position=vec4(c.x*V.x,c.y*V.y+V.z*k,((d-4.)/5.-1.)*k,k);gl_PointSize=min(500.,max(1.5,aP.w/PX/k));vC=aC;vT=aT;}';
  var FP = HEAD + 'varying vec4 vC;varying float vT;void main(){float r=length(gl_PointCoord-.5)*2.,a;if(vT<.5)a=1.-smoothstep(.62,1.,r);else if(vT<1.5)a=smoothstep(.88,.955,r)*(1.-smoothstep(.97,1.,r));else{a=max(0.,1.-r);a*=a;}a*=vC.a;gl_FragColor=vec4(vC.rgb*a,vT>1.5?0.:a);}';

  function mount(box, o){
    var cv = box.querySelector('canvas'), only = o.only === 'plane', L10 = TXT[o.lang === 'en' ? 'en' : 'ru'], gl = null, tb = only ? 1e9 : 0, TOP = only ? 16 : T_END + 18, CM = only ? CAMO : CAM;
    var phase = -1; function setPhase(n){ if(n !== phase){ phase = n; if(o.onPhase) o.onPhase(n); } }
    function still(){ var bg = getComputedStyle(box).backgroundImage; box.style.backgroundImage = 'url(/assets/journal/plane-still.webp)' + (bg && bg !== 'none' ? ',' + bg : ''); box.style.backgroundSize = 'contain,auto'; box.style.backgroundPosition = '50% 50%'; box.style.backgroundRepeat = 'no-repeat'; cv.style.display = 'none'; setPhase(3); return { seek: function(){}, replay: function(){}, lang: function(){} }; }
    try{ gl = cv.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' }); }catch(e){}
    if(!gl) return still();
    function prog(v, f){
      var p = gl.createProgram(), ok = true; [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function(s){ var h = gl.createShader(s[0]); gl.shaderSource(h, s[1]); gl.compileShader(h); if(!gl.getShaderParameter(h, gl.COMPILE_STATUS)){ ok = false; if(window.console) console.warn('plane', gl.getShaderInfoLog(h)); } gl.attachShader(p, h); });
      gl.linkProgram(p); if(!ok || !gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
      var u = {}, a = {}, i, n; for(i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++){ n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } for(i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++){ n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n); }
      return { p: p, u: u, a: a };
    }
    var PL = prog(VS, FS), PD = prog(VS, FD), BR = prog(VB, FB), BD = prog(VB, FD), FL = prog(VF, FF), PT = prog(VP, FP), WN = only ? null : prog(VK, FK); if(!PL || !PD || !BR || !BD || !FL || !PT) return still();
    function buf(m){ var v = gl.createBuffer(), i = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, v); gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, gl.STATIC_DRAW); return { v: v, i: i, n: m.n || m.i.length, two: m.two }; }
    var MS = PARTS.map(function(p){ return buf(mesh(p)); }), MB = buf(brushMesh()), QF = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, QF); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var MAXP = 640, PA = new Float32Array(MAXP * 9), pn = 0, PB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, PB); gl.bufferData(gl.ARRAY_BUFFER, PA.byteLength, gl.DYNAMIC_DRAW);
    /* карта тени */
    var SS = o.touch ? 896 : 1280, st = gl.createTexture(), fb = gl.createFramebuffer(), rb = gl.createRenderbuffer();
    function clamp(){ gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
    gl.bindTexture(gl.TEXTURE_2D, st); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, SS, SS, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); clamp();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, st, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, SS, SS); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    /* ---- два холста: неподвижный (подпись, номер, картинка неба, заголовок) и живой (цифры и подписи, которые меняются после нажатия) ---- */
    var AT = document.createElement('canvas'), g = AT.getContext('2d'), at = gl.createTexture(), LT = document.createElement('canvas'), lg = LT.getContext('2d'), lt = gl.createTexture(), CELL = {}, logo = new Image(), pilot = new Image(), FONT = getComputedStyle(box).fontFamily || '-apple-system,Inter,sans-serif'; AT.width = AT.height = 1024; LT.width = LT.height = 512;
    function cell(k, x, y, w, h, u, live){ var S = live ? 512 : 1024; CELL[k] = { r: [x / S, y / S, w * u / S, h * u / S], w: w, h: h, x: x, y: y, u: u, live: live, oy: 0 }; }
    cell('hero', 4, 4, 1.42, 1.36, 420); cell('hill', 4, 584, 1.42, .56, 420); cell('row', 4, 828, 1.42, .34, 420); cell('title', 608, 4, .95, .2, 420); cell('body', 608, 96, 1.5, .16, 270); cell('icon', 608, 148, .27, .27, 420); cell('ava', 728, 148, .27, .27, 420); cell('arr', 850, 148, .21, .21, 420); CELL.body.oy = 1.565;
    cell('alt', 2, 2, .68, .44, 340, 1); cell('spd', 240, 2, .68, .44, 340, 1); cell('cta', 2, 160, 1.42, .31, 340, 1); cell('pill', 2, 274, .9, .19, 340, 1);
    function into(c, k, f){ var e = CELL[k]; c.save(); c.beginPath(); c.rect(e.x, e.y, e.w * e.u, e.h * e.u); c.clip(); c.translate(e.x + e.w * e.u / 2, e.y + e.h * e.u / 2); c.scale(e.u, e.u); f(e.w / 2, e.h / 2); c.restore(); }
    function txt(c, s, x, y, z, w, col, al, sp, max){ c.save(); c.scale(.01, .01); c.font = w + ' ' + z * 100 + 'px ' + FONT; if(max){ var mw = c.measureText(s).width / 100; if(mw > max){ z *= max / mw; c.font = w + ' ' + z * 100 + 'px ' + FONT; } } if('letterSpacing' in c) c.letterSpacing = (sp || -.02) * z * 100 + 'px'; c.fillStyle = col; c.textAlign = al || 'left'; c.textBaseline = 'alphabetic'; c.fillText(s, x * 100, y * 100); var m = c.measureText(s).width / 100; c.restore(); return m; }
    function lineTo(c, p, w, col){ c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); p.forEach(function(q, i){ i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); c.stroke(); }
    function rbox(c, x, y, w, h, r){ c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
    function edge(c, a, b, r, k){ var q = c.createLinearGradient(0, -b, 0, b); q.addColorStop(0, 'rgba(255,255,255,' + k + ')'); q.addColorStop(1, 'rgba(255,255,255,' + k * .25 + ')'); c.strokeStyle = q; c.lineWidth = .009; rbox(c, -a + .005, -b + .005, 2 * a - .01, 2 * b - .01, r); c.stroke(); }
    function atlas(){
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1024, 1024);
      into(g, 'hero', function(a, b){
        var q = g.createLinearGradient(0, -b, 0, b); q.addColorStop(0, '#0A1130'); q.addColorStop(.3, '#17285E'); q.addColorStop(.5, '#2F4A8E'); q.addColorStop(.62, '#7A6AA0'); q.addColorStop(.72, '#F09A6C'); q.addColorStop(.82, '#FFD9A0'); g.fillStyle = q; g.fillRect(-a, -b, 2 * a, 2 * b);
        q = g.createRadialGradient(.52, -.5, 0, .52, -.5, .5); q.addColorStop(0, 'rgba(255,240,214,.5)'); q.addColorStop(.36, 'rgba(190,200,255,.16)'); q.addColorStop(1, 'rgba(190,200,255,0)'); g.fillStyle = q; g.fillRect(-a, -b, 2 * a, 2 * b);
        [[-.6, -.52], [-.34, -.6], [-.08, -.5], [.16, -.6], [.3, -.42], [-.5, -.3], [.62, -.22], [-.2, -.34]].forEach(function(s, i){ g.fillStyle = 'rgba(255,255,255,' + (.75 - i * .06) + ')'; g.beginPath(); g.arc(s[0], s[1], .0075 - i % 3 * .0018, 0, TAU); g.fill(); });
        [[-.46, .13, .3, .16], [-.24, .17, .24, .14], [.5, .12, .28, .15], [.3, .18, .22, .12]].forEach(function(c){ g.save(); g.translate(c[0], c[1]); g.scale(1, .3); var w = g.createRadialGradient(0, 0, 0, 0, 0, c[2]); w.addColorStop(0, 'rgba(255,214,190,' + c[3] * 1.9 + ')'); w.addColorStop(.5, 'rgba(255,206,190,' + c[3] + ')'); w.addColorStop(1, 'rgba(255,206,190,0)'); g.fillStyle = w; g.fillRect(-c[2], -c[2], 2 * c[2], 2 * c[2]); g.restore(); });
        g.setLineDash([.022, .03]); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = .009; g.lineCap = 'round'; g.beginPath(); g.moveTo(-.62, .42); g.bezierCurveTo(-.2, .4, .1, .12, .62, -.42); g.stroke(); g.setLineDash([]); edge(g, a, b, .13, .34);
      });
      into(g, 'hill', function(a, b){
        var q = g.createLinearGradient(0, -b, 0, b); q.addColorStop(0, '#2A3A5E'); q.addColorStop(.3, '#182542'); q.addColorStop(1, '#0A1122'); g.fillStyle = q; g.fillRect(-a, -b, 2 * a, 2 * b);
        g.fillStyle = 'rgba(6,10,24,.55)'; g.beginPath(); g.moveTo(-a, .1); g.bezierCurveTo(-.3, -.05, .1, .16, a, .02); g.lineTo(a, b); g.lineTo(-a, b); g.fill();
        g.fillStyle = 'rgba(176,188,214,.9)'; g.beginPath(); g.moveTo(.02, b); g.lineTo(.26, .055); g.lineTo(.31, .055); g.lineTo(.42, b); g.fill(); lineTo(g, [[.215, b], [.283, .07]], .012, 'rgba(20,30,58,.75)');
        for(var i = 0; i < 5; i++){ var k = i / 4, y = b - .03 - k * .18, s = .011 - k * .005; g.fillStyle = '#D4FF4F'; [mix(.0, .235, (b - y) / (b - .055)), mix(.45, .335, (b - y) / (b - .055))].forEach(function(x){ g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); }); }
        /* сарай, из которого всё началось: светится дверь */
        g.save(); g.translate(-.4, .115); g.fillStyle = '#8a5f38'; g.fillRect(-.115, -.07, .23, .13); g.fillStyle = '#5e3d22'; g.beginPath(); g.moveTo(-.145, -.065); g.lineTo(0, -.155); g.lineTo(.145, -.065); g.fill(); g.fillStyle = '#FFE9A3'; g.fillRect(-.035, -.025, .07, .085); g.restore();
      });
      into(g, 'row', function(a, b){ txt(g, L10.way, -a + .085, .033, .098, 700, '#EAF4EE', 'left', -.02, .66); edge(g, a, b, .1, .16); });
      into(g, 'title', function(a){ txt(g, L10.name, -a + .02, .047, .142, 800, '#F4FAF6', 'left', -.03, .76); });
      into(g, 'body', function(a){ txt(g, '9:41', -a + .13, .03, .082, 700, '#F4FAF6'); g.strokeStyle = 'rgba(244,250,246,.5)'; g.lineWidth = .01; rbox(g, a - .3, -.034, .15, .07, .022); g.stroke(); g.fillStyle = '#F4FAF6'; rbox(g, a - .285, -.02, .105, .042, .01); g.fill(); rbox(g, a - .138, -.012, .012, .026, .005); g.fill(); [.022, .034, .046, .058].forEach(function(h, i){ g.fillRect(a - .44 + i * .025, .034 - h, .016, h); }); });
      into(g, 'icon', function(a, b){ [[-.035, .02], [.035, -.025]].forEach(function(e){ lineTo(g, [[-.065, e[0]], [.065, e[0]]], .015, '#EAF4EE'); g.fillStyle = '#EAF4EE'; g.beginPath(); g.arc(e[1], e[0], .022, 0, TAU); g.fill(); }); edge(g, a, b, .09, .2); });
      into(g, 'ava', function(){ if(!pilot.naturalWidth) return; g.save(); g.beginPath(); g.arc(0, 0, .122, 0, TAU); g.clip(); g.drawImage(pilot, -.122, -.122, .244, .244); g.restore(); });
      into(g, 'arr', function(){ lineTo(g, [[-.036, .036], [.034, -.034]], .02, '#D4FF4F'); lineTo(g, [[-.018, -.036], [.036, -.036], [.036, .018]], .02, '#D4FF4F'); });
      if(logo.naturalWidth) g.drawImage(logo, 1024 * .6, 1024 * .807, 1024 * .39, 1024 * .163);
      g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 150px ' + FONT; g.fillText('5', 1024 * .85, 1024 * .71);
      send(at, AT); key = ''; live();
    }
    function send(tex, c){ gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); clamp(); }
    /* живой холст перерисовывается, только когда на нём меняется цифра или слово */
    var key = '';
    function live(){
      var u = t - T_P, on = !only && u > .12, k = on ? out((u - .3) / 2.9) : 0, h = Math.round(120 * k), v = Math.round(48 * Math.min(1, k * 1.25)), nk = h + '|' + v + '|' + on; if(nk === key) return; key = nk;
      lg.setTransform(1, 0, 0, 1, 0, 0); lg.clearRect(0, 0, 512, 512);
      [['alt', L10.alt, h, L10.m], ['spd', L10.spd, v, L10.k]].forEach(function(e){ into(lg, e[0], function(a, b){ txt(lg, e[1], -a + .075, -.06, .088, 600, 'rgba(234,244,238,.72)'); var w = txt(lg, String(e[2]), -a + .07, .135, .19, 800, '#FFFFFF', 'left', -.04); txt(lg, e[3], -a + .1 + w, .135, .092, 700, '#D4FF4F'); edge(lg, a, b, .11, .16); }); });
      into(lg, 'cta', function(a, b){ txt(lg, on ? L10.on : L10.go, -.05, .05, .142, 800, '#0B1409', 'center', -.025, .9); });
      into(lg, 'pill', function(a, b){ txt(lg, on ? L10.air : L10.ready, -a + .165, .031, .092, 700, '#EAF4EE', 'left', -.02, .68); edge(lg, a, b, .094, .2); });
      send(lt, LT);
    }

    var W = 0, H = 0, dpr = 1, t = 0, last = 0, raf = 0, vis = false, mx = 0, my = 0, tx = 0, ty = 0, began = false, want = 0, dead = false, VW = null;
    var LD, LR, LU; function sun(k){ LD = nrm([mix(.40, .20, k), mix(.70, .30, k), mix(.66, .92, k)]); LR = nrm([LD[2], 0, -LD[0]]); LU = [LD[1] * LR[2] - LD[2] * LR[1], LD[2] * LR[0] - LD[0] * LR[2], LD[0] * LR[1] - LD[1] * LR[0]]; }
    function size(){
      var r = box.getBoundingClientRect(); if(!r.width || dead) return; var d = Math.min(2, window.devicePixelRatio || 1); if(r.width === W && r.height === H && d === dpr) return;
      dpr = d; W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); draw();
    }
    function bindPart(P, m){ gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i); [['aU', 4, 0], ['aN', 4, 16], ['aS', 2, 32]].forEach(function(x){ if(P.a[x[0]] >= 0){ gl.enableVertexAttribArray(P.a[x[0]]); gl.vertexAttribPointer(P.a[x[0]], x[1], gl.FLOAT, false, 40, x[2]); } }); }
    function bindBrush(P){ gl.bindBuffer(gl.ARRAY_BUFFER, MB.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, MB.i); [['aP', 3, 0], ['aN', 3, 12], ['aK', 1, 24]].forEach(function(x){ if(P.a[x[0]] >= 0){ gl.enableVertexAttribArray(P.a[x[0]]); gl.vertexAttribPointer(P.a[x[0]], x[1], gl.FLOAT, false, 28, x[2]); } }); }
    function off(P){ for(var k in P.a) if(P.a[k] >= 0) gl.disableVertexAttribArray(P.a[k]); }
    var u3 = function(P, n, v){ if(P.u[n]) gl.uniform3f(P.u[n], v[0], v[1], v[2]); }, u4 = function(P, n, v){ if(P.u[n]) gl.uniform4f(P.u[n], v[0], v[1], v[2], v[3]); }, u2 = function(P, n, a, b){ if(P.u[n]) gl.uniform2f(P.u[n], a, b); }, u1 = function(P, n, v){ if(P.u[n]) gl.uniform1f(P.u[n], v); };
    /* частица: место, размер в единицах сцены, цвет, непрозрачность, вид (0 точка, 1 кольцо, 2 свечение) */
    function dot(p, s, c, a, k){ if(pn >= MAXP || a <= .004) return; var i = pn++ * 9; PA[i] = p[0]; PA[i + 1] = p[1]; PA[i + 2] = p[2]; PA[i + 3] = s; PA[i + 4] = c[0]; PA[i + 5] = c[1]; PA[i + 6] = c[2]; PA[i + 7] = a; PA[i + 8] = k || 0; }
    function rnd(n){ var s = Math.sin(n * 78.233 + 1.7) * 43758.5453; return s - Math.floor(s); }
    var DUST = [.93, .78, .55], WHITE = [1, 1, .94];

    /* где сейчас каждая деталь */
    function scene(){
      var G = group(t), tau = t - T_B, going = !only && tau > 0, onv = only ? 0 : io((t - T_U + .1) / .95), press = only ? 0 : ss(T_P - .1, T_P, t) * (1 - ss(T_P + .08, T_P + .3, t)), fl = only ? 0 : cl((t - T_P - .3) / 2.9), done = ss(T_D - .1, T_D + .4, t);
      var world = function(w){ return add(rot(G.q, w), G.p); }, list = [];
      PARTS.forEach(function(p){
        if(p.mat){
          var b = going ? io((tau - .05) / .8) : 0, r = going ? io((tau - .3) / .85) : 0, k = going ? spr(tau - .75, 9, .6) : 0;
          list.push({ p: p, q: slerp(FLAT, ID, r), pos: [0, mix(p.a[1][1], 0, going ? io((tau - .25) / .85) : 0), -.35 * Math.sin(r * Math.PI)], b: b, m: going ? ss(.35, 1.05, tau) : 0, th: mix(p.th, .12, b), s: 1, sy: 1, d: 0, k: k }); return;
        }
        var w = own(p, t), q = qm(G.q, w.q), pos = world(w.p), B = p.b, m = 0, b2 = 0, th = p.th, s = 1, sy = 1, uc = null; if(p.g === 7) q = qm(q, qa(0, 0, 1, G.prop * (going ? 1 - ss(0, .4, tau) : 1)));
        if(going){
          /* вихрь: деталь срывается наружу, идёт по кругу, переворачивается и садится в свой слой экрана */
          var u = tau - p.o * .007, a0 = p.o * 2.39996 + .5, a1 = a0 + 4.1 * (1 - Math.exp(-1.15 * Math.max(0, u))), e1 = out(u / .75), rg = 1.72 + .22 * Math.sin(p.o * 5), ring = [Math.cos(a1) * rg, mix(.35, B[1][1] * .72 + .2 * Math.sin(p.o * 3), ss(0, .8, u)), Math.sin(a1) * rg * .82];
          var e2 = io((tau - .8 - p.o * .02) / .78), dl = left((t - T_C - p.o * .021) / .3), sc = 1;
          var lay = [B[1][0] * mix(1.02, 1, 1 - dl), B[1][1] * mix(1.05, 1, 1 - dl), B[1][2] + p.l * dl]; pos = mix3(mix3(pos, ring, e1), lay, e2); b2 = io((u - .18) / .7); m = ss(.3, .85, u); th = mix(p.th, p.b[2] === 'isle' || p.b[2] === 'title' ? .012 : p.b[2] === 'key' ? .07 : .03, b2);
          q = qm(qa(Math.sin(p.o * 1.9), Math.cos(p.o * 2.3) + .4, .25, TAU * io(u / 1.55)), slerp(q, ID, io(u / 1.3)));
          if(p.n !== undefined){ var hb = mix(.3 + .22 * Math.sin(p.n * 1.9 + 1), RISE[p.n], ss(p.n * .085, p.n * .085 + .3, fl)); sy = mix(1, hb, e2); pos[1] -= .12 * (1 - sy) * e2; uc = mix3([.26, .34, .27], GLOW, ss(p.n * .085, p.n * .085 + .16, fl)); }
          if(p.i === 2 || p.i === 24){ pos[2] -= .035 * press; s = sy = 1 - .035 * press; if(p.i === 24) pos[0] -= .02 * press; }
          if(p.i === 23) uc = mix3(GLOW, [1, 1, 1], (.4 + .4 * Math.sin(t * 5)) * (1 - ss(T_P + 3, T_P + 4, t)));
        }
        list.push({ p: p, q: q, pos: pos, b: b2, m: m, th: th, s: s, sy: sy, d: done, uc: uc, tp: io((t - T_R - p.r * .22) / .8), k: 0 });
      });
      var sm = null; if(going && t > T_U + .08){ sm = mini(t); var add0 = []; PARTS.forEach(function(p){ if(p.mat || sm.s < .01) return; var q = p.a[2]; if(p.g === 7) q = qm(q, qa(0, 0, 1, sm.prop)); add0.push({ p: p, q: qm(sm.q, q), pos: add(rot(sm.q, [p.a[1][0] * sm.s, p.a[1][1] * sm.s, p.a[1][2] * sm.s]), sm.p), b: 0, m: 0, th: p.th, s: sm.s, sy: sm.s, d: 1, mini: 1, tp: 1, k: 0 }); }); list = list.concat(add0); }
      return { l: list, on: onv, press: press, G: G, mini: sm, world: world };
    }
    /* пыль, пунктир и кольца — тоже чистая функция времени */
    function dust(S){
      pn = 0; var i, k, u;
      /* пунктир от детали к её месту */
      var ga = ss(T_R + .55, T_R + .95, t); if(ga > 0 && t < T_S + 2.2) PARTS.forEach(function(p){ if(p.mat || !p.w && p.i === 13) return; var a = ga * (1 - ss(at0(p) - .02, at0(p) + SNAP * .5, t)); if(a <= 0) return; var n = Math.max(4, Math.round(Math.hypot(p.e[0], p.e[1], p.e[2]) * 9)); for(var j = 1; j < n; j++){ var f = j / n; dot(S.world(add(p.a[1], [p.e[0] * f, p.e[1] * f, p.e[2] * f])), .021, GLOW, a * .8 * ss(0, .25, ga * 1.3 - f * .3)); } });
      /* опилки и кольцо от удара */
      HIT.forEach(function(h, hi){ u = t - h.t; if(u <= 0 || u > 1.1) return; var c = h.wide ? h.p : S.world(h.p); 
        for(k = 0; k < h.n; k++){ var a = rnd(hi * 40 + k) * TAU, v = .5 + rnd(hi * 40 + k + .3) * (h.wide ? 1.9 : 1.1), y = (h.wide ? .35 : .2) + rnd(hi * 40 + k + .6) * 1.3, e = out(u * .9); var p = [c[0] + Math.cos(a) * v * e * .8, c[1] + y * u - 1.7 * u * u, c[2] + Math.sin(a) * v * e * .7]; if(p[1] < MY + .015) p[1] = MY + .015; dot(p, .016 + .026 * rnd(k + hi), DUST, 1 - cl((u - .35) / .75)); } });
      /* капли краски за кистью */
      if(t > 3.7 && t < 7.4) for(i = 0; i < 9; i++){ var t0 = (Math.floor(t / .055) - i) * .055, bp = brush(t0); u = t - t0; if(!bp || bp.o < .98 || u > .5) continue; var s0 = Math.round(t0 / .055), r1 = rnd(s0), r2 = rnd(s0 + .5); if(r1 < .3) continue; dot([bp.p[0] + (r1 - .6) * u * 1.6, bp.p[1] + .04 + u * (1 + r2) - 3.2 * u * u, bp.p[2] + (r2 - .3) * u * 1.5], .02 + .022 * r2, bp.c, 1 - u * 1.9); }
      if(only) return;
      /* вихрь */
      u = t - T_B; if(u > 0 && u < 2){ for(i = 0; i < 150; i++){ var a2 = rnd(i) * TAU + 5.4 * (1 - Math.exp(-1.2 * u)) * (1.1 - .35 * rnd(i + .2)), R = (.5 + 1.75 * rnd(i + .4)) * out(u / .7) * mix(1, .35, ss(.9, 1.9, u)), yy = (rnd(i + .7) - .5) * 3.3 * ss(0, .9, u) + .6 * (1 - ss(0, .8, u)); dot([Math.cos(a2) * R, yy, Math.sin(a2) * R * .8], .012 + .03 * rnd(i + .9), i % 3 ? GLOW : DUST, .95 * ss(0, .1, u) * (1 - ss(.9 + rnd(i + .15) * .5, 1.9, u))); } }
      /* нажатие на кнопку */
      u = t - T_P; var by = -1.455; if(u > -.6 && u < .5){ var c3 = [.545 - .3 * (1 - ss(-.6, -.12, u)) * -1, by - .5 * (1 - ss(-.6, -.12, u)), .24]; dot(c3, mix(.34, .25, ss(-.12, 0, u)), WHITE, .5 * ss(-.6, -.35, u) * (1 - ss(.12, .4, u))); dot(c3, mix(.4, .3, ss(-.12, 0, u)), WHITE, .9 * ss(-.6, -.35, u) * (1 - ss(.12, .4, u)), 1); }
      if(u > 0 && u < .9){ dot([.3, by, .2], .4 + 2.6 * out(u / .8), GLOW, .6 * (1 - cl(u / .8)), 1); }
      /* след за самолётом: его собственный путь мгновение назад */
      if(S.mini && S.mini.go > .02) for(i = 2; i < 46; i++){ var q = mini(t - i * .026); if(q.go < .02) break; var tail = add(rot(q.q, [-.6, .02, 0]), q.p); dot(tail, .05 * (1 - i / 60), i % 2 ? GLOW : WHITE, .62 * (1 - i / 46) * S.mini.go * Math.min(1, q.go * 2)); }
    }

    function draw(){
      if(!W || dead) return;
      var c = cam(t, CM), rest = only ? 0 : ss(T_U, T_U + .6, t), idle = only ? ss(8, 9, t) : 0;
      var yaw = c[0] + mx * mix(.22, .3, rest) + Math.sin(t * .8) * .02 * rest + (only ? 0 : Math.sin((t - T_END + 1) * .5) * .13 * ss(T_END - 1, T_END + 1.5, t)) + Math.sin(t * .5) * .05 * idle, pit = c[1] + my * .16;
      var CQ = qm(qa(1, 0, 0, pit), qa(0, 1, 0, -yaw)), fit = Math.min(W / c[2], H / c[3]), CV = [2 * fit / W, 2 * fit / H, 2 * fit * c[4] / H, 9], px = 1 / (fit * dpr);
      sun(only ? 0 : ss(T_B + .5, T_B + 2, t)); var S = scene(), L = S.l, gs = only ? -9 : mix(-1.9, 2.1, io((t - T_U - .15) / 1.1)), bp = brush(t), BQ = bp && toY(bp.h), wu = cl((t - LAND) / .95), wave = [.3, 0, .3 + 3 * out(wu), t > LAND ? (1 - wu) * (1 - wu) : 0], bu = (t - T_B) / .7; if(!only && bu > 0 && bu < 1) wave = [0, 0, 3 * out(bu), (1 - bu) * 1.2]; VW = { q: CQ, f: fit, oy: c[4] }; live(); dust(S);
      var NPQ = function(p){ return p.b[2] === 'title'; }, open = WN && S.on > .5, pick = L.filter(function(f){ return !(NPQ(f.p) && f.m > 0) && !(open && !f.mini && (f.p.b[2] === 'hero' || f.p.b[2] === 'hill' || f.p.b[2] === 'sun')); }).concat(L.filter(function(f){ return NPQ(f.p) && f.m > 0; }));
      function pass(P, D, sh){
        gl.useProgram(P.p); u4(P, 'C', CQ); u4(P, 'V', CV); u3(P, 'Lr', LR); u3(P, 'Lu', LU); u3(P, 'Ld', LD); u3(P, 'L', LD); u1(P, 'SH', sh ? 1 : 0); if(P.u.SM) gl.uniform1i(P.u.SM, 0); if(P.u.TX) gl.uniform1i(P.u.TX, 1); if(P.u.TY) gl.uniform1i(P.u.TY, 2); u1(P, 'SZ', 1 / SS); u3(P, 'AL', X); u1(P, 'PX', px); u1(P, 'ON', S.on); u1(P, 'GS', gs); u4(P, 'WV', wave);
        pick.forEach(function(f){
          var p = f.p, i = p.i, j = JOBS[p.g], kind = p.b[2], np = NPQ(p); if(sh && np && f.m > .4) return;
          bindPart(P, MS[i]); u4(P, 'Q', f.q); u3(P, 'P', f.pos); u4(P, 'QA', p.a[2]); u3(P, 'PA', p.a[1]); u3(P, 'H', [f.th, f.b, p.tp ? f.tp : 0]); u2(P, 'SC', f.s, f.sy);
          if(!sh){
            var co = UI[kind], ce = CELL[kind], A0 = p.a[0]; u3(P, 'UC', f.uc || [co[0] / 255, co[1] / 255, co[2] / 255]); u4(P, 'CE', ce && f.m > 0 ? ce.r : [0, 0, 0, 0]); u2(P, 'EX', ce ? ce.w / 2 : 1, ce ? ce.h / 2 : 1); u2(P, 'EO', 0, ce ? ce.oy : 0); u2(P, 'BP', p.b[1][0], p.b[1][1]); u1(P, 'NP', np ? 1 : 0); u1(P, 'LV', ce && ce.live ? 1 : 0);
            if(p.tall === undefined){ var x0 = 9, x1 = -9, y0 = 9, y1 = -9; A0.forEach(function(e){ x0 = Math.min(x0, e[0]); x1 = Math.max(x1, e[0]); y0 = Math.min(y0, e[1]); y1 = Math.max(y1, e[1]); }); p.tall = y1 - y0 > x1 - x0 ? 1 : 0; }
            u1(P, 'TALL', p.tall); u1(P, 'SEED', i * 3.7 % 11); u1(P, 'LOGO', p.logo || 0); u4(P, 'M', [p.g, f.d, p.core ? 1 : 0, f.m]);
            if(j){ u3(P, 'PC', j.c); u3(P, 'AL', j.al); u3(P, 'AB', j.bd); u4(P, 'R', j.r); u3(P, 'K', [j.n, f.mini ? j.n : Math.max(0, Math.min(j.n, (t - j.t) / j.d)), j.ab ? 1 : 0]); } else { u3(P, 'PC', LIME); u3(P, 'K', [0, 0, 0]); }
          }
          gl.drawElements(gl.TRIANGLES, MS[i].n, gl.UNSIGNED_SHORT, MS[i].two && f.b > .5 ? MS[i].n * 2 : 0);
        });
        off(P);
        if(bp){ gl.useProgram(D.p); u4(D, 'C', CQ); u4(D, 'V', CV); u3(D, 'Lr', LR); u3(D, 'Lu', LU); u3(D, 'Ld', LD); u3(D, 'L', LD); u1(D, 'SH', sh ? 1 : 0); if(D.u.SM) gl.uniform1i(D.u.SM, 0); u1(D, 'SZ', 1 / SS); bindBrush(D); u4(D, 'Q', BQ); u3(D, 'P', bp.p); u1(D, 'S', .72); u3(D, 'PC', bp.c); gl.drawElements(gl.TRIANGLES, MB.n, gl.UNSIGNED_SHORT, 0); off(D); }
      }
      function halo(x, y, w, h, col, a){ if(a < .005) return; u4(FL, 'B', [x * CV[0], y * CV[1] + CV[2], w * CV[0], h * CV[1]]); u4(FL, 'O', [col[0], col[1], col[2], a]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SS, SS); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, null); pass(PD, BD, true);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if(!only && t > T_B + .6){ gl.disable(gl.DEPTH_TEST); gl.useProgram(FL.p); gl.bindBuffer(gl.ARRAY_BUFFER, QF); gl.enableVertexAttribArray(FL.a.a); gl.vertexAttribPointer(FL.a.a, 2, gl.FLOAT, false, 0, 0); var hk = ss(T_B + .6, T_U + .5, t); halo(0, .25, 2.5, 2.7, [.42, .72, .22], .34 * hk); halo(.1, -1.5, 1.5, .8, GLOW, (.26 + .3 * S.press) * S.on); off(FL); gl.enable(gl.DEPTH_TEST); }
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, lt); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, at); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, st); pass(PL, BR, false);
      if(WN && S.on > 0){ var ey = rot([-CQ[0], -CQ[1], -CQ[2], CQ[3]], [0, 0, 1]); gl.useProgram(WN.p); u4(WN, 'C', CQ); u4(WN, 'V', CV); u2(WN, 'E', ey[0] * .5, -.17 + (ey[1] - .06) * .3); u1(WN, 'T', t); u1(WN, 'ZW', open ? .0962 : .1365); u1(WN, 'A', io((t - T_P - .25) / 4.4)); u1(WN, 'GO', 9.2 * io((t - T_P - .25) / 5.2) + .30 * Math.max(0, t - T_P - 3.4)); u1(WN, 'ON', S.on); u1(WN, 'PX', px); gl.bindBuffer(gl.ARRAY_BUFFER, QF); gl.enableVertexAttribArray(WN.a.a); gl.vertexAttribPointer(WN.a.a, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); off(WN); }
      if(pn){ gl.depthMask(false); gl.useProgram(PT.p); u4(PT, 'C', CQ); u4(PT, 'V', CV); u1(PT, 'PX', px); gl.bindBuffer(gl.ARRAY_BUFFER, PB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, PA.subarray(0, pn * 9)); [['aP', 4, 0], ['aC', 4, 16], ['aT', 1, 32]].forEach(function(x){ gl.enableVertexAttribArray(PT.a[x[0]]); gl.vertexAttribPointer(PT.a[x[0]], x[1], gl.FLOAT, false, 36, x[2]); }); gl.drawArrays(gl.POINTS, 0, pn); off(PT); gl.depthMask(true); }
    }
    function phases(){ setPhase(t < .3 ? 0 : t < T_S ? 1 : t < T_D + .1 ? 2 : 3); }
    var acc = 0;
    function frame(ts){
      raf = 0; if(!vis || document.hidden || dead){ last = 0; return; }
      var dt = last ? Math.min(.05, (ts - last) / 1000) : .016; last = ts;
      acc += dt; if((o.touch || !only && t > T_END) && acc < 1 / 31){ raf = requestAnimationFrame(frame); return; } dt = acc; acc = 0;
      if(o.scrub) t += (want - t) * Math.min(1, dt * 6); else t = Math.min(TOP, t + dt * (only || t < TOP - 3 ? 1 : Math.max(.04, (TOP - t) / 3))); mx += (tx - mx) * Math.min(1, dt * 5); my += (ty - my) * Math.min(1, dt * 5);
      phases(); draw();
      if((o.scrub ? Math.abs(want - t) > .004 : t < TOP) || Math.abs(tx - mx) + Math.abs(ty - my) > .01) raf = requestAnimationFrame(frame); else last = 0;
    }
    function kick(){ if(!raf && vis && !o.reduced){ last = 0; raf = requestAnimationFrame(frame); } }
    t = o.reduced ? (only ? 9.6 : T_END) : .2; atlas();
    if(window.ResizeObserver) new ResizeObserver(size).observe(box); else window.addEventListener('resize', size);
    size(); logo.onload = pilot.onload = function(){ if(W && !dead){ atlas(); draw(); } }; logo.src = '/assets/logo-foot.png'; if(!only) pilot.src = '/assets/roch-ava.webp';
    if(document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ if(W && !dead){ atlas(); draw(); } });
    cv.addEventListener('webglcontextlost', function(e){ e.preventDefault(); dead = true; still(); });
    function setLang(x){ L10 = TXT[x === 'en' ? 'en' : 'ru']; if(!dead){ atlas(); draw(); } }
    if(o.reduced){ setPhase(3); return { seek: function(){}, replay: function(){}, lang: setLang }; }
    if(!o.scrub) t = 0; else began = true;
    if('IntersectionObserver' in window) new IntersectionObserver(function(en){
      var r = en[0].intersectionRatio; vis = en[0].isIntersecting; if(r > .45) began = true; if(vis && began) kick();
    }, { threshold: [0, .25, .5] }).observe(box); else { vis = began = true; kick(); }
    document.addEventListener('visibilitychange', function(){ if(!document.hidden && began) kick(); });
    if(!o.touch) box.addEventListener('pointermove', function(e){ var r = box.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1; if(began) kick(); });
    box.addEventListener('pointerleave', function(){ tx = ty = 0; if(began) kick(); });
    /* касание телефона, когда экран готов, запускает самолёт ещё раз; касание мимо — вся история сначала */
    function onPhone(e){ if(!e || e.clientX === undefined || !VW || only) return false; var r = box.getBoundingClientRect(), x = (e.clientX - r.left - W / 2) / VW.f, y = -(e.clientY - r.top - H / 2) / VW.f; return Math.abs(x) < .95 && Math.abs(y) < 1.85; }
    return { seek: function(x){ want = x; kick(); }, replay: function(e){ if(t < 3 || o.scrub) return; t = t > T_P + 3.6 && onPhone(e) ? T_P - .55 : 0; began = true; kick(); }, lang: setLang, at: function(x){ t = want = x; phases(); draw(); } };
  }
  window.RochPlane = { mount: mount };
})();
