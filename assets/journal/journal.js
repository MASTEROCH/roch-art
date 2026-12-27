/* ROCH Journal: язык (общий с главной ключ roch_lang, ?lang=en главнее), полоса чтения и сцена с самолётом. ES5, без библиотек */
(function(){
  'use strict';
  var D = document, H = D.documentElement, l = 'ru', all = function(s){ return Array.prototype.slice.call(D.querySelectorAll(s)); };
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, touch = 'ontouchstart' in window, wide = window.matchMedia && matchMedia('(min-width:1024px)').matches;
  try{ l = localStorage.getItem('roch_lang') === 'en' ? 'en' : 'ru'; }catch(e){}
  try{ var q = new URLSearchParams(location.search).get('lang'); if(q === 'en' || q === 'ru') l = q; }catch(e){}
  var scenes = [];
  function lang(x, user){
    l = x; H.lang = x;
    if(user) try{ localStorage.setItem('roch_lang', x); }catch(e){}
    all('[data-lang]').forEach(function(m){ m.hidden = m.getAttribute('data-lang') !== x; });
    all('.lt button').forEach(function(b){ var on = b.getAttribute('data-l') === x; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    D.title = H.getAttribute('data-title-' + x) || D.title;
    all('a[data-keep]').forEach(function(a){ a.href = a.getAttribute('data-keep') + (x === 'en' ? (a.getAttribute('data-keep').indexOf('?') < 0 ? '?lang=en' : '&lang=en') + (a.getAttribute('data-hash') || '') : (a.getAttribute('data-hash') || '')); });
    mount();
    scenes.forEach(function(s){ s.label(x === 'en' ? 'Launch' : 'Запустить'); });
    read();
  }
  all('.lt button').forEach(function(b){ b.addEventListener('click', function(){ lang(b.getAttribute('data-l'), true); }); });
  var rd = D.querySelector('.rd'), side = null, tick = false;
  /* чтение ведёт сцену сбоку: вразброс → самолёт к трети → покраска → полёт → экран приложения к последним словам */
  var MAP = [[0, .2], [.06, .8], [.32, 2.7], [.7, 7.1], [.8, 8.7], [.95, 11.2], [1, 12.4]];
  function at(p){ for(var i = 1; i < MAP.length; i++) if(p <= MAP[i][0]){ var a = MAP[i - 1], b = MAP[i]; return a[1] + (b[1] - a[1]) * (p - a[0]) / (b[0] - a[0]); } return 12.4; }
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
    var kind = st.getAttribute('data-plane'), api = window.RochPlane.mount(st, { reduced: reduced, touch: touch, only: kind === 'cover' ? 'plane' : '', scrub: kind === 'read', label: l === 'en' ? 'Launch' : 'Запустить' });
    scenes.push(api); if(kind === 'read') side = api;
  }); }
  lang(l, false);
})();
