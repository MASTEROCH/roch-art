#!/usr/bin/env node
// Собирает en.html (адрес /en) из index.html. Руками en.html не править: перевод живёт в словаре index.html.
//   node docs/en/build.mjs          — собрать
//   node docs/en/build.mjs --check  — проверить, что en.html не отстал от index.html (код 1 — отстал)
// Зачем: английский текст стоит прямо в файле, поэтому его видят поиск, превью ссылки и человек — до запуска скриптов.
// Рядом лежит #ruSrc с русскими исходниками: скрипт страницы возвращает их в узлы, и дальше обе страницы работают одним кодом.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), SRC = path.join(ROOT, 'index.html'), OUT = path.join(ROOT, 'en.html');
const S = fs.readFileSync(SRC, 'utf8'), die = m => { console.error('✗ ' + m); process.exit(1); };

/* литерал из скрипта страницы: от скобки до парной, с учётом строк и комментариев */
function literal(mark, from = 0) {
  const at = S.indexOf(mark, from); if (at < 0) die('в index.html нет «' + mark + '»');
  const i = S.indexOf('{', at + mark.length - 1); let d = 0, q = '', j = i;
  for (; j < S.length; j++) {
    const c = S[j];
    if (q) { if (c === '\\') j++; else if (c === q) q = ''; continue; }
    if (c === '/' && S[j + 1] === '*') { j = S.indexOf('*/', j) + 1; continue; }
    if (c === '"' || c === "'") q = c; else if ('{[('.includes(c)) d++; else if ('}])'.includes(c) && !--d) break;
  }
  return Function('return (' + S.slice(i, j + 1) + ')')();
}
const DICT = Object.assign(literal('var I18N_EN = {'), literal('})({', S.indexOf('I18N_EN[k] = sup[k]')).constructor === Object ? literal('({', S.indexOf('I18N_EN[k] = sup[k]')) : {});
const MD = literal('var MD = {'), HERO = literal('var HERO = {').idea.en;
const OFFERS = JSON.parse(/id="rochOffers">([\s\S]*?)<\/script>/.exec(S)[1]);
const EXTRA = { 'От идеи до прототипа за 24 часа.': HERO.map(l => l.join(' ')).join(' ').replace(/\u00a0/g, ' ') };

/* те же правила, что money()/P()/tpl() на странице, для английского */
const money = n => '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const P = k => { const a = k.split('.'), o = OFFERS[a[0]]; if (k === 'rest') return money(OFFERS.proto.sum - OFFERS.review.sum); if (k === 'minus') return '−' + money(OFFERS.review.sum);
  if (a[1] === 'half') return money(o.sum / 2);
  if (a[1] === 'was') return money(o.sum); // новогодняя цена ложится скриптом, в разметке стоит обычная
  if (a[1] && a[1] !== 'sum') return o[a[1]][1].replace(/(\d) /g, '$1\u00a0'); return (o.from && !a[1] ? 'from\u00a0' : '') + money(o.sum); };
const tpl = s => s.replace(/\{([a-z.]+)\}/g, (_, k) => P(k));

const dec = s => s.replace(/&nbsp;/g, '\u00a0').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const enc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\u00a0/g, '&nbsp;');
const encA = s => enc(s).replace(/"/g, '&quot;');
const key = s => s.replace(/\s+/g, ' ').trim(), CYR = /[а-яё]/i, VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;
const attr = (tag, n) => { const m = new RegExp('\\s' + n + '="([^"]*)"').exec(tag); return m ? dec(m[1]) : null; };

/* ── шапка ── */
const HEAD = [
  ['<html lang="ru">', '<html lang="en" data-mode="idea">'],
  ['ROCH — прототип вашего приложения за 24 часа · Роман Чернявский', 'ROCH — a prototype of your app in 24 hours · Roman Chernyavsky'],
  ['Придумываю и собираю приложения. Через сутки первая версия открывается в телефоне, за 3 рабочих дня готова с правками: $1 500. Уже есть продукт? Найду, где вы теряете клиентов: $490.', 'I design and build apps. In a day the first version opens on your phone, and in 3 business days it is ready with edits: $1,500. Already have a product? I’ll find where you lose customers: $490.'],
  ['<link rel="canonical" href="https://roch-art.com/">', '<link rel="canonical" href="https://roch-art.com/en">'],
  ['<meta property="og:url" content="https://roch-art.com/">', '<meta property="og:url" content="https://roch-art.com/en">'],
  ['content="ROCH — от идеи до прототипа за 24 часа"', 'content="ROCH — from idea to prototype in 24 hours"'],
  ['Расскажите идею, и завтра она откроется в телефоне. Кнопки нажимаются, можно показывать клиентам. Роман Чернявский, придумываю и собираю приложения.', 'Tell me your idea, and tomorrow it opens on your phone. The buttons work, so you can show it to customers. Roman Chernyavsky, I design and build apps.'],
  ['ROCH — от идеи до прототипа за 24 часа. Роман Чернявский.', 'ROCH — from idea to prototype in 24 hours. Roman Chernyavsky.'],
  ['<meta property="og:locale" content="ru_RU">', '<meta property="og:locale" content="en_US">\n<meta property="og:locale:alternate" content="ru_RU">'],
  ['"name":"Роман Чернявский","alternateName":["Roman Chernyavsky","ROCH"]', '"name":"Roman Chernyavsky","alternateName":["Роман Чернявский","ROCH"]'],
  ['"name":"Разбор продукта"', '"name":"Product Review"'], ['Видео о том, где вы теряете клиентов, три правки по приоритету и эскиз. 2 рабочих дня.', 'A video on where you lose customers, three prioritized fixes and a sketch. 2 business days.'],
  ['"name":"Живой прототип"', '"name":"Interactive Prototype"'], ['Путь клиента от входа до заказа, идея на одной странице и вопросы для клиентов. Первая версия за 24 часа, с правками 3 рабочих дня.', 'The customer’s path from entry to order, your idea on one page and questions for customers. First version in 24 hours, 3 business days with edits.'],
  ['"name":"Запуск с AppHUB"', '"name":"MVP with AppHUB"'], ['Первая рабочая версия сервиса. От 2 недель по согласованному плану.', 'The first working version of the service. From 2 weeks, by an agreed plan.'],
];
const iBody = S.indexOf('<body'), iData = S.indexOf('<!-- ============ ЕДИНЫЙ ИСТОЧНИК ЦЕН'); if (iBody < 0 || iData < 0) die('не нашёл начало тела или блок цен');
let head = S.slice(0, iBody);
for (const [a, b] of HEAD) { if (!head.includes(a)) die('в шапке нет: ' + a.slice(0, 80)); head = head.split(a).join(b); }
head = head.replace(/og-roch\.jpg\?v=2/g, 'og-roch-en.jpg?v=2');
const visible = head.replace(/<style[\s\S]*?<\/style>|<!--[\s\S]*?-->|<script>[\s\S]*?<\/script>/g, '').replace('"Роман Чернявский"', '');
if (CYR.test(visible)) die('в шапке осталась кириллица: ' + /.{0,40}[а-яё].{0,40}/i.exec(visible)[0]);

/* ── тело: словарь, тексты режима «идея», цены ── */
const TOK = /<(script|style|textarea|noscript)\b(?:[^>"]|"[^"]*")*>[\s\S]*?<\/\1\s*>|<(?:[^>"]|"[^"]*")+>|[^<]+/gi;
const body = S.slice(iBody, iData).replace(/<!--[\s\S]*?-->/g, ''), out = [], stack = [], ru = [], lost = []; let n = 0, h1 = 0;
for (const m of body.matchAll(TOK)) {
  let x = m[0];
  if (m[1] && !/^textarea$/i.test(m[1])) { out.push(x); continue; }
  if (x[0] === '<') {
    const close = /^<\/([a-z0-9]+)/i.exec(x), open = /^<([a-z0-9]+)/i.exec(x);
    if (close) { const t = stack.pop(); if (!t || t.tag !== close[1].toLowerCase()) die('разметка разошлась у </' + close[1] + '>, открыт <' + (t && t.tag) + '>'); if (h1 && t.id === 'bzH1') h1 = 0; if (h1) continue; out.push(x); continue; }
    if (h1) { if (open && !VOID.test(open[1]) && !/\/>$/.test(x)) stack.push({ tag: open[1].toLowerCase() }); continue; }
    const keep = {};
    for (const a of ['aria-label', 'placeholder', 'alt']) {
      const v = attr(x, a); if (!v || !CYR.test(v)) continue;
      const e = DICT[key(v)] ?? EXTRA[key(v)]; if (e === undefined) { lost.push(a + ': ' + v); continue; }
      if (attr(x, 'id') !== 'bzH1') keep[a] = v;
      x = x.replace(new RegExp('(\\s' + a + '=")[^"]*"'), (_, p) => p + encA(e) + '"');
    }
    if (Object.keys(keep).length) x = x.replace(/^<[a-z0-9]+/i, t => t + ' data-ru="' + encA(JSON.stringify(keep)) + '"');
    if (attr(x, 'class') === 'logo-link') x = x.replace('href="/"', 'href="/en"');
    out.push(x);
    if (open && !m[1] && !VOID.test(open[1]) && !/\/>$/.test(x)) stack.push({ tag: open[1].toLowerCase(), id: attr(x, 'id'), md: attr(x, 'data-md'), p: attr(x, 'data-p') });
    if (attr(x, 'id') === 'bzH1') { /* заголовок первого экрана собирается так же, как renderHero() */
      h1 = 1; out.push('\n    <span class="h-main" aria-hidden="true">' + HERO.map((ws, r) => ws.map(w => '<span class="w"><i>' + (r === HERO.length - 1 ? '<span class="hl"><em>' + enc(w) + '</em></span>' : enc(w)) + '</i></span>').join('&nbsp;')).join('<br>') + '</span>\n  ');
      n += HERO.flat().length;
    }
    continue;
  }
  if (h1) continue;
  const raw = dec(x), k = key(raw); if (!raw.trim()) { out.push(x); continue; }
  if (CYR.test(k)) {
    const near = f => { for (let i = stack.length - 1; i >= 0; i--) if (stack[i][f]) return stack[i][f]; return null; }, md = MD[near('md')], pr = near('p'); /* нет в MD — страница берёт словарь, и мы тоже */
    const e = md ? tpl(md.idea[1]) : pr ? P(pr).replace(/^from/, 'From') : DICT[k] ?? EXTRA[k];
    if (e === undefined) lost.push(k); else { ru.push([n, raw]); x = /^\s*/.exec(x)[0] + enc(e) + /\s*$/.exec(x)[0]; }
  } else { const pr = stack.length && stack[stack.length - 1].p, md = stack.length && stack[stack.length - 1].md; if (pr || MD[md]) { ru.push([n, raw]); x = enc(pr ? P(pr).replace(/^from/, 'From') : tpl(MD[md].idea[1])); } }
  n++; out.push(x);
}
if (lost.length) die('нет перевода:\n  ' + lost.join('\n  '));
const data = '<script type="application/json" id="ruSrc">' + JSON.stringify({ t: ru }).replace(/</g, '\\u003c') + '</script>\n';
const res = head.replace('<!DOCTYPE html>', '<!DOCTYPE html>\n<!-- Собрано из index.html: node docs/en/build.mjs. Руками не править. -->') + out.join('') + data + S.slice(iData);
if (process.argv.includes('--check')) { if (!fs.existsSync(OUT) || fs.readFileSync(OUT, 'utf8') !== res) die('en.html отстал от index.html: node docs/en/build.mjs'); console.log('✓ en.html совпадает с index.html'); }
else { fs.writeFileSync(OUT, res); console.log('✓ en.html: ' + Math.round(res.length / 1024) + ' КБ, переведено строк ' + ru.length); }
