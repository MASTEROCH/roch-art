/* ROCH · Новый год: снег, сугробы и стеклянный шар с мечтой внутри.
   Файл грузится только до 1 февраля 2027 (дата — в #rochOffers → ny.till). В полночь страница зовёт RochNY.off(), и всё это уходит с экрана.
   Тепло: снег рисуется 30 раз в секунду и только пока человек на странице; ушёл в покой — последние снежинки долетают, и холст стоит.
   Шар считается, только пока качается или в нём летит снег. Без движения (reduced motion) остаются сугробы и неподвижный шар. */
(function(){
  'use strict';
  var D = document, H = D.documentElement, X = window.RochNYDeps, REST = X.rest, RM = X.reduced, dead = false, undo = [];
  function on(el, n, f, o){ el.addEventListener(n, f, o); undo.push(function(){ el.removeEventListener(n, f, o); }); }
  function rnd(a, b){ return a + Math.random() * (b - a); }
  function seeded(n){ var s = n * 9301 + 49297; return function(){ s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

  /* хлопья: неровные комочки из нескольких мягких пятен и один размытый круг для тех, что пролетают перед самым объективом. Рисуем один раз, дальше только копируем */
  function flakeArt(seed, soft){
    var c = D.createElement('canvas'), g, q = seeded(seed), n = soft ? 1 : 6, i; c.width = c.height = 48; g = c.getContext('2d');
    for(i = 0; i < n; i++){
      var a = q() * 6.28, d = i ? 4 + q() * 5 : 0, x = 24 + Math.cos(a) * d, y = 24 + Math.sin(a) * d, r = soft ? 24 : i ? 6 + q() * 6 : 12, e = g.createRadialGradient(x, y, 0, x, y, r);
      e.addColorStop(0, 'rgba(255,255,255,' + (soft ? .9 : .85) + ')'); e.addColorStop(soft ? .55 : .5, 'rgba(246,250,255,' + (soft ? .62 : .5) + ')'); e.addColorStop(1, 'rgba(232,241,255,0)'); g.fillStyle = e; g.fillRect(0, 0, 48, 48);
    }
    return c;
  }
  var DOT = [flakeArt(3), flakeArt(8), flakeArt(15), flakeArt(1, true)];

  /* ═══ СНЕГ: под содержимым, поверх фона. Три глубины: далёкие мелкие, хлопья и редкие размытые у самого стекла. Прокрутка сдвигает их чуть слабее страницы — виден объём.
     Рядом с текстом хлопья гаснут: белая точка между буквами читается как грязь, а не как снег ═══ */
  (function snow(){
    if(RM) return;
    var c = D.createElement('canvas'), g = c.getContext('2d'), W = 0, HH = 0, L = [], raf = 0, last = 0, acc = 0, sy = window.pageYOffset, wind = 0, vis = 0, Z = 1;
    c.className = 'ny-snow'; c.setAttribute('aria-hidden', 'true'); D.body.insertBefore(c, D.querySelector('.wrap') || D.body.firstChild);
    function size(){ var w = window.innerWidth, h = window.innerHeight; if(w === W && Math.abs(h - HH) < 120) return; W = w; HH = h; Z = Math.min(1.5, window.devicePixelRatio || 1); c.width = Math.round(W * Z); c.height = Math.round(HH * Z); g.setTransform(Z, 0, 0, Z, 0, 0); var n = Math.round(Math.min(W < 800 ? 30 : 64, W * HH / 12000)); while(L.length > n) L.pop(); while(L.length < n) L.push(born({}, true)); }
    function born(f, any){
      var k = Math.random(), z; f.i = Math.floor(Math.random() * 3);
      if(k < .1){ z = 1.5; f.r = rnd(9, 17); f.a = rnd(.05, .1); f.i = 3; } else if(k < .62){ z = rnd(.5, 1); f.r = 2.6 + z * 2.6; f.a = .42 + z * .34; } else { z = rnd(.05, .4); f.r = 1.7 + z * 2; f.a = .26 + z * .5; }
      f.z = z; f.x = rnd(-20, W + 20); f.y = any ? rnd(-12, HH) : -f.r - 2; f.v = 12 + z * 24; f.p = rnd(0, 6.28); f.w = rnd(.25, .6); f.s = rnd(6, 22); f.m = f.m === undefined ? 1 : f.m; f.out = false; return f;
    }
    /* где сейчас на экране текст: следим только за видимыми строками */
    var near = [], R = [], rt = 0, io = 'IntersectionObserver' in window ? new IntersectionObserver(function(e){ e.forEach(function(x){ var i = near.indexOf(x.target); if(x.isIntersecting){ if(i < 0) near.push(x.target); } else if(i >= 0) near.splice(i, 1); }); rt = 0; }) : null;
    if(io){ [].forEach.call(D.querySelectorAll('main h1,main h2,main h3,main p,main li,main dt,main dd,main .eyebrow,main .btn,main .hm-b,main a,main label,footer p,footer a'), function(e){ io.observe(e); }); undo.push(function(){ io.disconnect(); }); }
    function rects(){ R = []; for(var i = 0; i < near.length; i++){ var b = near[i].getBoundingClientRect(); if(b.width && b.height < HH * .7) R.push(b.left - 7, b.top - 5, b.right + 7, b.bottom + 5); } }
    function over(x, y){ for(var i = 0; i < R.length; i += 4) if(x > R[i] && x < R[i + 2] && y > R[i + 1] && y < R[i + 3]) return true; return false; }
    function step(ts){
      raf = 0; if(dead) return; var dt = last ? Math.min(66, ts - last) : 16; last = ts; acc += dt;
      if(acc >= 32){
        var d = acc / 1000, y = window.pageYOffset, dy = y - sy, live = 0, i, f, calm = REST.on(); sy = y; acc = 0; vis = Math.min(1, vis + d / 3); wind += (Math.sin(ts / 9000) * 7 - wind) * .02; if(dy || ts > rt){ if(dy) rt = Math.min(rt, ts + 90); if(ts > rt){ rects(); rt = ts + 900; } }
        g.clearRect(0, 0, W, HH);
        for(i = 0; i < L.length; i++){
          f = L[i]; if(f.out){ if(calm) continue; born(f); }
          f.y += f.v * d - dy * (.10 + f.z * .32); f.p += f.w * d; f.x += wind * d * (.4 + f.z);
          if(f.y > HH + f.r + 2){ if(calm){ f.out = true; continue; } born(f); } else if(f.y < -f.r - 4) f.y = (f.y + 14) % (HH + 28) + HH + 14;
          live++;
          var x = f.x + Math.sin(f.p) * f.s; if(x < -12) f.x += W + 20; else if(x > W + 12) f.x -= W + 20;
          f.m += ((f.z < 1.4 && over(x, f.y) ? .06 : 1) - f.m) * Math.min(1, d * 5); g.globalAlpha = f.a * vis * f.m; g.drawImage(DOT[f.i], x - f.r, f.y - f.r, f.r * 2, f.r * 2);
        }
        if(!live || D.hidden || REST.held()){ last = 0; return; }
      }
      raf = requestAnimationFrame(step);
    }
    function go(){ if(!raf && !dead && !D.hidden && !REST.held()){ last = 0; sy = window.pageYOffset; raf = requestAnimationFrame(step); } }
    size(); go(); on(window, 'resize', size); REST.wake(go); on(D, 'visibilitychange', go);
    undo.push(function(){ cancelAnimationFrame(raf); if(c.parentNode) c.parentNode.removeChild(c); });
  })();

  /* ═══ СУГРОБЫ: лежат на верхней кромке меню, поля и кнопок и повторяют её скругление. Растут, пока идёт снег; нажали — снег осыпается ═══ */
  var caps = [];
  /* профиль: сумма волн — широкие горбы, между ними тоньше */
  function waves(q, list){ var m = list.map(function(l){ return [q() * 6.28, 6.28 / (l[0] * (.8 + q() * .4)), l[1]]; }); return function(x){ var v = 0, i; for(i = 0; i < m.length; i++) v += Math.sin(m[i][0] + x * m[i][1]) * m[i][2]; return v; }; }
  function cap(el, seed, big){
    if(!el) return; var o = { el: el, w: 0, up: false }, s = D.createElement('i'), L = []; s.className = 'ny-cap'; s.setAttribute('aria-hidden', 'true'); o.s = s;
    /* один слой: столбик за столбиком, свет слева сверху, низ свисает валиком и уходит в холодную тень */
    function paint(cv, w, h, r, k){
      var P = Math.min(2, window.devicePixelRatio || 1), top = Math.ceil(big * 1.5) + 2, x0 = r * .30 + 2, dep = Math.ceil(edge(x0) + 9), W = Math.round(w * P), HH = Math.round((top + dep) * P), q = seeded(seed), g = cv.getContext('2d');
      var hill = waves(q, [[230, .20], [112, .17], [58, .05]]), drip = waves(q, [[96, 1.7], [41, 1.0]]), T = [], B = [], x, y, c, t, e, i;
      function edge(x){ var c = x < r ? r - x : x > w - r ? x - w + r : 0; return r - Math.sqrt(Math.max(0, r * r - c * c)); }
      cv.width = W; cv.height = HH; cv.style.cssText = 'left:0;top:' + -top + 'px;width:' + w + 'px;height:' + (top + dep) + 'px';
      for(c = 0; c < W; c++){
        x = (c + .5) / P; t = Math.max(0, Math.min(x - x0, w - x0 - x)); e = Math.sin(Math.min(1, t / 42) * 1.5708); y = edge(x);
        T[c] = t <= 0 ? null : y - big * k * e * Math.max(.4, .74 + hill(x)); B[c] = y + (3 + drip(x)) * Math.sqrt(e) * (.55 + .45 * k);
      }
      var im = g.createImageData(W, HH), d = im.data, n = seeded(seed + 9);
      for(c = 0; c < W; c++){
        if(T[c] === null || T[c] === undefined) continue; var a = T[Math.max(0, c - 2)], b = T[Math.min(W - 1, c + 2)], sl = a === null || b === null || b === undefined ? 0 : (b - a) * P / 4, th = B[c] - T[c]; if(th < .4) continue;
        for(i = Math.floor((T[c] + top) * P) - 1; i <= Math.ceil((B[c] + top) * P) + 1; i++){
          if(i < 0 || i >= HH) continue; y = (i + .5) / P - top; var cov = Math.min(1, Math.max(0, (y - T[c]) * P + .5)) * Math.min(1, Math.max(0, (B[c] - y) * P + .5)); if(cov <= 0) continue;
          var u = Math.min(1, Math.max(0, (y - T[c]) / th)), ny = Math.cos(Math.pow(u, 1.15) * 2.5), nx = -sl * .7 * (1 - u), nz = Math.sqrt(Math.max(.05, 1 - ny * ny)), l = Math.sqrt(nx * nx + ny * ny + nz * nz), gr = (n() - .5) * .05;
          var li = Math.max(0, (nx * -.42 + ny * .66 + nz * .62) / l) + gr, am = .5 + .5 * ny, v = Math.min(1, li * .60 + am * .26 + .22), j = (i * W + c) * 4; v = v * v * (3 - 2 * v) * .35 + v * .65; if(n() > .9965 && u < .5) v = 1.15;
          d[j] = Math.min(255, 118 + 137 * v); d[j + 1] = Math.min(255, 140 + 115 * v); d[j + 2] = Math.min(255, 172 + 84 * v); d[j + 3] = cov * 255;
        }
      }
      g.putImageData(im, 0, 0);
    }
    function draw(){
      var w = el.offsetWidth, h = el.offsetHeight; if(!w || w === o.w) return; o.w = w; var r = Math.min(h / 2, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0);
      if(!L.length) [.34, .66, 1].forEach(function(){ var c = D.createElement('canvas'); s.appendChild(c); L.push(c); });
      L.forEach(function(c, i){ paint(c, w, h, r, [.34, .66, 1][i]); });
    }
    function show(v, ms){ L.forEach(function(c, i){ c.style.opacity = v; c.style.transition = ms ? 'opacity ' + ms + 'ms linear ' + i * ms * .62 + 'ms' : 'none'; }); }
    o.grow = function(wait){ if(o.up || dead) return; draw(); if(!o.w) return; o.up = true; s.style.transition = 'none'; s.style.transform = ''; s.style.opacity = 1; if(RM){ show(1); return; } show(0); void s.offsetWidth; o.t = setTimeout(function(){ show(1, 3400); }, wait); };
    o.fall = function(px){
      if(!o.up || RM || dead) return; o.up = false; clearTimeout(o.t); s.style.transition = 'transform 260ms cubic-bezier(.5,0,.9,.5),opacity 220ms linear'; s.style.transform = 'translateY(9px)'; s.style.opacity = 0;
      var b = el.getBoundingClientRect(), n = Math.min(16, Math.round(b.width / 16)), box = D.createElement('div'), i; box.setAttribute('aria-hidden', 'true'); box.style.cssText = 'position:fixed;left:0;top:0;z-index:60;pointer-events:none'; D.body.appendChild(box);
      for(i = 0; i < n; i++){
        var c = D.createElement('i'), r = rnd(3, 9), x = b.left + b.width * (.06 + .88 * (i + Math.random()) / n), d = (x - px) / b.width, vx = d * 90 + rnd(-14, 14), T = rnd(620, 980), F = [], k; c.style.cssText = 'position:absolute;left:' + x.toFixed(1) + 'px;top:' + (b.top - 4).toFixed(1) + 'px;width:' + r.toFixed(1) + 'px;height:' + (r * .82).toFixed(1) + 'px;margin-left:' + (-r / 2).toFixed(1) + 'px;border-radius:46% 54% 50% 50%;background:radial-gradient(circle at 36% 28%,#fff,#DCE7F2 62%,#AFC1D4)'; box.appendChild(c);
        for(k = 0; k <= 6; k++){ var t = k / 6 * T / 1000; F.push({ transform: 'translate(' + (vx * t).toFixed(1) + 'px,' + (-60 * t + 640 * t * t).toFixed(1) + 'px) rotate(' + (d * 240 * t).toFixed(0) + 'deg)', opacity: k < 4 ? 1 : 1 - (k - 3) / 3 }); }
        if(c.animate) c.animate(F, { duration: T, fill: 'forwards', easing: 'linear' });
      }
      setTimeout(function(){ if(box.parentNode) box.parentNode.removeChild(box); }, 1040); o.t = setTimeout(function(){ o.grow(0); }, 7000);
    };
    el.insertBefore(s, el.firstChild); draw(); show(0); on(el, 'pointerdown', function(e){ o.fall(e.clientX); }, { passive: true });
    if(window.ResizeObserver){ var ro = new ResizeObserver(function(){ clearTimeout(o.z); o.z = setTimeout(function(){ if(el.offsetWidth !== o.w){ draw(); if(o.want && !o.up) o.grow(0); } }, 160); }); ro.observe(el); undo.push(function(){ ro.disconnect(); }); }
    /* растёт, когда плашку видно */
    if('IntersectionObserver' in window){ var io = new IntersectionObserver(function(e){ if(!e[0].isIntersecting) return; io.disconnect(); o.want = true; o.grow(300 + seed % 5 * 260); }); io.observe(el); undo.push(function(){ io.disconnect(); }); } else o.grow(0);
    undo.push(function(){ clearTimeout(o.t); if(s.parentNode) s.parentNode.removeChild(s); }); caps.push(o);
  }
  var wide = window.innerWidth >= 1024;
  cap(D.getElementById('hudNav'), 21, wide ? 11 : 8); cap(D.querySelector('.say-b'), 34, wide ? 11 : 8); cap(D.getElementById('heroUnpack'), 47, wide ? 11 : 8);
  cap(D.getElementById('nyAsk'), 58, wide ? 12 : 9); cap(D.getElementById('finalBrief'), 63, wide ? 11 : 8); cap(D.querySelector('.cta-bar'), 76, 7);

  /* ═══ ШАР: висит на нитке, внутри в снегу стоит телефон с мечтой. Толкнули — качается, снег взлетает, и в телефоне уже другая ═══ */
  (function ball(){
    var sec = D.getElementById('ny'), o = D.getElementById('nyO'), b = D.getElementById('nyBall'); if(!sec || !b) return;
    var S = 'assets/ny/', DREAM = [['Кофейня у моря', 'Coffee by the sea'], ['Отель у озера', 'Cabin by the lake'], ['Цветы у дома', 'Flowers next door'], ['Йога на крыше', 'Rooftop yoga'], ['Кондитерская', 'Cake studio'], ['Барбершоп', 'Barbershop'], ['Школа танцев', 'Dance school']];
    /* нитка продета в кольцо: дальняя половина петли — под колпачком, ближняя перекинута поверх проволоки, над ними узелок */
    b.innerHTML = '<i class="ln"></i><div class="ny-l"><svg viewBox="0 0 1020 1200" aria-hidden="true"><path d="M510 45C499 58 499 82 506 97" stroke="#AEBAC6"/></svg><img alt="" src="' + S + 'ball-back.webp" width="1020" height="1200" decoding="async"><i class="ny-gl"></i><div class="ny-p"><span><img alt="" src="assets/hero/app-coffee-' + (X.en() ? 'en' : 'ru') + '.webp"></span><span class="no"></span></div><canvas></canvas><img class="f" alt="" src="' + S + 'ball-front.webp" width="1020" height="1200" decoding="async"><svg viewBox="0 0 1020 1200" aria-hidden="true"><path d="M510 45C521 58 521 82 514 97Q510 102 506 97"/><path d="M512 43L521 33M508 43L500 35" stroke-width="2.4"/><ellipse cx="510" cy="45" rx="4.6" ry="6.4" fill="#F2F6FA" stroke="#9AA7B4" stroke-width="1.4"/></svg></div>';
    var lay = b.querySelector('.ny-l'), ph = b.querySelector('.ny-p'), scr = ph.querySelectorAll('span'), cv = b.querySelector('canvas'), g = cv.getContext('2d'), hint = o.querySelector('.ny-h'), form = D.getElementById('nyForm'), inp = D.getElementById('nyI'), msg = D.getElementById('nyH'), shown = '';
    var A = 0, V = 0, raf = 0, last = 0, drag = null, at = -1, busy = false, seen = false, used = false, K = 1, F = [], N = window.innerWidth < 800 ? 70 : 110, W2 = Math.pow(2 * Math.PI / 2.7, 2), touring = 0;
    /* всё в точках картинки 1020×1200: центр шара 510;690, радиус 480, снег лежит от 835 до 985 */
    function floor(q){ return 838 + q * 150; }
    function flake(f, up){ var q = f.q = Math.random(), a = rnd(0, 6.28), r = Math.sqrt(Math.random()) * 440; f.x = 510 + Math.cos(a) * r; f.y = up ? 690 + Math.sin(a) * r : floor(q) + rnd(-4, 4); if(f.y > floor(q)) f.y = floor(q) - rnd(0, 380); f.vx = rnd(-20, 20); f.vy = rnd(10, 40); f.r = 5 + q * 7 + rnd(0, 3); f.a = .5 + q * .45; f.i = Math.floor(Math.random() * 3); f.down = false; f.ph = rnd(0, 6.28); return f; }
    function size(){ var w = lay.offsetWidth; if(!w) return; K = Math.min(1.6, window.devicePixelRatio || 1) * w / 1020; cv.width = Math.round(1020 * K); cv.height = Math.round(1200 * K); ph.style.setProperty('--k', (ph.offsetWidth / 390).toFixed(4)); draw(); }
    function draw(){
      g.setTransform(K, 0, 0, K, 0, 0); g.clearRect(0, 0, 1020, 1200); var i, f;
      for(i = 0; i < F.length; i++){ f = F[i]; if(f.down && f.a2 <= 0) continue; if(f.q < .42 && f.x > 358 && f.x < 662 && f.y > 326 && f.y < 925) continue; /* дальние снежинки проходят за телефоном */ g.globalAlpha = f.a * (f.down ? f.a2 : 1); g.drawImage(DOT[f.i], f.x - f.r, f.y - f.r, f.r * 2, f.r * 2); }
      g.globalAlpha = 1;
    }
    function stir(p){ F.forEach(function(f){ if(f.down){ if(Math.random() > p * 1.1) return; f.down = false; f.y -= 4; } f.vy -= rnd(120, 760) * p * (f.y > 700 ? 1.25 : .5); f.vx += rnd(-420, 420) * p; }); }
    function step(ts){
      raf = 0; if(dead) return; var d = last ? Math.min(.034, (ts - last) / 1000) : .016, air = 0, i, f; last = ts;
      var acc = drag ? (drag.a - A) * 95 - V * 15 : -W2 * Math.sin(A) - V * .42; V += acc * d; A += V * d; A = Math.max(-.62, Math.min(.62, A));
      b.style.transform = 'rotate(' + (A * 57.2958).toFixed(3) + 'deg)';
      for(i = 0; i < F.length; i++){
        f = F[i]; if(f.down){ if(f.a2 > 0) f.a2 -= d * .9; continue; } air++;
        f.ph += d * 1.7; f.vx += (-acc * 34 * (.5 + f.q * .5) - f.vx * 1.5 + Math.sin(f.ph) * 22) * d; f.vy += (92 - f.vy * 1.7) * d; f.x += f.vx * d; f.y += f.vy * d;
        var dx = f.x - 510, dy = f.y - 690, r = Math.sqrt(dx * dx + dy * dy), R = 458 - f.q * 10; if(r > R){ dx /= r; dy /= r; f.x = 510 + dx * R; f.y = 690 + dy * R; var vn = f.vx * dx + f.vy * dy; if(vn > 0){ f.vx -= vn * dx * 1.25; f.vy -= vn * dy * 1.25; } }
        if(f.y >= floor(f.q) && f.vy > 0){ f.y = floor(f.q); f.down = true; f.a2 = 1; }
      }
      draw();
      if(!seen || D.hidden || REST.held()){ last = 0; return; }
      if(drag || air || Math.abs(A) > .0012 || Math.abs(V) > .003 || F.some(function(f){ return f.a2 > 0; })) raf = requestAnimationFrame(step); else { last = 0; A = V = 0; b.style.transform = ''; }
    }
    function go(){ if(!raf && !dead && seen && !D.hidden && !REST.held()){ last = 0; raf = requestAnimationFrame(step); } }
    /* следующая мечта: своя идея посетителя всегда первая */
    function next(){
      var M = window.RochMine; if(!M || !M.screen || busy || dead) return; busy = true; var own = M.own && M.own() && M.name(), L = own ? [own] : DREAM.map(function(x){ return x[X.en() ? 1 : 0]; }); at = (at + 1) % L.length;
      var n = L[at], a = scr[0], c = scr[1], G = M.glow(n); if(n + X.en() === shown){ busy = false; return; } shown = n + X.en(); sign(n, !!own); Promise.resolve(M.pre ? M.pre(M.find(n), X.en()) : 0).catch(function(){}).then(function(){ c.innerHTML = ''; c.appendChild(M.screen(n, X.en(), false)); ph.style.setProperty('--sc', G); lay.style.setProperty('--sc', G); ph.appendChild(c); void c.offsetWidth; c.classList.remove('no'); scr = [c, a]; setTimeout(function(){ a.classList.add('no'); a.innerHTML = ''; busy = false; }, 560); });
    }
    /* подпись под шаром: пока не трогали — подсказка, а под своей мечтой — чья она */
    function sign(n, own){ var s = hint.querySelector('span'); b.setAttribute('aria-label', (X.en() ? 'In the ball: ' : 'Сейчас в шаре: ') + n + (X.en() ? '. Push to see the next one' : '. Толкнуть и увидеть следующую')); if(!inp.value && D.activeElement !== inp) inp.placeholder = own ? '' : n; if(own){ s.textContent = X.en() ? 'your dream' : 'ваша мечта'; hint.classList.remove('off'); if(inp.value.trim() !== n && D.activeElement !== inp) inp.value = n; } }
    function push(dir, p){ V += dir * p; stir(Math.min(1, p * .62)); go(); }
    function me(){ if(!used){ used = true; hint.classList.add('off'); X.track('cta_click', 'ny:ball'); } clearTimeout(touring); }
    function pivot(){ var r = o.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top }; }
    on(b, 'pointerdown', function(e){ if(e.button || RM) return; var p = pivot(), y = Math.max(120, e.clientY - p.y); drag = { id: e.pointerId, x: e.clientX, y: y, a0: Math.atan2(e.clientX - p.x, y), a: A, A: A, m: 0, t: Date.now() }; try{ b.setPointerCapture(e.pointerId); }catch(er){} });
    on(b, 'pointermove', function(e){ if(!drag || e.pointerId !== drag.id) return; drag.m = Math.max(drag.m, Math.abs(e.clientX - drag.x)); if(drag.m < 4) return; var p = pivot(); /* ведём вправо — шар едет вправо: угол вокруг подвеса с обратным знаком */ drag.a = drag.A - (Math.atan2(e.clientX - p.x, drag.y) - drag.a0); go(); }, { passive: true });
    function up(e){ if(!drag || e.pointerId !== drag.id) return; var q = drag; drag = null; me(); if(e.type === 'pointercancel' && q.m < 12){ go(); return; } if(q.m < 6){ var p = pivot(); push(e.clientX < p.x ? -1 : 1, 1.25); } else stir(Math.min(1, .25 + Math.abs(V) * .4 + Math.abs(A) * .9)); go(); setTimeout(next, 260); }
    on(b, 'pointerup', up); on(b, 'pointercancel', up);
    on(b, 'click', function(){ if(RM){ me(); next(); } });
    on(b, 'keydown', function(e){ if(e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); me(); if(!RM) push(Math.random() < .5 ? -1 : 1, 1.25); setTimeout(next, 260); });
    /* поле: вписали мечту — шар раскрутило, снег закрыл телефон, и внутри уже она */
    function say(bad){ msg.textContent = bad ? (X.en() ? 'Write a couple of words, for example “Coffee by the sea”.' : 'Напишите пару слов, например «Кофейня у моря».') : ''; msg.classList.toggle('er', !!bad); }
    on(inp, 'focus', function(){ clearTimeout(touring); X.need(function(){}); }); on(inp, 'input', function(){ say(false); });
    on(form, 'submit', function(e){
      e.preventDefault(); if(form.classList.contains('busy')) return; var v = inp.value.trim(), kb = window.visualViewport && window.visualViewport.height < window.innerHeight * .8; say(false);
      var f = function(){
        form.classList.remove('busy'); var M = window.RochMine; used = true; clearTimeout(touring);
        if(v && !M.dream(v)){ say(true); form.classList.remove('no'); void form.offsetWidth; form.classList.add('no'); inp.focus(); return; }
        inp.blur(); setTimeout(function(){
          var r = b.getBoundingClientRect(); if(r.bottom > window.innerHeight || r.top < -r.height * .3) window.scrollTo({ top: Math.max(0, window.pageYOffset + r.top + r.height * .56 - window.innerHeight / 2), behavior: RM ? 'auto' : 'smooth' });
          setTimeout(function(){ if(!v) hint.classList.add('off'); else at = -1; /* качнуть вправо и слегка: слева стоит само поле, а на телефоне шар не должен уйти за край */ if(!RM){ V += window.innerWidth < 1024 ? .5 : .62; stir(1); go(); } setTimeout(next, RM ? 0 : 420); }, r.bottom > window.innerHeight && !RM ? 480 : 0);
        }, kb ? 280 : 0);
      };
      form.classList.add('busy'); X.need(f);
    });
    /* сам покачнулся и показал следующую — пока человек смотрит и не тронул */
    function tour(){ clearTimeout(touring); if(dead || RM || used) return; touring = setTimeout(function(){ if(seen && !D.hidden && !REST.held() && !REST.on()){ push(at % 2 ? 1 : -1, .42); next(); } tour(); }, 6200); }
    function start(){ size(); X.need(function(){ if(at < 0) next(); }); for(var i = 0; i < N; i++) F.push(flake({}, true)); sec.classList.add('on'); if(RM){ F = F.slice(0, 40); draw(); return; } push(1, .5); tour(); }
    [].forEach.call(b.querySelectorAll('.ny-l > img'), function(i){ on(i, 'error', function(){ sec.classList.add('plain'); }); });
    var went = false, io = new IntersectionObserver(function(e){ seen = e[0].isIntersecting; if(seen){ if(!went){ went = true; start(); } else go(); } }, { rootMargin: '60px 0px' }), warm = new IntersectionObserver(function(e){ if(e[0].isIntersecting){ warm.disconnect(); X.need(function(){}); } }, { rootMargin: '900px 0px' });
    io.observe(o); warm.observe(o); on(window, 'resize', size); REST.wake(function(){ if(seen) go(); });
    undo.push(function(){ cancelAnimationFrame(raf); clearTimeout(touring); io.disconnect(); warm.disconnect(); b.innerHTML = ''; });
    /* язык сменили — экран в шаре тоже */
    var mo = new MutationObserver(function(){ if(went){ at--; next(); } }); mo.observe(H, { attributes: true, attributeFilter: ['lang'] }); undo.push(function(){ mo.disconnect(); });
  })();

  window.RochNY = { off: function(){ if(dead) return; dead = true; undo.splice(0).forEach(function(f){ try{ f(); }catch(e){} }); H.classList.remove('ny-on'); }, caps: caps };
})();
