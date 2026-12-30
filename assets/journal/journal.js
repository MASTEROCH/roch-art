/* ROCH Journal: язык (общий с главной ключ roch_lang, ?lang=en главнее), полоса чтения и сцена с самолётом. ES5, без библиотек */
(function(){
  'use strict';
  var D = document, H = D.documentElement, l = 'ru', all = function(s){ return Array.prototype.slice.call(D.querySelectorAll(s)); };
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, touch = 'ontouchstart' in window, wide = window.matchMedia && matchMedia('(min-width:1024px)').matches;
  /* язык — по правилу главной: ?lang= в ссылке, выбранный раньше, иначе язык телефона; поисковым роботам русский */
  l = (function(){ var q = /[?&]lang=(ru|en)(&|$)/.exec(location.search), s = null;
    try{ s = localStorage.getItem('roch_lang'); if(q){ localStorage.setItem('roch_lang', q[1]); var u = new URL(location.href); u.searchParams.delete('lang'); history.replaceState(history.state, '', u.href); } }catch(e){}
    return q ? q[1] : s === 'ru' || s === 'en' ? s : /bot|crawl|spider|slurp|preview|lighthouse/i.test(navigator.userAgent) ? 'ru'
      : (navigator.languages || [navigator.language || 'ru']).some(function(l){ return /^(ru|be|kk|ky|uz|tg)\b/i.test(l); }) ? 'ru' : 'en'; })();
  var scenes = [];
  function lang(x, user){
    l = x; H.lang = x;
    if(user) try{ localStorage.setItem('roch_lang', x); }catch(e){}
    all('[data-lang]').forEach(function(m){ m.hidden = m.getAttribute('data-lang') !== x; });
    all('.lt button').forEach(function(b){ var on = b.getAttribute('data-l') === x; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    D.title = H.getAttribute('data-title-' + x) || D.title;
    all('[data-en-label]').forEach(function(e){ e.setAttribute('aria-label', e.getAttribute('data-' + x + '-label')); });
    all('a[data-keep]').forEach(function(a){ a.href = a.getAttribute('data-keep') + (x === 'en' ? (a.getAttribute('data-keep').indexOf('?') < 0 ? '?lang=en' : '&lang=en') + (a.getAttribute('data-hash') || '') : (a.getAttribute('data-hash') || '')); });
    mount();
    scenes.forEach(function(s){ s.lang(x); });
    read();
  }
  all('.lt button').forEach(function(b){ b.addEventListener('click', function(){ lang(b.getAttribute('data-l'), true); }); });
  var rd = D.querySelector('.rd'), side = null, tick = false;
  /* чтение ведёт сцену сбоку: набор на коврике → самолёт к трети → покраска → полёт → коврик становится телефоном → запуск на последних словах */
  var MAP = [[0, .2], [.06, .9], [.16, 2], [.34, 3.75], [.7, 7.2], [.79, 8.7], [.93, 11.9], [1, 17.6]];
  function at(p){ for(var i = 1; i < MAP.length; i++) if(p <= MAP[i][0]){ var a = MAP[i - 1], b = MAP[i]; return a[1] + (b[1] - a[1]) * (p - a[0]) / (b[0] - a[0]); } return 17.6; }
  function read(){
    tick = false; var b = all('.body').filter(function(x){ return x.offsetParent !== null; })[0]; if(!b) return;
    var r = b.getBoundingClientRect(), p = Math.max(0, Math.min(1, (window.innerHeight * .62 - r.top) / Math.max(1, r.height)));
    if(rd) rd.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    if(side) side.seek(at(p));
  }
  window.addEventListener('scroll', function(){ if(!tick){ tick = true; requestAnimationFrame(read); } }, { passive: true });
  window.addEventListener('resize', read);
  /* сцена заводится, когда её версия языка видна: у скрытой нет размера */
  function mount(){ all('.stage[data-plane]').forEach(function(st){
    if(st.__on || st.offsetParent === null || !window.RochPlane) return; st.__on = true;
    var kind = st.getAttribute('data-plane'), api = window.RochPlane.mount(st, { reduced: reduced, touch: touch, only: kind === 'cover' ? 'plane' : '', scrub: kind === 'read', lang: l });
    scenes.push(api); if(kind === 'read') side = api;
  }); }
  lang(l, false);
})();
