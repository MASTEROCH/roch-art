/* ROCH · новогодняя цена прототипа на страницах оплаты, условий и примеров. Числа и дата — те же, что в #rochOffers → ny (сверяет docs/catalog/check.mjs).
   В разметке стоит обычная цена: без JS и после 13 января 2027 страница её и показывает. До полуночи 14 января по часам посетителя скрипт меняет суммы и открывает пояснения [data-ny]. */
(function(){
  'use strict';
  var NY = { sum: 1200, was: 1500, review: 490, till: [2027, 1, 13] }, END = new Date(NY.till[0], NY.till[1] - 1, NY.till[2] + 1).getTime(), done = [], t = 0;
  if(Date.now() >= END) return;
  function pair(a, b){ return [new RegExp('\\$' + String(a).replace(/(\d)(?=\d{3}$)/, '$1([\\s\\u00a0\\u202f,]?)') + '(?!\\d)', 'g'), b]; }
  var MAP = [pair(NY.was, NY.sum), pair(NY.was / 2, NY.sum / 2), pair(NY.was - NY.review, NY.sum - NY.review), pair((NY.was - NY.review) / 2, (NY.sum - NY.review) / 2)];
  function fix(v){ MAP.forEach(function(m){ v = v.replace(m[0], function(x, sep){ return '$' + (m[1] > 999 ? String(m[1]).replace(/(\d)(?=\d{3}$)/, '$1' + (typeof sep === 'string' ? sep : '')) : m[1]); }); }); return v; }
  function swap(){
    if(Date.now() >= END) return;
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, v;
    while((n = w.nextNode())){ if(n.data.indexOf('$') < 0 || /^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) continue; v = fix(n.data); if(v !== n.data){ done.push([n, 'data', n.data, v]); n.data = v; } }
    [].forEach.call(document.querySelectorAll('[data-tgmsg]'), function(e){ var a = e.getAttribute('data-tgmsg'), b = fix(a); if(a !== b){ done.push([e, 'data-tgmsg', a, b]); e.setAttribute('data-tgmsg', b); } });
    [].forEach.call(document.querySelectorAll('input[type=radio][value="' + NY.was / 2 + '"]'), function(e){ done.push([e, 'value', e.value, String(NY.sum / 2)]); e.value = NY.sum / 2; });
    [].forEach.call(document.querySelectorAll('[data-ny]'), function(e){ e.hidden = false; });
  }
  /* полночь: открытая страница сама возвращает обычные суммы */
  function back(){
    done.splice(0).reverse().forEach(function(d){ if(d[1] === 'data-tgmsg'){ if(d[0].getAttribute(d[1]) === d[3]) d[0].setAttribute(d[1], d[2]); } else if(d[0][d[1]] === d[3]) d[0][d[1]] = d[2]; });
    [].forEach.call(document.querySelectorAll('[data-ny]'), function(e){ e.hidden = true; }); document.dispatchEvent(new Event('ny-off'));
  }
  function tick(){ clearTimeout(t); if(Date.now() >= END){ document.removeEventListener('visibilitychange', tick); back(); return; } t = setTimeout(tick, Math.min(END - Date.now() + 50, 36e5)); }
  swap(); tick(); document.addEventListener('visibilitychange', tick);
  /* переключатель языка переписывает тексты — суммы ставим заново */
  document.addEventListener('click', function(){ setTimeout(swap, 0); setTimeout(swap, 420); });
})();
