/* roch-art.com, «Своя идея». Слой поверх сайта: записка, на которой пишут, и телефон, который можно нажимать.
   Сами экраны ниш — в mine-app.js, он грузится первым */
(function(){
  'use strict';
  var M = window.RochMine; if(!M) return;
  var d = null, L = null, step = '', text = '', name = '', pushed = false, opener = null, p = 0, from = null, used = false, busy = 0;
  var T = {
    q: ['Впишите свою идею', 'Type your own idea'], ph: ['Ваше дело в\u00a0двух\u00a0словах', 'Your business in\u00a0two\u00a0words'], go: ['Показать в телефоне', 'Show it on a phone'],
    safe: ['Текст останется на этой странице.', 'Your text stays on this page.'], empty: ['Напишите пару слов или выберите пример.', 'Write a couple of words or pick an example.'],
    ex: ['Или возьмите готовую мысль', 'Or start from one of these'],
    chips: [['Кофейня у моря', 'Барбершоп', 'Цветы за час', 'Школа танцев', 'Отель у озера', 'Ремонт за день', 'Кондитерская', 'Свадебный фотограф'], ['Coffee by the sea', 'Barbershop', 'Flowers in an hour', 'Dance school', 'Lake cabin', 'Same-day repairs', 'Cake studio', 'Wedding photographer']],
    h: ['Набросок готов за\u00a05\u00a0секунд', 'Sketched in 5\u00a0seconds'], p: ['Экран я придумал заранее, название ваше. Первую версию под вашего клиента соберу за\u00a024\u00a0часа.', 'I designed the screen in advance, the name is yours. In 24\u00a0hours, I’ll build a first version around your customer.'],
    tap: ['Экран живой, нажмите кнопку', 'It’s live. Tap the button'], more: ['Другая идея', 'Another idea'], x: ['Закрыть', 'Close'], app: ['Набросок приложения', 'App sketch']
  };
  function t(k){ return T[k][d.en() ? 1 : 0]; }
  var CSS = '.mn{position:fixed;inset:0;z-index:130;display:none;overflow:hidden;font-family:var(--font);color:#fff}.mn.open{display:block}' +
    '.mn-bg{position:absolute;inset:0;opacity:0;transition:opacity var(--m-m) var(--ease);background:rgba(4,8,6,.84);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px)}.mn[data-step=write] .mn-bg,.mn[data-step=show] .mn-bg{opacity:1}' +
    /* за запиской и за телефоном стоит мир этой ниши: появляется, пока человек пишет */
    '.mn-am{position:absolute;inset:0;overflow:hidden;opacity:0;transition:opacity var(--m-m) var(--ease);pointer-events:none}.mn[data-step=write] .mn-am,.mn[data-step=show] .mn-am{opacity:1}.mn-am img{position:absolute;left:-6%;top:-6%;width:112%;height:112%;object-fit:cover;filter:blur(var(--ab,9px)) brightness(.62) saturate(1.25);opacity:0;transition:opacity var(--m-xl) var(--ease)}.mn-am img.on{opacity:1}.mn[data-step=show]{--ab:34px}' +
    '.mn-am::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(4,7,5,.62),rgba(4,7,5,.3) 34%,rgba(4,7,5,.46) 62%,rgba(4,7,5,.9))}' +
    '.mn button{font-family:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.mn-x{position:absolute;z-index:6;right:max(14px,env(safe-area-inset-right));top:calc(12px + env(safe-area-inset-top));width:44px;height:44px;border:0;border-radius:50%;background:rgba(255,255,255,.14);display:grid;place-items:center;opacity:0;transition:opacity var(--m-m)}.mn-x svg{width:18px;height:18px;stroke:#fff;stroke-width:2.4;stroke-linecap:round;fill:none}' +
    '.mn-more{position:absolute;z-index:6;left:max(14px,env(safe-area-inset-left));top:calc(12px + env(safe-area-inset-top));min-height:44px;padding:0 16px;border:0;border-radius:var(--r-full);background:rgba(255,255,255,.14);color:#fff;font-size:var(--t-m);font-weight:700;opacity:0;visibility:hidden;transition:opacity var(--m-m)}' +
    '.mn[data-step=write] .mn-x,.mn[data-step=show] .mn-x{opacity:1}.mn[data-step=show] .mn-more{opacity:1;visibility:visible}' +
    '.mn-w{position:absolute;inset:calc(66px + env(safe-area-inset-top)) 0 calc(22px + env(safe-area-inset-bottom));margin:0;display:flex;flex-direction:column;justify-content:space-between;gap:16px;visibility:hidden}.mn[data-step=write] .mn-w{visibility:visible}.mn[data-step=fly] .mn-note{visibility:visible}.mn.dir .mn-w,.mn.dir .mn-note{visibility:hidden!important}' +
    '.mn-a{flex:none;width:min(352px,calc(100vw - 40px));margin:0 auto}.mn-a label{display:block;margin-bottom:26px;text-align:center;font-size:clamp(25px,7.6vw,31px);font-weight:800;letter-spacing:var(--tr-num);line-height:var(--lh-d);text-wrap:balance}' +
    '.mn-note{position:relative;padding:32px 22px 24px;border-radius:var(--r-line) var(--r-line) var(--r-line) var(--r-line);color:#1c2b45;transform:rotate(-1.4deg);transform-origin:50% 50%;background:radial-gradient(120% 90% at 18% 0,rgba(255,255,255,.75),transparent 60%),linear-gradient(172deg,#fdfaf0,#f4edd9 62%,#e6dabb);box-shadow:0 1px 0 rgba(255,255,255,.6) inset,0 34px 60px -18px rgba(0,0,0,.8),0 6px 14px rgba(0,0,0,.3)}' +
    '.mn-note::before{content:"";position:absolute;left:50%;top:-14px;width:112px;height:30px;margin-left:-56px;transform:rotate(1.8deg);background:linear-gradient(90deg,rgba(255,255,255,.22),transparent 7% 93%,rgba(255,255,255,.22)),rgba(205,247,72,.88);box-shadow:0 2px 5px rgba(0,0,0,.16)}' +
    '.mn-note textarea{display:block;box-sizing:border-box;width:100%;height:92px;margin:0;padding:0;border:0;outline:0;resize:none;overflow:hidden;background:none;border-radius:0;color:#1c2b45;caret-color:#5c8a00;text-align:center;font:700 42px/46px RochHand,"Segoe Print",cursive;letter-spacing:0}.mn-note textarea::placeholder{color:#1c2b45;opacity:.34}' +
    '.mn-go{position:relative;display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:58px;margin-top:24px;padding:0 16px;border:0;border-radius:var(--r-full);background:var(--lime);color:var(--ink);font-size:var(--t-l);font-weight:800;letter-spacing:var(--tr-h);box-shadow:0 16px 34px -12px rgba(170,225,30,.5),inset 0 1px 0 rgba(255,255,255,.7)}.mn-go:active{transform:scale(.98)}' +
    '.mn-go:focus-visible,.mn-ch:focus-visible,.mn-x:focus-visible,.mn-more:focus-visible{outline:2px solid var(--lime);outline-offset:3px}' +
    '.mn-h{margin:12px 0 0;text-align:center;font-size:var(--t-s);font-weight:500;line-height:var(--lh-m);color:rgba(255,255,255,.66)}.mn-h.er{color:#FFD66B}' +
    '.mn-b{flex:0 1 268px;min-height:112px;display:flex;flex-direction:column}.mn-ex{flex:none;margin:0 20px 12px;font-size:var(--t-m);font-weight:700;letter-spacing:var(--tr-h);line-height:var(--lh-h)}' +
    '.mn-chs{flex:1;min-height:0;display:flex;gap:10px;padding:0 20px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x proximity;scroll-padding:0 20px;overscroll-behavior-x:contain;scrollbar-width:none}.mn-chs::-webkit-scrollbar{display:none}' +
    '.mn-ch{position:relative;flex:none;height:100%;aspect-ratio:390/844;min-width:112px;padding:0;border:0;border-radius:var(--r-m);overflow:hidden;background:#1a1613;scroll-snap-align:start;transition:transform var(--m-m) var(--spring)}.mn-ch img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 0}' +
    '.mn-ch::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.22)}.mn-ch:active{transform:scale(.97)}' +
    '.mn[data-step=write] .mn-a label{animation:mnUp .5s var(--ease) both}.mn[data-step=write] .mn-note{animation:mnNote .55s var(--spring) .04s both}.mn[data-step=write] .mn-go,.mn[data-step=write] .mn-h{animation:mnUp .5s var(--ease) .12s both}.mn[data-step=write] .mn-ex{animation:mnUp .5s var(--ease) .16s both}.mn[data-step=write] .mn-ch{animation:mnIn .6s var(--ease) both;animation-delay:calc(.18s + var(--i)*.05s)}' +
    '@keyframes mnNote{from{opacity:0;transform:translateY(26px) rotate(-7deg) scale(.9)}}@keyframes mnUp{from{opacity:0;transform:translateY(14px)}}@keyframes mnIn{from{opacity:0;transform:translateX(44px)}}' +
    '.mn-note.no{animation:mnNo .4s!important}@keyframes mnNo{20%,60%{transform:translateX(-7px) rotate(-1.4deg)}40%,80%{transform:translateX(7px) rotate(-1.4deg)}}' +
    '.mn-r{position:absolute;inset:0;visibility:hidden;pointer-events:none}.mn[data-step=show] .mn-r{visibility:visible;pointer-events:auto}' +
    /* корпус: чёрная рамка экрана, титановый обод с бликом, кнопки по бокам */
    '.mn-ph{--b:calc(var(--pw)*.026);--rm:calc(var(--pw)*.038);position:absolute;left:0;top:0;aspect-ratio:390/844;width:var(--pw);border-radius:calc(var(--pw)*.135);background:#050605;will-change:transform;box-shadow:0 0 110px -30px color-mix(in srgb,var(--gc) 55%,transparent),0 60px 90px -26px rgba(0,0,0,.95)}.mn-ph > span{position:absolute;inset:0;overflow:hidden;border-radius:inherit}' +
    '.mn-ph::before{content:"";position:absolute;z-index:-1;inset:calc(var(--rm)*-1);border-radius:calc(var(--pw)*.135 + var(--rm));background:conic-gradient(from 210deg,#8d8a84,#3b3a38 9%,#d9d5cd 19%,#6d6a65 27%,#2e2d2c 44%,#a7a39b 56%,#efebe3 65%,#5d5a56 76%,#33322f 88%,#8d8a84)}.mn-ph::after{content:"";position:absolute;z-index:-1;inset:calc(var(--b)*-1);border-radius:calc(var(--pw)*.135 + var(--b));background:#040504;box-shadow:0 0 0 1px rgba(0,0,0,.7)}' +
    '.mn-ph > i{position:absolute;z-index:-2;width:calc(var(--pw)*.012);border-radius:var(--r-line);background:linear-gradient(90deg,#77746e,#c9c5bd,#55524e);left:calc(var(--rm)*-1 - var(--pw)*.009)}.mn-ph > i:nth-of-type(1){top:17%;height:4%}.mn-ph > i:nth-of-type(2){top:24%;height:7.2%}.mn-ph > i:nth-of-type(3){top:33%;height:7.2%}.mn-ph > i:nth-of-type(4){left:auto;right:calc(var(--rm)*-1 - var(--pw)*.009);top:27%;height:11.5%}' +
    '.mn-t{position:absolute;left:20px;right:20px;bottom:calc(16px + env(safe-area-inset-bottom));text-align:center}.mn-t > *{opacity:0;transform:translateY(16px);transition:opacity var(--m-l) var(--ease),transform var(--m-l) var(--ease)}.mn-r.in .mn-t > *{opacity:1;transform:none}.mn-r.in .mn-t > :nth-child(2){transition-delay:.08s}.mn-r.in .mn-t > :nth-child(3){transition-delay:.16s}.mn-r.in .mn-t > :nth-child(4){transition-delay:.24s}' +
    '.mn-t h3{margin:0;font-size:clamp(20px,6vw,25px);font-weight:800;line-height:var(--lh-d);letter-spacing:var(--tr-d);color:#fff}.mn-t p{margin:6px auto 0;max-width:340px;font-size:var(--t-m);font-weight:500;line-height:var(--lh-t);color:rgba(255,255,255,.84)}.mn-t .btn{margin-top:12px;min-height:56px}.mn-t h3:focus{outline:none}@media (max-width:359.98px){.mn-t .btn{padding-left:16px;padding-right:16px;font-size:var(--t-m)}}.mn-t .mn-tap{display:none}' +
    '.mn.side .mn-t{right:auto;bottom:auto;text-align:left}.mn.side .mn-t p{margin-left:0;max-width:none}.mn.side .mn-t h3{font-size:clamp(24px,3.7vw,54px);line-height:var(--lh-d)}.mn.side .mn-t p{margin-top:clamp(8px,1.4vw,18px);font-size:clamp(14px,1.35vw,18px);line-height:var(--lh-t)}.mn.side .mn-t .btn{margin-top:clamp(12px,2vw,26px)}' +
    '@media (min-width:900px) and (min-height:481px){.mn-w{top:clamp(40px,9vh,110px);bottom:clamp(28px,6vh,64px);justify-content:space-evenly}.mn-a{width:460px}.mn-a label{margin:0 -200px 34px;font-size:var(--h3)}.mn-note{padding:38px 32px 28px}.mn-note textarea{height:104px;font-size:var(--d-s);line-height:52px}.mn-go{min-height:62px;margin-top:28px;font-size:var(--t-l)}.mn-b{flex:0 1 330px;width:min(1180px,calc(100vw - 80px));margin:0 auto}.mn-ex{margin:0 0 14px;text-align:center;font-size:var(--t-l)}.mn-chs{padding:6px 0 0;overflow:visible;gap:12px}.mn-ch{min-width:0}.mn-chs{justify-content:center}' +
      '.mn.side .mn-t .mn-tap{display:block;margin-top:14px;font-size:var(--t-m);color:rgba(255,255,255,.62)}.mn-x{right:26px;top:24px}.mn-more{left:26px;top:24px}}@media (min-width:900px) and (max-width:1099.98px){.mn-ch:nth-child(n+7){display:none}}' +
    '@media (min-width:600px) and (max-width:899.98px) and (min-height:760px){.mn-w{justify-content:center;gap:clamp(40px,7vh,96px)}.mn-a{width:460px}.mn-a label{font-size:var(--t-4xl);margin-bottom:34px}.mn-b{flex-basis:340px}.mn-ex{margin-left:32px;font-size:var(--t-l)}.mn-chs{padding:0 32px;scroll-padding:0 32px;gap:12px}.mn-t .btn{width:min(420px,100%);margin-left:auto;margin-right:auto}.mn-t h3{font-size:var(--t-4xl)}.mn-t p{font-size:var(--t-l);max-width:440px}}' +
    '@media (hover:hover){.mn-ch:hover{transform:translateY(-8px) scale(1.03)}.mn-x:hover,.mn-more:hover{background:rgba(255,255,255,.24)}}' +
    '@media (max-height:700px) and (min-height:481px){.mn-w{top:calc(58px + env(safe-area-inset-top));bottom:16px;gap:12px}.mn-a label{margin-bottom:22px}.mn-note{padding:26px 20px 16px}.mn-go{margin-top:18px;min-height:54px}.mn-h{margin-top:8px}}' +
    '@media (max-height:480px){.mn-w{inset:16px 0 14px 24px;flex-direction:row;align-items:center;gap:24px}.mn-a{flex:0 1 330px;width:auto;margin:0}.mn-a label{margin-bottom:20px;font-size:var(--t-xl)}.mn-note{padding:22px 18px 12px}.mn-note textarea{height:80px;font-size:var(--t-4xl);line-height:40px}.mn-go{min-height:48px;margin-top:14px;font-size:var(--t-l)}.mn-h{margin-top:8px}.mn-b{flex:1 1 0;min-width:0;height:min(100%,250px)}.mn-ex{margin:0 0 8px}.mn-chs{padding:0 72px 0 0;scroll-padding:0}}' +
    '@media (prefers-reduced-motion:reduce){.mn *,.mn{animation:none!important;transition:none!important}}';
  function mk(html){ var e = document.createElement('div'); e.innerHTML = html; return e.firstChild; }
  function q(s){ return L.querySelector(s); }
  function make(){
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    L = mk('<div class="mn" id="mine" role="dialog" aria-modal="true" data-noi18n><i class="mn-bg" aria-hidden="true"></i><i class="mn-am" aria-hidden="true"></i><button type="button" class="mn-more"></button><button type="button" class="mn-x"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button>' +
      '<form class="mn-w" novalidate><div class="mn-a"><label for="mnI"></label><div class="mn-note"><textarea id="mnI" rows="2" maxlength="60" enterkeyhint="go" autocomplete="off" spellcheck="false" aria-describedby="mnH"></textarea></div><button type="submit" class="mn-go"><span></span><span aria-hidden="true">→</span></button><p class="mn-h" id="mnH" role="status"></p></div><div class="mn-b"><p class="mn-ex"></p><div class="mn-chs"></div></div></form>' +
      '<div class="mn-r"><div class="mn-ph" role="group"><i></i><i></i><i></i><i></i><span></span></div><div class="mn-t"><h3 id="mnR" tabindex="-1"></h3><p></p><a class="btn offer-cta" target="_blank" rel="noopener"><span class="oc-txt"></span><span class="oc-arr">→</span></a><p class="mn-tap"></p></div></div></div>');
    document.body.appendChild(L);
    q('.mn-x').addEventListener('click', function(){ close(); });
    q('.mn-bg').addEventListener('click', function(){ if(step === 'write' && !q('textarea').value.trim()) close(); });
    q('.mn-more').addEventListener('click', function(){ back(function(){ write(true); }); });
    q('.mn-w').addEventListener('submit', function(e){ e.preventDefault(); send(q('textarea').value, 'own'); });
    q('textarea').addEventListener('keydown', function(e){ if(e.key === 'Enter' && !e.isComposing){ e.preventDefault(); send(this.value, 'own'); } });
    q('textarea').addEventListener('input', function(){ if(/\n/.test(this.value)) this.value = this.value.replace(/\n+/g, ' '); hint(false); fitText(); world(this.value); });
    q('.mn-t a').addEventListener('click', function(e){ if(e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); var n = name; drop(); pushed = false; d.ask(n); });
    window.addEventListener('popstate', function(){ if(step){ pushed = false; close(true); } });
    window.addEventListener('resize', function(){ if(step === 'show') place(); });
    document.addEventListener('keydown', function(e){
      if(!step) return;
      if(e.key === 'Escape'){ e.preventDefault(); close(); return; }
      if(e.key !== 'Tab') return;
      var f = Array.prototype.filter.call(L.querySelectorAll('button,textarea,a'), function(x){ return x.tabIndex >= 0 && getComputedStyle(x).visibility === 'visible' && x.offsetWidth; }), a = document.activeElement, i = f.indexOf(a);
      if(!f.length){ e.preventDefault(); return; }
      if(e.shiftKey ? i <= 0 : i === f.length - 1 || !L.contains(a)){ e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
    });
  }
  function hint(er){ var h = q('.mn-h'); h.textContent = t(er ? 'empty' : 'safe'); h.classList.toggle('er', !!er); }
  /* длинная мысль пишется мельче, чтобы остаться на двух строках */
  function fitText(){
    var a = q('textarea'), v = a.value; a.style.cssText = ''; var c = getComputedStyle(a), lh = parseFloat(c.lineHeight), z = parseFloat(c.fontSize), full = a.clientHeight, one = z * .8, x;
    if(!v) a.value = a.placeholder;
    /* одна строка пишется крупнее и стоит посередине листа */
    a.style.height = '10px'; a.style.lineHeight = lh + 'px';
    for(x = Math.round(z * 1.36); x >= one; x -= 2){ a.style.fontSize = x + 'px'; if(a.scrollHeight < lh * 1.5) break; }
    if(x >= one){ a.style.height = full + 'px'; a.style.lineHeight = lh * 1.2 + 'px'; a.style.paddingTop = (full - lh * 1.2) / 2 + 'px'; }
    else { a.style.height = full + 'px'; a.style.fontSize = ''; for(x = z; x > 20 && a.scrollHeight > full + 2; x -= 2) a.style.fontSize = (x - 2) + 'px'; if(x === z) a.style.fontSize = ''; }
    if(!v) a.value = '';
  }
  /* мир ниши за запиской: узнали дело по словам — за бумагой проступает его место, и кадры экрана уже едут */
  var am = '';
  function world(v, any){
    var n = v ? M.title(v) : '', k = n ? M.find(n) : ''; if(k === 'gen' && !any) k = ''; if(k === am) return; am = k;
    var b = q('.mn-am'), old = b.children, i; for(i = 0; i < old.length; i++) old[i].classList.remove('on');
    setTimeout(function(){ for(var j = b.children.length - 1; j >= 0; j--) if(!b.children[j].classList.contains('on') && b.children[j].getAttribute('data-k') !== am) b.removeChild(b.children[j]); }, 900);
    if(!k) return; M.pre(k); var g = b.querySelector('[data-k="' + k + '"]');
    if(!g){ g = document.createElement('img'); g.alt = ''; g.setAttribute('data-k', k); b.appendChild(g); g.onload = function(){ void g.offsetWidth; if(am === k) g.classList.add('on'); }; g.src = M.amb(k); } else g.classList.add('on');
  }
  function words(){
    q('.mn-a label').textContent = t('q'); q('textarea').placeholder = t('ph'); q('.mn-go span').textContent = t('go'); q('.mn-more').textContent = t('more'); q('.mn-x').setAttribute('aria-label', t('x'));
    q('.mn-t h3').textContent = t('h'); q('.mn-t p').textContent = t('p'); q('.mn-tap').textContent = t('tap'); q('.mn-ph').setAttribute('aria-label', t('app')); q('.mn-t .oc-txt').textContent = d.cta();
    q('.mn-ex').textContent = t('ex'); var b = q('.mn-chs'), at = b.scrollLeft; b.textContent = '';
    t('chips').forEach(function(s, i){ var c = document.createElement('button'), g = document.createElement('img'); c.type = 'button'; c.className = 'mn-ch'; c.style.setProperty('--i', i); g.alt = ''; g.draggable = false; g.src = M.url('chip-' + M.find(s) + (d.en() ? '-en' : '-ru')); c.setAttribute('aria-label', s); c.appendChild(g); c.addEventListener('click', function(){ pickChip(s); }); b.appendChild(c); });
    b.scrollLeft = at;
  }
  function set(s){ step = s; L.setAttribute('data-step', s); }
  function enter(){
    if(!L) make(); words();
    if(!step){
      opener = document.activeElement; L.classList.add('open'); d.lock(true); d.scene.pause(true); void L.offsetWidth;
      if(!pushed) try{ history.pushState({ mine: 1 }, '', location.href); pushed = true; }catch(e){}
    }
  }
  function write(keep){
    enter(); L.setAttribute('aria-labelledby', ''); L.setAttribute('aria-label', t('q')); L.classList.remove('side', 'dir'); set('write'); hint(false); busy = 0;
    var a = q('textarea'); a.value = keep ? text : ''; q('.mn-note').style.cssText = ''; fitText(); world(a.value); if(document.fonts && document.fonts.load) document.fonts.load('700 42px RochHand', t('ph')).then(function(){ if(step === 'write') fitText(); }, function(){});
    /* на телефоне клавиатура закрыла бы карточки: там записка ждёт касания */
    a.onfocus = keep ? function(){ a.onfocus = null; a.select(); } : null;
    if(!window.matchMedia || matchMedia('(hover:hover)').matches) a.focus({ preventScroll: true }); else q('.mn-go').focus({ preventScroll: true });
    d.track('mine-open');
  }
  /* пример печатается сам: видно, что записка — это поле */
  function pickChip(s){
    if(busy) return; busy = 1; var a = q('textarea'), i = 0; a.value = ''; hint(false); world(s);
    if(d.reduced){ a.value = s; send(s, 'chip'); return; }
    (function type(){ if(step !== 'write') return; a.value = s.slice(0, ++i); fitText(); if(i < s.length) setTimeout(type, 26); else setTimeout(function(){ if(step === 'write') send(s, 'chip'); }, 220); })();
  }
  function send(v, how){
    if(step !== 'write') return; var n = M.title(v);
    if(!n){ busy = 0; hint(true); var w = q('.mn-note'); w.classList.remove('no'); void w.offsetWidth; w.classList.add('no'); q('textarea').focus(); return; }
    text = v.trim(); name = n; used = false; q('textarea').blur(); d.track('mine-' + how + ':' + M.find(n)); /* в счётчик уходит только ниша, не текст */
    if(window.pageYOffset) window.scrollTo(0, 0); d.scene.clear();
    var item = { c: M.glow(n), w: name };
    if(d.reduced){ set('fly'); d.scene.play(item, .8, land); return; }
    /* записка со стола уменьшается ровно до той, что висит у затылка */
    var e = q('.mn-note'), a = e.getBoundingClientRect(), b = d.scene.note();
    set('fly'); e.style.animation = 'none';
    d.tween(430, function(k){ return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }, function(k){
      var s = 1 + (b.width / a.width - 1) * k; e.style.transform = 'translate(' + ((b.left + b.width / 2 - a.left - a.width / 2) * k).toFixed(1) + 'px,' + ((b.top + b.height / 2 - a.top - a.height / 2) * k).toFixed(1) + 'px) rotate(' + (-1.4 - 2.6 * k).toFixed(2) + 'deg) scale(' + s.toFixed(3) + ')'; e.style.opacity = k > .82 ? ((1 - k) / .18).toFixed(2) : 1;
    }, function(){ if(step !== 'fly') return; e.style.cssText = 'visibility:hidden'; });
    setTimeout(function(){ if(step === 'fly') d.scene.play(item, .86, land); }, 380);
  }
  /* с первого экрана: полоса уже написана, поэтому сразу в голову и в телефон */
  M.run = function(v, how){
    if(step) return true; var n = M.title(v); if(!n) return false;
    text = v.trim(); name = n; used = false; d.track('mine-' + how + ':' + M.find(n)); /* в счётчик уходит только ниша, не текст */
    enter(); L.classList.remove('side'); L.classList.add('dir'); set('fly'); if(window.pageYOffset) window.scrollTo(0, 0);
    d.scene.clear(); d.scene.play({ c: M.glow(n), w: n }, 0, land); return true;
  };
  /* пример со сцены открывается сразу большим */
  M.pick = function(v){ if(step) return; text = name = M.title(v); used = false; d.track('mine-open:' + M.find(name)); show(); };
  function place(){
    var vw = window.innerWidth, vh = window.innerHeight, side = vw >= 900 || (vw > vh && vh < 620), t0 = q('.mn-t'), e = q('.mn-ph'), pw, ph, x, y;
    L.classList.toggle('side', side);
    if(side){
      var tw = Math.min(500, vw * .4), gap = Math.min(110, vw * .07); ph = Math.min(vh - (vh < 620 ? 40 : 96), 780); pw = ph / 2.164; x = (vw - tw - gap - pw) / 2 + tw + gap; y = (vh - ph) / 2;
      t0.style.width = tw + 'px'; t0.style.left = (x - gap - tw) + 'px'; t0.style.top = Math.max(64, (vh - t0.offsetHeight) / 2) + 'px';
    } else {
      t0.style.cssText = ''; var top = 66, room = vh - top - t0.offsetHeight - 16 - 20; ph = Math.min(room, vw * .7 * 2.164, 680); pw = ph / 2.164; x = (vw - pw) / 2; y = top + (room - ph) / 2;
    }
    e.style.left = x.toFixed(1) + 'px'; e.style.top = y.toFixed(1) + 'px'; L.style.setProperty('--pw', pw.toFixed(1) + 'px'); L.style.setProperty('--k', (pw / 390).toFixed(4));
    L.style.setProperty('--gx', (x + pw / 2).toFixed(0) + 'px'); L.style.setProperty('--gy', (y + ph / 2).toFixed(0) + 'px');
    from = { x: x + pw / 2, y: y + ph / 2, w: pw };
  }
  function pose(k){
    p = k; var r = d.scene.phone(), e = q('.mn-ph'), i = 1 - k;
    e.style.transform = 'perspective(1400px) translate3d(' + ((r.left + r.width / 2 - from.x) * i).toFixed(1) + 'px,' + ((r.top + r.height / 2 - from.y) * i).toFixed(1) + 'px,0) rotateY(' + (-12 * i).toFixed(2) + 'deg) rotateZ(' + (2.4 * i).toFixed(2) + 'deg) scale(' + (1 + (r.width / from.w - 1) * i).toFixed(4) + ')';
  }
  function land(){ if(step === 'fly') show(true); }
  function show(fresh){
    enter(); L.removeAttribute('aria-label'); L.setAttribute('aria-labelledby', 'mnR'); L.style.setProperty('--gc', M.glow(name));
    var s = q('.mn-ph > span'), scr = M.screen(name, d.en(), true, function(w){ if(!used){ used = true; d.track('mine-tap'); } if(w === 'go') M.hit(q('.mn-ph'), scr.key, { wide: 330 }); }), start; s.textContent = ''; s.appendChild(scr);
    q('.mn-r').classList.remove('in'); place(); pose(0); if(fresh) start = M.sketch(s, scr, q('.mn-ph')); world(name, true); set('show'); d.scene.away(true);
    var done = function(){ if(step !== 'show') return; if(start) start(); else scr.play(); };
    setTimeout(function(){ if(step === 'show'){ q('.mn-r').classList.add('in'); q('.mn-t h3').focus({ preventScroll: true }); } }, d.reduced ? 0 : start ? 3500 : 420);
    if(d.reduced){ pose(1); done(); } else if(start){ setTimeout(done, 360); d.spring(0, 120, 17, pose).to(1); } else d.spring(0, 120, 17, pose).to(1, done);
  }
  /* телефон возвращается на своё место рядом с Романом */
  function back(then){
    if(step !== 'show'){ if(then) then(); return; }
    q('.mn-r').classList.remove('in'); var p0 = p;
    if(d.reduced){ d.scene.away(false); set('fly'); if(then) then(); return; }
    d.tween(340, function(k){ return k * k * (3 - 2 * k); }, function(k){ pose(p0 * (1 - k)); }, function(){ d.scene.away(false); set('fly'); if(then) then(); });
    q('.mn-bg').style.opacity = 0; setTimeout(function(){ q('.mn-bg').style.opacity = ''; }, 420);
  }
  function drop(){ q('.mn-ph > span').textContent = ''; d.scene.away(false); step = ''; L.setAttribute('data-step', ''); L.classList.remove('open'); d.lock(false); }
  function close(viaHistory){
    if(!step || step === 'bye') return; var was = step;
    var end = function(){ drop(); d.scene.pause(false); if(!viaHistory && pushed){ pushed = false; history.back(); } if(opener && opener.focus && document.contains(opener)) opener.focus({ preventScroll: true }); opener = null; };
    if(was === 'show') back(end); else { set('bye'); setTimeout(end, d.reduced ? 0 : 260); }
  }
  M.init = function(deps){ d = deps; };
  M.open = function(){ write(!!name); };
  M.show = function(){ if(name && !step) show(); };
  M.name = function(){ return name; };
})();
