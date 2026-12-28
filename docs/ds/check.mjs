#!/usr/bin/env node
// Страж дизайн-системы: node docs/ds/check.mjs [--list] — выход 1, если на сайте есть размер мимо шкалы.
// Что проверяет: 1) блок токенов ds:start…ds:end одинаков на всех страницах; 2) кегли, радиусы, трекинг, интерлиньяж,
// вес, длительности переходов, отступы между элементами и точки перелома берутся из шкал. Правила и причины: README.md рядом.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), rd = f => fs.readFileSync(path.join(R, f), 'utf8');
const PAGES = ['index.html', 'en.html', 'design.html', 'pay.html', 'terms.html', 'passport.html', '404.html'], CODE = ['assets/js/mine.js', 'assets/js/days.js', 'assets/js/guide.js'];
const bad = [], add = (f, line, what, v, sel) => bad.push([f, line, what, v, sel.trim().slice(-60)]);

// 1. один блок
const block = f => { const s = rd(f), a = s.indexOf('/* ds:start'), b = s.indexOf('/* ds:end */'); return a < 0 || b < 0 ? null : s.slice(a, b); };
const base = block('index.html'); PAGES.forEach(f => { const b = block(f); if (b === null) add(f, 1, 'нет блока токенов', '', ''); else if (b !== base) add(f, 1, 'блок токенов отличается от index.html', '', ''); });

// 2. значения. Экраны приложений внутри телефонов живут по своим брендам (.my, .dx-), их не трогаем
const SKIP = /(^|[\s,>:(])\.(my|dx-)[\w-]*|:root|^\s*(from|to|[\d.]+%)/;
const GAPS = new Set([0, 2, 4, 6, 8, 10, 12, 16, 20, 24, 28, 36, 56, 64]), WEIGHTS = new Set(['400', '500', '600', '700', '800', 'inherit', 'normal', '100 900', '400 700', 'bold']);
// исключения: размер задаёт сцена, а не текст. Каждое — с причиной
const OK = [
  [/^clamp\(/, /\.dy-|\.wn|\.gf-|\.mn-/, 'кегль сцены: растёт вместе со сценой, а не с колонкой текста'],
  [/cqw|cqh|var\(--(ph|pw|nw|hw|k|w0|lt|ls)|calc\(/, /./, 'размер внутри предмета: считается от самого предмета'],
];
const token = v => /^var\(--/.test(v), rel = v => /^-?[\d.]+(em|rem|%|ch)$/.test(v), free = v => ['0', '0px', 'inherit', 'initial', 'normal', 'unset', '1', 'auto', 'none', '1em'].includes(v);
function val(f, line, sel, p, v) {
  v = v.replace(/!important/, '').trim(); if (!v || OK.some(o => o[0].test(v) && o[1].test(sel))) return;
  if (p === 'font-size') { if (!token(v) && !rel(v) && !free(v)) add(f, line, 'кегль', v, sel); }
  else if (/^border(-(top|bottom)-(left|right))?-radius$/.test(p)) { v.split(/[\s/]+/).forEach(q => { if (!token(q) && !rel(q) && !free(q)) add(f, line, 'радиус', v, sel); }); }
  else if (p === 'letter-spacing') { if (!token(v) && !free(v)) add(f, line, 'трекинг', v, sel); }
  else if (p === 'line-height') { if (!token(v) && !free(v) && !/^(0|1|\.\d+|1\.0\d*)$/.test(v) && !/px$|em$/.test(v)) add(f, line, 'интерлиньяж', v, sel); }
  else if (p === 'font-weight') { if (!WEIGHTS.has(v) && !token(v)) add(f, line, 'вес', v, sel); }
  else if (/^(gap|row-gap|column-gap)$/.test(p)) v.split(/\s+/).forEach(q => { const m = /^(\d+)px$/.exec(q); if (m && !GAPS.has(+m[1])) add(f, line, 'промежуток', v, sel); });
  else if (p === 'transition') v.replace(/\([^)]*\)/g, m => m.replace(/,/g, ';')).split(',').forEach(q => { if (/var\(--m-/.test(q)) return; const m = /(?:^|\s)(\d*\.?\d+)(m?s)\b/.exec(q); if (!m) return; const s = +m[1] / (m[2] === 'ms' ? 1000 : 1); if (s >= .05 && s < 1) add(f, line, 'длительность перехода', q.trim(), sel); });
  else if (p === 'font') { if (/RochHand/.test(v)) return; /* почерк на бумаге — предмет сцены */ const m = /^(\d{3}) ([\d.]+px)/.exec(v); if (m) add(f, line, 'кегль в font', v, sel); }
}
function css(f, text, at) {
  text.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' ')).replace(/([^{}]+)\{([^{}]*)\}/g, (m, sel, body, i) => {
    if (SKIP.test(sel)) return m; const line = at + text.slice(0, i).split('\n').length - 1 + (sel.match(/^\s*\n/g) || []).length;
    body.split(/;(?![^(]*\))/).forEach(d => { const k = d.indexOf(':'); if (k > 0) val(f, line, sel, d.slice(0, k).trim().toLowerCase(), d.slice(k + 1).trim()); }); return m; });
  // точка перелома: рядом с min-width:N живёт только max-width:N-.02, иначе на дробной ширине не сработает ни одна
  for (const m of text.matchAll(/max-(?:width|height):(\d+)px/g)) if (/(9|23)$/.test(m[1])) add(f, at + text.slice(0, m.index).split('\n').length - 1, 'точка перелома без .98', m[0], '');
}
PAGES.filter(f => f !== 'en.html').forEach(f => { const s = rd(f); for (const m of s.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) { let t = m[1]; const a = t.indexOf('/* ds:start'), b = t.indexOf('/* ds:end */'); if (a >= 0) t = t.slice(0, a) + t.slice(a, b).replace(/[^\n]/g, ' ') + t.slice(b); css(f, t, s.slice(0, m.index).split('\n').length); } });
CODE.forEach(f => rd(f).split('\n').forEach((l, i) => { for (const m of l.matchAll(/'((?:[^'\\]|\\.)*\{(?:[^'\\]|\\.)*)'/g)) if (/\{[^}]*:[^}]*\}/.test(m[1])) css(f, m[1], i + 1); }));

const by = {}; bad.forEach(b => (by[b[2]] = by[b[2]] || []).push(b));
if (!bad.length) console.log('✓ дизайн-система: ' + PAGES.length + ' страниц и ' + CODE.length + ' скрипта, мимо шкал ничего');
else { Object.entries(by).forEach(([k, l]) => { console.log('✗ ' + k + ': ' + l.length); (process.argv.includes('--list') ? l : l.slice(0, 12)).forEach(b => console.log('   ' + b[0] + ':' + b[1] + '  ' + b[3] + '   ' + b[4].replace(/\s+/g, ' '))); }); process.exit(1); }
