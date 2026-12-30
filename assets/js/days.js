/* ROCH · «Три дня»: прокрутка ведёт одну идею от записки до готового пути клиента.
   Записка → четыре наброска со стрелками (вход, выбор, заказ, готово) → главный лист разлетается на слои и складывается в телефон → правка → тот же путь в цвете.
   Экраны — из mine-app.js: своя идея посетителя, если он её написал, иначе пример. Двигаются только transform, opacity и clip-path. */
(function(){
  'use strict';
  var root = document.getElementById('days'), html = document.documentElement; if(!root) return;
  var M, d, en, text = '', key = '', own = false, G = {}, S = [], X = [], A = [], P = -1, T = 0, on = false, built = '', live = null, st = {}, wide = true, W0 = 0, H0 = 0, cx = 0, cy = 0, slot = [], row = false, lastMin = -1, act = -1;
  var CAP = [
    [['Сегодня', 'Today'], ['Вы пишете пару слов', 'You write a couple of words'], ['Или наговариваете голосовое. Отвечу, с\u00a0чего начнём, и\u00a0пришлю счёт. Часы пойдут с\u00a0предоплаты.', 'Or send a voice note. I’ll reply with where we start and send the invoice. The clock starts with your prepayment.']],
    [['Первые часы', 'First hours'], ['Я рисую путь клиента', 'I map the customer journey'], ['Что он увидит первым, что выберет, где нажмёт и\u00a0что получит.', 'What they see first, what they choose, where they tap and what they get.']],
    [['Через 24 часа', 'In 24 hours'], ['Рисунок открывается в\u00a0телефоне', 'The drawing opens on your phone'], ['Это первая версия вашего приложения. Кнопки уже нажимаются.', 'It’s the first version of your app. The buttons already work.']],
    [['День 2', 'Day 2'], ['Вы говорите, что поправить', 'You tell me what to change'], ['Я меняю и\u00a0показываю снова.', 'I change it and show you again.']],
    [['День 3', 'Day 3'], ['Весь путь готов, ссылка у\u00a0ваших клиентов', 'The whole journey is ready, and your customers have the link'], ['Вместе со\u00a0ссылкой отдаю вопросы для клиентов и\u00a0оценку разработки.', 'With the link, you get questions for customers and a development estimate.']]
  ];
  /* пока карандаш рисует, строка говорит, что в этот миг решается: одна мысль на один лист */
  var WHY = [['Сначала решаю, кто ваш клиент и\u00a0зачем он пришёл.', 'First I decide who your customer is and why they came.'], ['Потом\u00a0решаю, что поможет ему выбрать без\u00a0вопросов.', 'Then what helps them choose without asking.'], ['Главное действие одно, и\u00a0его видно сразу.', 'There is one main action, and they see it right away.'], ['И\u00a0что он получит, чтобы захотел вернуться.', 'And what they get, so they want to come back.']];
  var STEP = [['Вход', 'Enter'], ['Выбор', 'Choose'], ['Заказ', 'Order'], ['Готово', 'Done']];

  var css = [
    '.dy-in{position:sticky;top:0;height:100vh;height:100svh;overflow:hidden;overflow:clip;color:#fff}',
    '.dy-in::before{content:"";position:absolute;left:var(--cx);top:0;bottom:0;width:calc(var(--w0)*4.4);margin-left:calc(var(--w0)*-2.2);background:radial-gradient(closest-side,var(--dc),transparent);opacity:.22;pointer-events:none}',
    '.dy-cap{position:absolute;left:var(--pad);top:50%;width:var(--cw);transform:translateY(-50%);z-index:20}',
    '.dy-clk{display:flex;flex-direction:column;gap:10px;font-weight:700;letter-spacing:var(--tr-num);line-height:1;transition:color var(--m-m)}.dy-clk b{font-size:clamp(76px,8.6vw,152px);font-weight:700;font-variant-numeric:tabular-nums}.dy-clk span{min-height:1.2em;font-size:var(--t-l);font-weight:600;letter-spacing:var(--tr-t);color:var(--text2);white-space:nowrap}.dy-clk.full,.dy-clk.day{color:var(--lime)}.dy-clk.day b{letter-spacing:var(--tr-num)}.dy-clk.now b{font-size:clamp(62px,7vw,124px);line-height:clamp(76px,8.6vw,152px)}',
    '.dy-tx{display:grid;margin-top:22px}.dy-ct{grid-area:1/1;opacity:0;transform:translateY(26px);transition:opacity var(--m-m),transform var(--m-l) var(--ease);pointer-events:none}.dy-ct.was{transform:translateY(-22px)}.dy-ct.on{opacity:1;transform:none;transition-delay:.09s}.dy-ct h3{margin:0;font-size:var(--h3);line-height:var(--lh-d);letter-spacing:var(--tr-d);font-weight:700;text-wrap:balance}.dy-ct p{margin:14px 0 0;font-size:var(--lead);line-height:var(--lh-t);color:var(--text2);max-width:22em;text-wrap:pretty}',
    '.dy-ct .dy-why{display:grid}.dy-why span{grid-area:1/1;opacity:0;transform:translateY(8px);transition:opacity var(--m-m),transform var(--m-m) var(--ease)}.dy-why span.on{opacity:1;transform:none;transition-delay:.08s}.dy-sk{text-decoration:none;position:absolute;z-index:21;right:max(28px,env(safe-area-inset-right));bottom:calc(22px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;min-height:44px;padding:0 18px;border-radius:var(--r-full);color:rgba(255,255,255,.84);font-size:var(--t-m);font-weight:600;letter-spacing:var(--tr-t);background:rgba(255,255,255,.09);box-shadow:inset 0 0 0 .75px rgba(255,255,255,.16);transition:opacity var(--m-m),visibility 0s,color var(--m-m),background var(--m-m)}.dy-sk.off{opacity:0;visibility:hidden;transition:opacity var(--m-m),visibility 0s .4s}.dy-sk:focus-visible{outline:2px solid var(--lime);outline-offset:3px}@media (hover:hover){.dy-sk:hover{color:#fff;background:rgba(255,255,255,.18)}}@media (max-width:899.98px){.dy-sk{right:auto;left:50%;transform:translateX(-50%);bottom:calc(10px + env(safe-area-inset-bottom,0px));white-space:nowrap}}',
    '.dy .dy-go{margin-top:24px;width:auto;padding-left:26px;padding-right:26px;opacity:0;visibility:hidden;transform:translateY(16px);transition:opacity var(--m-m),transform var(--m-l) var(--ease),visibility 0s .35s}.dy .dy-go.on{opacity:1;visibility:visible;transform:none;transition-delay:.12s,.12s,0s}',
    '.dy-bar{display:flex;gap:6px;margin-top:26px;width:190px}.dy-bar i{flex:1;height:3px;border-radius:var(--r-line);background:rgba(255,255,255,.18);transition:background var(--m-m)}.dy-bar i.on{background:var(--lime)}',
    '.dy-n{position:absolute;left:0;top:0;width:clamp(196px,21vw,300px);aspect-ratio:1;container-type:inline-size;background:linear-gradient(172deg,#FFFDF4,#F1EAD8);color:#25272c;border-radius:var(--r-line);box-shadow:0 40px 70px -24px rgba(0,0,0,.85),0 2px 0 rgba(255,255,255,.7) inset;display:flex;align-items:center;justify-content:center;text-align:center;will-change:transform,opacity;z-index:9}.dy-n::before{content:"";position:absolute;left:50%;top:-14px;width:38%;height:28px;margin-left:-19%;background:rgba(212,255,79,.88);transform:rotate(-2deg)}.dy-n span{font-family:RochHand,"Segoe Print",cursive;font-weight:700;line-height:.98;letter-spacing:var(--tr-h);padding:0 9%;overflow-wrap:anywhere;text-wrap:balance}.dy-n em{position:absolute;left:0;right:0;bottom:7%;font-family:RochHand,cursive;font-style:normal;font-size:8.4cqw;color:#6b6a62}',
    '.dy-ars,.dy-a{position:absolute;inset:0;pointer-events:none}.dy-ars{z-index:1}.dy-a svg{display:block}.dy-a path{fill:none;stroke:#E9E3D2;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}.dy-a path:first-child{stroke-dasharray:1}.dy-ars.lit path{stroke:var(--lime)}',
    '.dy-s{position:absolute;left:0;top:0;width:var(--w0);height:calc(var(--w0)*2.1641);will-change:transform,opacity}.dy-pp,.dy-c{position:absolute;inset:0;border-radius:calc(var(--w0)*.135);overflow:hidden}.dy-pp{background:var(--paper) radial-gradient(circle at calc(var(--w0)*.025) calc(var(--w0)*.025),rgba(60,66,84,.26) calc(var(--w0)*.003),transparent calc(var(--w0)*.0046)) 0 0/calc(var(--w0)*.05) calc(var(--w0)*.05);box-shadow:0 30px 60px -22px rgba(0,0,0,.8)}.dy-ink{position:absolute;inset:0}.dy-c{visibility:hidden;opacity:0}.dy-c .my{pointer-events:none}.dy.tap .dy-s.main .my{pointer-events:auto}.dy .my-dr{touch-action:pan-y}',
    '.dy-f{position:absolute;inset:calc(var(--w0)*-.034);border-radius:calc(var(--w0)*.168);border:calc(var(--w0)*.035) solid #0b0c0e;box-shadow:0 0 0 calc(var(--w0)*.007) #6a7078,0 46px 80px -26px rgba(0,0,0,.9);opacity:0;pointer-events:none}',
    '.dy-t{position:absolute;left:-60%;right:-60%;top:calc(100% + 13px*var(--ls));text-align:center;font-size:calc(var(--lt)*var(--ls));font-weight:600;letter-spacing:var(--tr-t);line-height:var(--lh-d);color:#fff}',
    '.dy-x{position:absolute;inset:0;perspective:1700px;perspective-origin:var(--cx) var(--cy);visibility:hidden;opacity:0;z-index:5;pointer-events:none}.dy-rig{position:absolute;left:0;top:0;width:var(--w0);height:calc(var(--w0)*2.1641);transform-style:preserve-3d;will-change:transform}.dy-l{position:absolute;inset:0;border-radius:calc(var(--w0)*.135);overflow:hidden;will-change:transform,opacity}.dy-l::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.5);opacity:var(--o,1);background:linear-gradient(140deg,rgba(255,255,255,.1),rgba(255,255,255,.02) 60%)}.dy-l.base{background:var(--paper);box-shadow:0 60px 90px -30px rgba(0,0,0,.9)}.dy-l.base::after{display:none}',
    '.dy-hold{position:absolute;opacity:0;left:-9999px;top:0;width:390px;height:844px;--k:1;visibility:hidden}',
    '.dy-b{position:absolute;left:0;top:0;z-index:14;max-width:236px;padding:12px 16px 12px;border-radius:var(--r-l);font-size:var(--t-l);line-height:var(--lh-h);font-weight:600;letter-spacing:var(--tr-h);visibility:hidden;will-change:transform,opacity;box-shadow:0 24px 44px -18px rgba(0,0,0,.8);transform-origin:0 100%}.dy-b small{display:block;font-size:var(--t-s);font-weight:600;letter-spacing:0;opacity:.62;margin-bottom:2px}.dy-b.dy-you{background:#fff;color:#111315;border-bottom-left-radius:var(--r-xs)}.dy-b.dy-me{background:var(--lime);color:#0B0C0D;border-bottom-left-radius:var(--r-xs)}',
    /* соседние экраны: цвет фона, текста и кнопки даёт ниша (.m-*) */
    '.dx-im{position:absolute;left:0;right:0;top:0;height:560px;background-size:cover;background-position:50% 40%;-webkit-mask-image:linear-gradient(#000 62%,transparent);mask-image:linear-gradient(#000 62%,transparent)}.dx-im svg{position:absolute;left:24px;top:84px;width:342px;height:396px}.my .dx-h{position:absolute;left:24px;width:342px;font-weight:700;line-height:1;letter-spacing:-.05em;text-wrap:balance;overflow-wrap:anywhere}.my .dx-p{position:absolute;left:24px;width:342px;font-size:23px;line-height:1.25;letter-spacing:-.02em;font-weight:500;opacity:.8}',
    '.dx-hi .dx-h{bottom:180px}.dx-hi .dx-p{bottom:126px}.dx-pay .dx-h{top:112px;font-size:52px}.dx-ok .dx-h{top:470px;text-align:center;font-size:62px}.dx-ok .dx-p{top:552px;text-align:center;text-wrap:balance}',
    '.dx-r{position:absolute;left:20px;right:20px;height:104px;border-radius:var(--r-l);padding:20px 22px}.dx-r::before{content:"";position:absolute;inset:0;border-radius:inherit;background:currentColor;opacity:.1}.my .dx-r small{display:block;font-size:18px;font-weight:500;opacity:.72;letter-spacing:-.01em}.my .dx-r b{display:block;margin-top:5px;font-size:26px;font-weight:700;letter-spacing:-.035em}.dx-r i{position:absolute;right:22px;top:50%}.dx-r .ar{width:13px;height:13px;margin-top:-7px;border:solid currentColor;border-width:3px 3px 0 0;transform:rotate(45deg);opacity:.6}.dx-r .sw{width:62px;height:36px;margin-top:-18px;border-radius:99px;background:var(--b,#fff)}.dx-r .sw::after{content:"";position:absolute;right:4px;top:4px;width:28px;height:28px;border-radius:50%;background:var(--bt,#111)}',
    '.dx-o{position:absolute;left:50%;top:188px;width:196px;height:196px;margin-left:-98px;border-radius:50%;background:var(--b,#fff);display:grid;place-items:center}.dx-o svg{width:108px;height:108px;fill:none;stroke:var(--bt,#111);stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}.dx-o::before,.dx-o::after{content:"";position:absolute;inset:-26px;border-radius:50%;border:2px solid var(--b,#fff);opacity:.38}.dx-o::after{inset:-56px;opacity:.16}',
    '@media (max-width:899.98px){.dy-cap{top:calc(20px + env(safe-area-inset-top,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));transform:none;left:20px;right:20px;width:auto;pointer-events:none}.dy-clk{flex-direction:row;align-items:baseline;gap:10px}.dy-clk b{font-size:clamp(46px,14.6vw,62px)}.dy-clk.now b{font-size:clamp(36px,10.8vw,46px);line-height:clamp(46px,14.6vw,62px)}.dy-clk span{font-size:var(--t-m)}.dy-tx{margin-top:12px}.dy-ct h3{font-size:clamp(22px,6.5vw,27px)}.dy-ct p{margin-top:8px;font-size:var(--t-m);line-height:var(--lh-t)}.dy .dy-go{position:absolute;left:0;right:0;bottom:0;width:100%;margin:0;min-height:54px;pointer-events:auto}.dy-bar{position:absolute;right:0;top:12px;width:84px;margin:0;gap:4px}.dy-b{max-width:none;white-space:nowrap;font-size:var(--t-l);padding:8px 16px 10px;border-radius:var(--r-m)}.dy-b.dy-me{border-radius:var(--r-m) var(--r-m) var(--r-xs) var(--r-m);transform-origin:100% 100%}.dy-n{width:min(62vw,34svh)}html.dy-cin header,html.dy-cin .cta-bar,html.dy-cin .edge-scrim.bot{transform:translateY(0);opacity:0!important;pointer-events:none!important}html.dy-cin header,html.dy-cin .cta-bar{visibility:hidden}}',
    '@media (max-width:359.98px){.dy-bar{width:60px;gap:4px}.dy-clk b{font-size:var(--t-4xl)}.dy-clk.now b{line-height:var(--t-4xl)}.dy-clk span{font-size:var(--t-xs)}}@media (min-width:600px) and (max-width:899.98px){.dy-cap{left:36px;right:36px}.dy-clk b{font-size:var(--d-l)}.dy-clk.now b{font-size:clamp(60px,12vw,76px);line-height:var(--d-l)}.dy-clk span{font-size:var(--t-l)}.dy-bar{right:0;top:42px;width:140px}.dy-tx{margin-top:16px}.dy-ct h3{font-size:var(--t-4xl)}.dy-ct p{font-size:var(--t-xl);margin-top:10px}.dy .dy-go{width:auto;right:auto;min-width:340px}.dy-b{font-size:var(--t-xl);padding:12px 20px 12px}}'
  ].join('');
  var sty = document.createElement('style'); sty.textContent = css; document.head.appendChild(sty);
  function L(a){ return a[en ? 1 : 0]; }
  function cl(v){ return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ss(a, b, v){ v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); }
  function mix(a, b, k){ return a + (b - a) * k; }
  function el(t, c, h){ var e = document.createElement(t); if(c) e.className = c; if(h !== undefined) e.innerHTML = h; return e; }
  function txt(t, c, s){ var e = el(t, c); e.textContent = s; return e; }
  function each(l, f){ Array.prototype.forEach.call(l, f); }

  /* ─── три соседних экрана того же приложения: цвета и кнопка — от ниши ─── */
  var TICK = '<svg viewBox="0 0 24 24"><path d="M5 12.600l4.700 4.700L19.500 7"/></svg>';
  function extra(kind, t, eng, k){
    var b = el('div', 'my m-' + k + ' dx dx-' + kind + (eng ? ' en' : '')), l = eng ? 1 : 0, src = M.screen(t, eng, false), bar = src.querySelector('.my-st'); if(bar) b.appendChild(bar);
    function go(s){ var g = el('span', 'my-go'), a = txt('span', 'my-ga', s); a.style.fontSize = '25px'; g.appendChild(a); b.appendChild(g); }
    if(kind === 'hi'){ var im = el('div', 'dx-im'); im.style.backgroundImage = 'url(' + M.amb(k) + ')'; b.appendChild(im);
      var h = txt('p', 'dx-h', M.glue(M.title(t))); h.style.fontSize = M.fit(M.glue(M.title(t)), 342, 150, 62, 28) + 'px'; b.appendChild(h); b.appendChild(txt('p', 'dx-p', ['Рады вас видеть', 'Good to see you'][l])); go(['Войти', 'Sign in'][l]); }
    if(kind === 'pay'){ b.appendChild(txt('p', 'dx-h', ['Всё верно?', 'All correct?'][l])); [[['Когда', 'When'], ['Сегодня, 18:30', 'Today, 6:30 pm']], [['Оплата', 'Payment'], ['Картой на месте', 'Card on site']], [['Напомнить', 'Remind me'], ['За час', 'An hour before']]].forEach(function(r, i){ var e = el('div', 'dx-r'); e.style.top = (268 + i * 116) + 'px'; e.appendChild(txt('small', '', r[0][l])); e.appendChild(txt('b', '', r[1][l])); e.appendChild(el('i', i === 2 ? 'sw' : 'ar')); b.appendChild(e); }); go(['Подтвердить', 'Confirm'][l]); }
    if(kind === 'ok'){ b.appendChild(el('div', 'dx-o', TICK)); b.appendChild(txt('p', 'dx-h', ['Готово', 'Done'][l])); b.appendChild(txt('p', 'dx-p', ['Сегодня в 18:30. Напомним за час', 'Today at 6:30 pm. We’ll remind you'][l])); go(['Позвать друга', 'Invite a friend'][l]); }
    return b;
  }
  window.RochDays = { extra: function(kind, t, eng){ M = window.RochMine; return extra(kind, t, eng, M.find(t)); } };

  /* ─── сборка ─── */
  function sheet(i, D){ var e = el('div', 'dy-s'), p = el('div', 'dy-pp'), k = el('div', 'dy-ink'); k.appendChild(D.el); p.appendChild(k); e.appendChild(p); var c = el('div', 'dy-c'); e.appendChild(c); e.appendChild(el('i', 'dy-f')); var t = txt('b', 'dy-t', L(STEP[i])); e.appendChild(t); G.in.appendChild(e); S[i] = { e: e, d: D, c: c, f: e.querySelector('.dy-f'), t: t }; }
  /* рисунок снимает размеры с настоящего экрана, поэтому тот на миг встаёт за кадром */
  function draw(scr, kind, q){ var h = el('div', 'dy-hold'); h.appendChild(scr); G.in.appendChild(h); var D = M.drawing(scr, kind, q); G.in.removeChild(h); return D; }
  /* рисунки готовятся по одному в паузах: все сразу держали бы первый экран. Прокрутили раньше — нужный делается на месте */
  var Q = [], qt = 0;
  function soon(mk, kind, q){ var o = { el: document.createTextNode(''), d: null, set: function(t){ if(t > 0) o.go(); if(o.d) o.d.set(t); }, tip: function(u){ o.go(); return o.d.tip(u); }, go: function(){ if(o.d) return; o.d = draw(mk(), kind, q); if(o.el.parentNode) o.el.parentNode.replaceChild(o.d.el, o.el); o.el = o.d.el; } }; Q.push(o.go); return o; }
  function pump(){ clearTimeout(qt); qt = setTimeout(function(){ var f = Q.shift(); if(f){ f(); pump(); } }, 70); }
  function build(){
    M = window.RochMine; d = window.RochDaysDeps || {}; en = html.lang === 'en'; own = !!M.name(); text = own ? M.name() : en ? 'Coffee by the sea' : 'Кофейня у моря'; key = M.find(text); built = text + en;
    root.textContent = ''; S = []; X = []; A = []; act = -1; lastMin = -1; st = {}; live = null;
    var stick = el('div', 'dy-in'); G = { in: stick }; root.appendChild(stick); stick.style.setProperty('--dc', M.glow(text));
    /* слова */
    var cap = el('div', 'dy-cap'); G.clk = el('div', 'dy-clk', '<b></b><span></span>'); cap.appendChild(G.clk); G.cb = G.clk.firstChild; G.cs = G.clk.lastChild;
    G.tx = el('div', 'dy-tx'); G.ct = CAP.map(function(c, i){ var b = el('div', 'dy-ct'); b.appendChild(txt('h3', '', L(c[1]))); if(i !== 1) b.appendChild(txt('p', '', L(c[2]))); else { var w = el('p', 'dy-why'); G.why = WHY.map(function(x){ var e = txt('span', '', L(x)); w.appendChild(e); return e; }); b.appendChild(w); } G.tx.appendChild(b); return b; }); cap.appendChild(G.tx);
    G.go = el('button', 'btn dy-go'); G.go.type = 'button'; G.go.appendChild(txt('span', '', d.cta ? d.cta() : L(['Заказать прототип', 'Order a prototype']))); G.go.addEventListener('click', function(){ if(d.ask) d.ask(); }); cap.appendChild(G.go);
    /* метка видна вместе с кнопкой: по ней шапка и нижняя панель уступают лайм */
    G.mk = el('i'); G.mk.style.cssText = 'position:absolute;left:50%;top:50%;width:1px;height:1px;display:none'; G.go.appendChild(G.mk); if(window.RochCta) window.RochCta(G.mk);
    G.bar = el('div', 'dy-bar', '<i></i><i></i><i></i><i></i><i></i>'); cap.appendChild(G.bar); stick.appendChild(cap);
    /* выход из сцены: кто торопится, идёт к работам одним касанием */
    G.sk = txt('a', 'dy-sk', L(['Сразу к\u00a0работам', 'Skip to the work'])); G.sk.href = '#cases'; G.sk.addEventListener('click', function(e){ var c = document.getElementById('cases'); if(!c || e.metaKey || e.ctrlKey) return; e.preventDefault(); c.scrollIntoView({ behavior: 'instant', block: 'start' }); c.tabIndex = -1; c.focus({ preventScroll: true }); if(d.way) d.way('skip'); }); stick.appendChild(G.sk);
    /* записка */
    G.note = el('div', 'dy-n'); var s = txt('span', '', text), w = Math.max.apply(null, text.split(' ').map(function(x){ return x.length; })), n = text.length; s.style.fontSize = Math.min(n <= 10 ? 25 : n <= 18 ? 21.5 : n <= 30 ? 17 : 13.5, 78 / (.43 * w)).toFixed(1) + 'cqw'; G.note.appendChild(s); if(!own) G.note.appendChild(txt('em', '', L(['например', 'for example']))); stick.appendChild(G.note);
    /* стрелки под листами */
    G.ar = el('div', 'dy-ars'); stick.appendChild(G.ar);
    var q = en ? 'en' : 'ru', main = M.screen(text, en, false);
    var px = Math.min(2, window.devicePixelRatio || 1), big0 = window.innerWidth >= 900; Q = []; var sm = px * (big0 ? .62 : .5), side = function(k){ return soon(function(){ return extra(k, text, en, key); }, k, sm); }; sheet(0, side('hi')); sheet(1, soon(function(){ return main; }, '', px * (big0 ? .85 : .7))); sheet(2, side('pay')); sheet(3, side('ok'));
    S[0].c.appendChild(extra('hi', text, en, key)); S[2].c.appendChild(extra('pay', text, en, key)); S[3].c.appendChild(extra('ok', text, en, key));
    live = M.screen(text, en, true, function(w){ if(w === 'go') M.hit(S[1].e, key, { wide: 340 }); }); S[1].c.appendChild(live); S[1].e.classList.add('main'); G.btn = live.querySelector('.my-go');
    /* слои: каждый элемент экрана — на своей высоте; фон и снимки во весь экран — нижний слой */
    G.x = el('div', 'dy-x'); var rig = el('div', 'dy-rig'); G.x.appendChild(rig); G.rig = rig; stick.appendChild(G.x);
    var src = M.screen(text, en, false), hold = el('div', 'dy-hold'); hold.appendChild(src); stick.appendChild(hold);
    var kids = [].slice.call(src.children), big = [], rest = []; kids.forEach(function(c){ if(c.classList.contains('my-st')) return; var h = c.offsetHeight || 844, w = c.offsetWidth || 390; (w > 370 && h > 400 && (c.offsetTop || 0) < 60 ? big : rest).push(c); });
    var base = el('div', 'dy-l base'), t0 = text, e0 = en, low = false; rig.appendChild(base); G.low = function(){ if(low) return; low = true; var bd = draw(M.screen(t0, e0, false), '', px * .7); bd.set(1); base.appendChild(bd.el); }; Q.push(G.low);
    function layer(list, bg){ var l = el('div', 'dy-l' + (bg ? ' bg' : '')), m = el('div', src.className); if(!bg) m.style.background = 'none'; list.forEach(function(c){ m.appendChild(c); }); l.appendChild(m); rig.appendChild(l); X.push(l); }
    layer(big, true); var g = [[], [], [], []]; rest.forEach(function(c){ g[c.classList.contains('my-go') ? 3 : c.classList.contains('my-nm') || c.querySelector('.my-nm') ? 2 : c.tagName === 'IMG' || c.querySelector('img') ? 0 : 1].push(c); }); g.forEach(function(l){ if(l.length) layer(l); }); stick.removeChild(hold);
    /* карандаш, правка, ссылка */
    G.pen = null;
    G.b1 = el('div', 'dy-b dy-you'); G.b1.appendChild(txt('small', '', L(['Вы', 'You']))); G.b1.appendChild(txt('span', '', L(['Кнопку бы покрупнее', 'Make the button bigger']))); stick.appendChild(G.b1);
    G.b2 = el('div', 'dy-b dy-me'); G.b2.appendChild(txt('small', '', 'ROCH')); G.b2.appendChild(txt('span', '', L(['Готово, смотрите', 'Done, take a look']))); stick.appendChild(G.b2);
    fit(); each(root.querySelectorAll('img'), function(m){ if(m.decode) m.decode().catch(function(){}); }); pump();
  }

  /* ─── геометрия ─── */
  function fit(){
    if(!G.in) return; var W = G.in.clientWidth, H = G.in.clientHeight; wide = W >= 900; row = false; var i;
    var pad = 0; if(wide){ pad = Math.max(40, (W - Math.min(1500, Math.max(1240, W * .78))) / 2); var pad0 = pad, ref = document.getElementById('how'), rl = ref ? ref.getBoundingClientRect().left + parseFloat(getComputedStyle(ref).paddingLeft) : 0; if(rl > pad) pad = rl; var left = pad + Math.min(W > 1600 ? 500 : 410, W * .3), rw = W - left - pad0 * .7; W0 = Math.min((H - 190) / 2.164, rw * .42, W > 1600 ? 400 : 330); cx = left + rw / 2 + 10; cy = H / 2 + 26;
      var sw = Math.min(rw * .195, W0 * .7), gap = (rw - sw * 4) / 3.7; slot = [0, 1, 2, 3].map(function(j){ return [cx + (j - 1.5) * (sw + gap), cy + (j % 2 ? 22 : -22), sw / W0, (j - 1.5) * 1.2]; }); }
    else { var top = Math.max(W < 360 ? 236 : 222, H * .285), h = H - top - 88; W0 = Math.min(h / 2.164, W * .62); cx = W / 2; cy = top + h / 2;
      var s2 = Math.min((h - 88) / 2 / 2.164, W * .3), gx = Math.min(W * .5 - s2 * .5 - 24, s2 * .84); var s4 = (W - 36 - 54) / 4; row = s4 > s2; if(row) slot = [0, 1, 2, 3].map(function(j){ return [cx + (j - 1.5) * (s4 + 18), cy - 8, s4 / W0, (j - 1.5) * .7]; }); else slot = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function(a, j){ return [cx + a[0] * gx, cy - 12 + a[1] * (s2 * 1.082 + 17), s2 / W0, a[0] * 1.4]; }); }
    H0 = W0 * 2.164; G.in.style.setProperty('--w0', W0.toFixed(1) + 'px'); G.in.style.setProperty('--cx', cx.toFixed(0) + 'px'); G.in.style.setProperty('--cy', cy.toFixed(0) + 'px'); G.in.style.setProperty('--ls', (1 / slot[0][2]).toFixed(3)); G.in.style.setProperty('--lt', wide ? '17px' : '13.5px'); if(wide){ G.in.style.setProperty('--pad', pad.toFixed(0) + 'px'); G.in.style.setProperty('--cw', Math.min(W > 1600 ? 480 : 400, W * .29).toFixed(0) + 'px'); } G.in.style.setProperty('--k', (W0 / 390).toFixed(4)); G.in.style.setProperty('--pw', W0.toFixed(1) + 'px');
    /* стрелки от листа к листу: рукой, с наконечником */
    G.ar.textContent = ''; A = []; for(i = 0; i < 3; i++){ var a = slot[i], b = slot[i + 1], w2 = W0 * a[2] / 2, h2 = H0 * a[2] / 2, p, q, m, svg = el('div', 'dy-a');
      if(row){ p = [a[0] + w2 * .25, a[1] - h2 - 6]; q = [b[0] - w2 * .3, b[1] - h2 - 7]; m = [(p[0] + q[0]) / 2, p[1] - 26]; } else if(!wide && i === 2){ p = [a[0] - w2 - 6, a[1]]; q = [b[0] + w2 + 8, b[1] + 3]; m = [(p[0] + q[0]) / 2, p[1] - 12]; } else if(wide){ /* телефоны стоят лесенкой, стрелки — на одной высоте и одной дугой: иначе та, что вверх, загибает наконечник вниз */ p = [a[0] + w2 + 9, cy + 2]; q = [b[0] - w2 - 13, cy + 3]; m = [(p[0] + q[0]) / 2 - 1, cy - (q[0] - p[0]) * .42]; } else if(i !== 1){ p = [a[0] + w2 + 7, a[1] - 6]; q = [b[0] - w2 - 10, b[1] - 2]; m = [(p[0] + q[0]) / 2, Math.min(p[1], q[1]) - 16]; } else { p = [a[0] + w2 * .72, a[1] + h2 + 4]; q = [b[0] + w2 * .7, b[1] - h2 - 9]; m = [p[0] + 5, (p[1] + q[1]) / 2]; }
      var an = Math.atan2(q[1] - m[1], q[0] - m[0]), s = wide ? Math.min(12, (q[0] - p[0]) * .3) : 8; function pt(o){ return (q[0] - Math.cos(an + o) * s).toFixed(1) + ' ' + (q[1] - Math.sin(an + o) * s).toFixed(1); }
      svg.innerHTML = '<svg width="' + W + '" height="' + H + '"><path pathLength="1" d="M' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ' Q' + m[0].toFixed(1) + ' ' + m[1].toFixed(1) + ' ' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + '"/><path class="hd" d="M' + pt(.55) + ' L' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ' L' + pt(-.55) + '"/></svg>'; G.ar.appendChild(svg); A.push([svg, svg.querySelector('path'), svg.querySelector('.hd'), p, m, q]); }
    /* карандаш один на весь путь; размер зависит от экрана */
    var pk = wide ? .62 : .44; if(!G.pen || G.pk !== pk){ if(G.pen) G.in.removeChild(G.pen.el); G.pk = pk; G.pen = M.pencil(pk); G.in.appendChild(G.pen.el); }
    P = -1; paint(T);
  }
  function put(e, x, y, s, r, o, z){ var v = o > .004; if(e.__v !== v){ e.style.visibility = v ? 'visible' : 'hidden'; if(!v) e.style.opacity = 0; e.__v = v; } if(!v) return; e.style.opacity = o.toFixed(3); e.style.transform = 'translate3d(' + (x - W0 / 2).toFixed(1) + 'px,' + (y - H0 / 2).toFixed(1) + 'px,0) rotate(' + r.toFixed(2) + 'deg) scale(' + s.toFixed(4) + ')'; if(e.__z !== z) e.style.zIndex = e.__z = z; }

  /* ─── один кадр по положению прокрутки ─── */
  var DRAW = [[.125, .182], [.2, .262], [.279, .33], [.346, .392]], ARW = [[.186, .196], [.266, .275], [.334, .342]];
  /* путь грифеля: рисует лист, ведёт стрелку к следующему, рисует его. Ответ: место на сцене и высота над бумагой */
  function tipAt(j, u){ var q = slot[j], k = W0 * q[2] / 390, t = S[j].d.tip(u), a = q[3] * Math.PI / 180, x = (t[0] - 195) * k, y = (t[1] - 422) * k; return [q[0] + x * Math.cos(a) - y * Math.sin(a), q[1] + x * Math.sin(a) + y * Math.cos(a), t[2] ? 22 : 0]; }
  function hop(a, b, k, h){ k = k * k * (3 - 2 * k); return [mix(a[0], b[0], k), mix(a[1], b[1], k), Math.sin(k * 3.14) * h]; }
  function path(p){
    var j, a, k, f = wide ? 1 : .6;
    if(p <= DRAW[0][0]){ k = 1 - cl((p - .098) / (DRAW[0][0] - .098)); k = k * k; a = tipAt(0, 0); return [a[0] + 330 * f * k, a[1] - (wide ? 230 : 40) * k, 460 * k]; }
    for(j = 0; j < 4; j++){
      if(p < DRAW[j][1]) return tipAt(j, cl((p - DRAW[j][0]) / (DRAW[j][1] - DRAW[j][0])));
      if(j === 3) break; if(p >= DRAW[j + 1][0]) continue; var w = ARW[j], r = A[j], p0 = r[3], m = r[4], p1 = r[5];
      if(p < w[0]) return hop(tipAt(j, 1), p0, (p - DRAW[j][1]) / (w[0] - DRAW[j][1]), 60);
      if(p > w[1]) return hop(p1, tipAt(j + 1, 0), (p - w[1]) / (DRAW[j + 1][0] - w[1]), 60);
      k = ss(w[0], w[1], p); return [(1 - k) * (1 - k) * p0[0] + 2 * k * (1 - k) * m[0] + k * k * p1[0], (1 - k) * (1 - k) * p0[1] + 2 * k * (1 - k) * m[1] + k * k * p1[1], 0];
    }
    k = cl((p - DRAW[3][1]) / .036); a = tipAt(3, 1); return [a[0] + (120 * k + 520 * k * k) * f, a[1] - 150 * f * Math.sin(k * 2.4), 430 * k * k + 90 * k];
  }
  function paint(p){
    if(!S.length || p === P) return; P = p;
    var F = ss(.42, .5, p), R = ss(.49, .6, p), C = ss(.625, .7, p), up = R * (1 - C), done = p >= .7 || (C > .9 && up <= .002) /* слои сложились — сразу готовый экран, рисунок между ними не мелькает */, E = ss(.87, .95, p), i, k;
    /* записка */
    k = ss(.08, .14, p); var nS = wide ? 1 : .86; G.note.style.opacity = (1 - ss(.115, .15, p)).toFixed(3); G.note.style.visibility = p > .15 ? 'hidden' : 'visible';
    G.note.style.transform = 'translate3d(' + mix(cx, slot[0][0], k).toFixed(1) + 'px,' + mix(cy - (wide ? 20 : 10), slot[0][1], k).toFixed(1) + 'px,0) translate(-50%,-50%) rotate(' + mix(-5, 0, k).toFixed(2) + 'deg) scale(' + (mix(1, .42, k) * nS).toFixed(3) + ')';
    /* листы пути: рисуются по одному, потом уходят, в конце возвращаются в цвете */
    S.forEach(function(s, j){ var a = slot[j], dk = cl((p - DRAW[j][0]) / (DRAW[j][1] - DRAW[j][0])), born = ss(DRAW[j][0] - .012, DRAW[j][0] + .012, p), col = ss(.875 + j * .016, .93 + j * .016, p), x = a[0], y = a[1], sc = a[2], r = a[3], o = born, z = 2;
      if(j === 1){ var g = F * (1 - E); x = mix(a[0], cx, g); y = mix(a[1], cy, g); sc = mix(a[2], 1, g); r = mix(a[3], 0, g); z = 4; if(up > .002) o = 0; }
      else { var away = F * (1 - E), dir = j === 0 ? -1 : 1; x += dir * away * (wide ? 90 : 60); sc *= 1 - .16 * away; o = born * (1 - ss(0, .8, away)); }
      if(s.ik !== dk){ s.ik = dk; s.d.set(dk); }
      var cv = j === 1 ? (done ? 1 : 0) : col; if(s.cv !== cv){ s.cv = cv; s.c.style.visibility = cv > 0 ? 'visible' : 'hidden'; s.c.style.opacity = cv > 0 ? 1 : 0; s.c.style.clipPath = cv > 0 && cv < 1 ? 'circle(' + (cv * 118).toFixed(1) + '% at 50% 46%)' : ''; s.f.style.opacity = cv.toFixed(3); if(j === 1 && live.hold) live.hold(!cv); }
      put(s.e, x, y, sc * mix(.86, 1, born), r, o, z); s.t.style.opacity = (born * cl(1 - F * 3) + cl(E * 3 - 2)).toFixed(2); });
    /* стрелки: карандашом, в конце загораются */
    A.forEach(function(a, j){ var k = ss(ARW[j][0], ARW[j][1], p), o = k * cl(1 - F * 3) + ss(.9 + j * .015, .93 + j * .015, p); a[0].style.opacity = cl(o).toFixed(2); a[1].style.strokeDashoffset = (1 - (E > 0 ? ss(.9 + j * .015, .945 + j * .015, p) : k)).toFixed(3); a[2].style.opacity = (E > 0 ? ss(.935 + j * .015, .95 + j * .015, p) : ss(.7, 1, k)).toFixed(2); }); G.ar.classList.toggle('lit', E > 0);
    /* карандаш */
    var fly = cl((.125 - p) / .027), off = cl((p - .392) / .036);
    if(p <= .098 || p >= .428) G.pen.set({ a: 0 }); else { var c0 = path(p), c1 = path(p - .003), c2 = path(p + .003), hd = M.grip((c0[0] - cx) / G.pk + 195, (c0[1] - cy) / G.pk + 422, (c2[0] - c1[0]) / (wide ? 90 : 60), (c2[1] - c1[1]) / (wide ? 90 : 60), p * 62), fz = fly * fly;
      G.pen.set({ x: c0[0], y: c0[1], z: c0[2], yaw: hd.yaw + fz * 2.4 + off * off * 2.8, tilt: mix(hd.tilt + (c0[2] ? .08 : 0), .24, Math.max(fz, off)), roll: hd.roll - fz * 5 + off * 5, a: Math.min(1, (1 - fly) * 4, (1 - off) * 2.4) }); }
    /* слои: лист ложится, цвет поднимается из рисунка, всё складывается в телефон */
    var vis = up > .002; if(G.xv !== vis){ G.xv = vis; G.x.style.visibility = vis ? 'visible' : 'hidden'; G.x.style.opacity = vis ? 1 : 0; }
    if(vis){ G.low(); var t = Math.min(1, up * 1.15); G.rig.style.transform = 'translate3d(' + (cx - W0 / 2).toFixed(1) + 'px,' + (cy - H0 / 2 + t * H0 * .07).toFixed(1) + 'px,0) scale(' + mix(1, wide ? .82 : .66, t).toFixed(3) + ') rotateX(' + (t * 54).toFixed(2) + 'deg) rotateZ(' + (t * -36).toFixed(2) + 'deg)';
      G.rig.style.setProperty('--o', (1 - C).toFixed(2)); X.forEach(function(l, j){ var a = ss(.495 + j * .015, .56 + j * .015, p); l.style.opacity = (C > 0 ? 1 : cl(a * 2.4)).toFixed(3); l.style.transform = 'translateZ(' + ((j + .7) * W0 * (wide ? .3 : .27) * a * (1 - C) + j * .5).toFixed(1) + 'px)'; }); }
    /* правка: крошечная просьба — и экран меняется */
    var b1 = ss(.775, .8, p) * (1 - ss(.865, .885, p)), b2 = ss(.832, .85, p) * (1 - ss(.865, .885, p)), sx = wide ? cx - W0 * .5 - 26 : cx;
    if(!wide) b1 *= 1 - ss(.822, .834, p); /* на телефоне реплики сменяют друг друга под корпусом: экран они не закрывают */
    bub(G.b1, wide ? cx + W0 * .5 + 30 : 20, wide ? cy + H0 * .06 : cy + H0 / 2 + 15, b1); bub(G.b2, wide ? cx + W0 * .5 + 30 : G.in.clientWidth - 20 - G.b2.offsetWidth, wide ? cy + H0 * .2 : cy + H0 / 2 + 15, b2);
    if(G.btn){ var bs = mix(.7, 1, ss(.812, .835, p)); if(G.bs !== bs){ G.bs = bs; G.btn.style.scale = bs.toFixed(3); } }
    /* часы и слова. Первый шаг — до оплаты, часы ещё не идут: вместо цифр «Сегодня» */
    var m = Math.round(cl((p - .1) / .6) * 144) * 10, a = p < .1 ? 0 : p < .43 ? 1 : p < .765 ? 2 : p < .87 ? 3 : 4, day = a > 2;
    if(m !== lastMin || a !== act){ lastMin = m; G.cb.textContent = day || !a ? L(CAP[a][0]) : ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); G.clk.classList.toggle('full', m >= 1440); G.clk.classList.toggle('day', day); G.clk.classList.toggle('now', !a); }
    if(a !== act){ var o0 = act; act = a; if(a > 2) d.way('days'); G.ct.forEach(function(e, j){ e.classList.toggle('on', j === a); e.classList.toggle('was', j < a); }); G.cs.textContent = day ? '' : a ? L(['с предоплаты', 'from prepayment']) : L(['до оплаты', 'before you pay']); each(G.bar.children, function(e, j){ e.classList.toggle('on', j <= a); }); G.sk.classList.toggle('off', a > 2); G.go.classList.toggle('on', a === 4); G.mk.style.display = a === 4 ? 'block' : 'none'; }
    var y = p < DRAW[0][1] + .004 ? 0 : p < DRAW[1][1] + .004 ? 1 : p < DRAW[2][1] + .004 ? 2 : 3; if(G.wy !== y){ G.wy = y; G.why.forEach(function(e, j){ e.classList.toggle('on', j === y); e.setAttribute('aria-hidden', j === y ? 'false' : 'true'); }); }
    root.classList.toggle('tap', done && p < .88);
    /* то, что идёт по времени, а не по прокрутке: показ на 24:00 и нажатие в финале */
    if(done && p < .8 && !st.play){ st.play = 1; live.play({ born: false }); if(live.animate && S[1].e.animate) S[1].e.animate([{ scale: '1' }, { scale: '1.05', offset: .35 }, { scale: '1' }], { duration: 560, easing: 'cubic-bezier(.2,.8,.3,1)' }); }
    if(p > .955 && !st.hit){ st.hit = 1; setTimeout(function(){ if(P > .93 && live) live.press(function(){ M.hit(S[1].e, key, { wide: 420, n: 40 }); jolt(2, 420); jolt(3, 760); }); }, 150); }
    if(p < .6 && st.play){ st.play = st.hit = 0; live.reset(); }
  }
  /* нажали заказ — дальше путь проходит сам: подтверждение, готово */
  function jolt(i, at){ var e = S[i].e; if(e.animate) e.animate([{ scale: '1' }, { scale: '1.075', offset: .35 }, { scale: '1' }], { duration: 520, delay: at, easing: 'cubic-bezier(.2,.8,.3,1)' }); }
  function bub(e, x, y, k){ var v = k > .004; if(e.__v !== v){ e.__v = v; e.style.visibility = v ? 'visible' : 'hidden'; } if(!v) return; e.style.opacity = k.toFixed(3); e.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + (y + (1 - k) * 26).toFixed(1) + 'px,0) scale(' + mix(.8, 1, k).toFixed(3) + ')'; }

  /* ─── прокрутка с лёгкой инерцией; вне экрана ничего не считается ─── */
  var raf = 0, last = 0;
  function target(){ var r = root.getBoundingClientRect(); return cl(-r.top / Math.max(1, r.height - (G.in ? G.in.clientHeight : window.innerHeight))); }
  function tick(t){ raf = 0; if(!on) return; var g = target(), dt = Math.min(.05, (t - last) / 1000 || .016); last = t; T += (g - T) * (1 - Math.exp(-dt * 11)); if(Math.abs(g - T) < .0004) T = g; paint(T); if(T !== g) raf = requestAnimationFrame(tick); }
  function cin(){ var r = root.getBoundingClientRect(), v = on && r.top < 60 && r.bottom > window.innerHeight * .9; if(G.cin !== v){ G.cin = v; html.classList.toggle('dy-cin', v); } }
  function kick(){ cin(); if(on && !raf){ last = performance.now(); raf = requestAnimationFrame(tick); } }
  function start(){ M = window.RochMine; M.handReady().then(begin); }
  function begin(){
    build(); T = target(); paint(T);
    window.addEventListener('scroll', kick, { passive: true });
    var w = 0; window.addEventListener('resize', function(){ if(window.innerWidth === w && !wide) return; w = window.innerWidth; fit(); }, { passive: true }); w = window.innerWidth;
    new IntersectionObserver(function(en2){ on = en2[0].isIntersecting; root.classList.toggle('vis', on); cin(); if(on){ var now = (M.name() || (html.lang === 'en' ? 'Coffee by the sea' : 'Кофейня у моря')) + (html.lang === 'en'); if(now !== built){ build(); T = target(); P = -1; paint(T); } kick(); } }, { rootMargin: '40% 0px' }).observe(root);
    new MutationObserver(function(){ if((html.lang === 'en') !== en){ build(); T = target(); P = -1; paint(T); } }).observe(html, { attributes: true, attributeFilter: ['lang'] });
  }
  window.RochDays.start = start;
})();
