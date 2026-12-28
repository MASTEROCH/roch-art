/* ROCH · переписка в «Как это происходит».
   Реплики прилетают по очереди. В голосовом столбики звука оживают под речь, слова загораются по мере того, как звучат. Записка в сцене «Три дня» (days.js, .dy-n) пишется сама, когда до неё домотали.
   Режим «Есть продукт»: свет идёт по пути клиента и останавливается там, где человек ушёл.
   Весь эффект внутри сообщений: летящая нить и волна поверх страницы сняты, Роч: «создаёт визуальный шум». Играет один раз; повтор — кнопкой в голосовом. */
(function(){
  'use strict';
  var tk = document.getElementById('talk'), how = document.getElementById('how'), html = document.documentElement; if(!tk || !how || window.RochTalk) return;
  var V = { ru: [['Кофейня', 'у\u00a0моря.'], ['Гость', 'заказывает', 'с\u00a0пляжа', 'и\u00a0забирает', 'без', 'очереди']], en: [['Coffee', 'by', 'the', 'sea.'], ['Guests', 'order', 'from', 'the', 'beach', 'and', 'skip', 'the', 'line']] };
  var M = [].slice.call(tk.querySelectorAll('.tlk-m')), voice = tk.querySelector('.tlk-w[data-only="idea"]'), road = tk.querySelector('.tlk-w[data-only="product"]'), bars = [].slice.call(tk.querySelectorAll('.tlk-s i')), clock = tk.querySelector('.tlk-n'), box = tk.querySelector('.tlk-t'), btn = tk.querySelector('.tlk-p');
  var words = [], W = [], LEN = 2.9, tm = [], state = 'idle', run = 0, ink = null, raf = 0, t0 = 0, amp = 0;
  var clamp = function(x, a, b){ return x < a ? a : x > b ? b : x; };
  var idea = function(){ return html.getAttribute('data-mode') !== 'product'; }, me = [M[1], M[M.length - 1]];
  me.forEach(function(m){ var d = document.createElement('span'); d.className = 'tlk-dots'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = '<i></i><i></i><i></i>'; m.appendChild(d); });

  /* слова голосового: своя идея посетителя, если он её написал. Время слова — по его длине */
  function say(){
    var own = window.RochMine && window.RochMine.name ? window.RochMine.name() : '', set = own ? [own.split(' ')] : V[html.lang === 'en' ? 'en' : 'ru'], sum = 0, at = .12;
    box.textContent = ''; box.setAttribute('data-noi18n', ''); words = []; W = [];
    set.forEach(function(p, i){ var h = document.createElement(i ? 'span' : 'b'); h.style.opacity = 1; p.forEach(function(w, j){ var s = document.createElement('span'); s.textContent = w; h.appendChild(s); if(j < p.length - 1) h.appendChild(document.createTextNode(' ')); words.push(s); sum += w.length + 2; }); box.appendChild(h); if(i < set.length - 1) box.appendChild(document.createTextNode(' ')); });
    LEN = clamp(sum * .062, 1.8, 3.1);
    words.forEach(function(s){ var d = (s.textContent.length + 2) / sum * (LEN - .24); W.push([at, d]); at += d; });
  }
  function env(t){ for(var i = 0; i < W.length; i++) if(t >= W[i][0] && t < W[i][0] + W[i][1]){ var u = (t - W[i][0]) / W[i][1]; return .25 + .75 * Math.pow(Math.sin(Math.PI * u), .7) * (.72 + .28 * Math.sin(i * 2.4 + u * 9)); } return .12; }

  /* ---- записка: слова прячутся, пока до неё не домотали ---- */
  function note(){ return idea() && html.classList.contains('days-on') ? document.querySelector('#days .dy-n') : null; }
  function hide(){
    var n = note(), s = n && n.querySelector('span'); if(!s || ink) return !!ink; var em = n.querySelector('em'), list = [];
    var raw = s.textContent; s.textContent = '';
    raw.split(' ').forEach(function(w, i, a){ var b = document.createElement('b'); b.textContent = w; b.style.cssText = 'display:inline-block;font:inherit;clip-path:inset(-25% 106% -30% -6%)'; s.appendChild(b); if(i < a.length - 1) s.appendChild(document.createTextNode(' ')); list.push(b); });
    if(em) em.style.opacity = 0; ink = { n: n, s: s, em: em, w: list, raw: raw }; return true;
  }
  function written(){ if(!ink) return; ink.s.textContent = ink.raw; if(ink.em){ ink.em.style.transition = 'opacity .5s'; ink.em.style.opacity = ''; } ink = null; }

  /* слова появляются слева направо, одно за другим, как из-под руки */
  function pen(){
    var k = ink, at = 0; if(!k || k.go) return; k.go = 1;
    k.w.forEach(function(b){ var d = .18 + b.textContent.length * .055; b.style.transition = 'clip-path ' + d.toFixed(2) + 's cubic-bezier(.4,.1,.5,1) ' + at.toFixed(2) + 's'; b.style.clipPath = 'inset(-25% -6% -30% -6%)'; at += d + .06; });
    later(at + .05, done);
  }
  /* записка видна — пишем; перерисовали или ушли дальше — возвращаем текст как был */
  function look(){
    if(state !== 'ink') return; if(!ink || !ink.n.isConnected) return done(); var r = ink.n.getBoundingClientRect(), o = ink.n.style.opacity;
    if(r.bottom < 0 || o !== '' && +o < .9 && r.top < window.innerHeight * .5) return done(); if(r.top + r.height * .62 < window.innerHeight - (html.clientWidth > 900 ? 0 : 92)) pen();
  }
  /* столбики звука: рядом с головкой голос выше, дальше спокойно */
  function live(now){
    var t = now / 1000 - t0, on = state === 'voice' && t < LEN; amp += ((on ? env(t) : 0) - amp) * .22; var hp = t / LEN * bars.length;
    bars.forEach(function(b, i){ var d = (i + .5 - hp) / 3.2, k = Math.exp(-d * d); b.style.transform = 'scaleY(' + Math.min(44 / (b.offsetHeight || 20), 1 + amp * (1.5 * k + .18 * Math.sin(t * 13 + i * 1.9))).toFixed(3) + ')'; });
    voice.style.setProperty('--v', amp.toFixed(3)); if(on || amp > .01) raf = requestAnimationFrame(live); else rest();
  }
  function rest(){ cancelAnimationFrame(raf); raf = 0; amp = 0; bars.forEach(function(b){ b.style.transform = ''; }); voice.style.removeProperty('--v'); }

  /* ---- сценарий ---- */
  function later(s, f){ tm.push(setTimeout(f, s * 1000)); }
  function stop(){ tm.forEach(clearTimeout); tm = []; }
  function pop(m){ m.classList.remove('tlk-ty'); m.classList.add('tlk-in'); }
  function done(){
    stop(); state = 'done'; rest(); var had = !!ink, n = ink && ink.n; written(); if(had && n && n.isConnected && n.animate) n.animate([{ rotate: '0deg', scale: 1 }, { rotate: '-1.4deg', scale: 1.018, offset: .35 }, { rotate: '0deg', scale: 1 }], { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)' });
    M.forEach(pop); tk.classList.remove('tlk-arm', 'tlk-play'); clock.textContent = '0:07';
  }
  function speak(){
    state = 'voice'; say(); bars.forEach(function(b){ b.classList.remove('on'); }); tk.classList.add('tlk-arm', 'tlk-play'); M.forEach(function(m){ if(m !== me[1]) m.classList.add('tlk-in'); }); me[1].classList.remove('tlk-in', 'tlk-ty');
    rest(); t0 = performance.now() / 1000; raf = requestAnimationFrame(live);
    words.forEach(function(s, i){ later(W[i][0], function(){ s.classList.add('on'); }); }); bars.forEach(function(b, i){ later(LEN * (i + .5) / bars.length, function(){ b.classList.add('on'); }); });
    for(var i = 0; i <= 7; i++) (function(k){ later(LEN * k / 7, function(){ clock.textContent = '0:0' + k; }); })(i);
    later(LEN, function(){ tk.classList.remove('tlk-play'); }); later(LEN + .2, function(){ me[1].classList.add('tlk-ty'); }); later(LEN + .85, function(){ pop(me[1]); tk.classList.remove('tlk-arm'); hide(); state = 'ink'; look(); });
  }
  function walk(){
    state = 'walk'; var st = [].slice.call(road.querySelectorAll('span')); st.forEach(function(s){ s.classList.remove('on', 'hit'); }); pop(road);
    [.45, .95, 1.45].forEach(function(t, i){ later(t, function(){ st[i].classList.add('on'); if(i === 2) st[i].classList.add('hit'); }); }); later(1.95, function(){ st[3].classList.add('on'); }); later(2.2, function(){ me[1].classList.add('tlk-ty'); }); later(2.9, function(){ pop(me[1]); }); later(3.7, done);
  }
  function play(){
    stop(); run++; state = 'talk'; tk.classList.add('tlk-arm'); M.forEach(function(m){ m.classList.remove('tlk-in', 'tlk-ty'); }); hide();
    later(.1, function(){ pop(M[0]); }); later(.7, function(){ me[0].classList.add('tlk-ty'); }); later(1.35, function(){ pop(me[0]); });
    later(2.1, function(){ if(idea()){ pop(voice); later(.45, speak); } else walk(); });
  }
  /* до начала: реплики спрятаны, место занято. Записка появляется позже скрипта, поэтому слова прячем, как только она есть */
  /* перенесённая строка оставляет справа пустоту: сообщение садится по тексту */
  function fit(){ me.forEach(function(m){ var b = m.querySelector('.tlk-b'), r = document.createRange(), c = getComputedStyle(b); b.style.width = ''; r.selectNodeContents(b); var h = 0; [].forEach.call(r.getClientRects(), function(q){ h = Math.max(h, q.width); }); var tr = b.getBoundingClientRect().width / (b.offsetWidth || 1) || 1; b.style.width = Math.ceil(h / tr + parseFloat(c.paddingLeft) + parseFloat(c.paddingRight) + 1) + 'px'; }); }
  tk.classList.add('tlk-arm'); say(); hide(); fit(); if(document.fonts && document.fonts.ready) document.fonts.ready.then(fit); var seek = setInterval(function(){ if(run || hide()) clearInterval(seek); }, 160);
  var io = new IntersectionObserver(function(e){ e = e[0]; if(run) return; if(e.isIntersecting && e.intersectionRatio >= .55){ io.disconnect(); play(); } else if(!e.isIntersecting && e.boundingClientRect.bottom < 0){ io.disconnect(); run = 1; done(); } }, { threshold: [0, .3, .55, .8] }); io.observe(tk);
  /* ушли дальше, не досмотрев: всё на своих местах сразу */
  window.addEventListener('scroll', function(){ if(state === 'done') return; if(!run){ if(tk.getBoundingClientRect().bottom < -40){ io.disconnect(); run = 1; done(); } return; } if(state === 'ink') return look(); if(tk.getBoundingClientRect().bottom < -40) done(); }, { passive: true });
  window.addEventListener('resize', function(){ fit(); look(); });
  btn.addEventListener('click', function(){ if(state === 'voice' || state === 'talk'){ done(); return; } stop(); if(state === 'ink') written(); hide(); speak(); });
  /* язык и режим: разговор встаёт целиком, на новом языке */
  new MutationObserver(function(){ if(!run){ say(); setTimeout(fit, 0); return; } done(); say(); setTimeout(fit, 0); }).observe(html, { attributes: true, attributeFilter: ['lang', 'data-mode'] });
  window.RochTalk = { play: play, state: function(){ return state; } };
})();
