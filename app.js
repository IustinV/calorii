// ===== Calorii – jurnal alimentar (PWA, date salvate local pe telefon) =====

import { FOODS } from './foods.js';

const STORE_KEY = 'calorii.v1';
const MEALS = [
  { id: 'breakfast', name: 'Mic dejun' },
  { id: 'lunch', name: 'Prânz' },
  { id: 'dinner', name: 'Cină' },
  { id: 'snack', name: 'Gustări' },
];
const NUTR = [
  { k: 'kcal', label: 'Calorii', short: 'kcal', unit: 'kcal' },
  { k: 'carbs', label: 'Carbohidrați', short: 'Carbo', unit: 'g' },
  { k: 'protein', label: 'Proteine', short: 'Prot', unit: 'g' },
  { k: 'fat', label: 'Grăsimi', short: 'Grăs', unit: 'g' },
];
const MACROS = NUTR.slice(1);
const DEFAULT_GOALS = { kcal: 2000, carbs: 250, protein: 120, fat: 65 };

// ---------- Stocare ----------
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(STORE_KEY));
    if (d && typeof d === 'object') {
      return {
        settings: { goals: { ...DEFAULT_GOALS, ...(d.settings?.goals || {}) }, weightGoal: num(d.settings?.weightGoal) },
        days: d.days || {},
        products: d.products || {},
        weights: d.weights || {},
      };
    }
  } catch (e) { console.warn('Date corupte, pornesc de la zero', e); }
  return { settings: { goals: { ...DEFAULT_GOALS }, weightGoal: null }, days: {}, products: {}, weights: {} };
}
let db = load();
function save() {
  // curăță zilele goale fără obiective proprii
  for (const [k, d] of Object.entries(db.days)) {
    if (!d.entries?.length && !d.goals) delete db.days[k];
  }
  localStorage.setItem(STORE_KEY, JSON.stringify(db));
}
function getDay(key, create = false) {
  let d = db.days[key];
  if (!d && create) d = db.days[key] = { entries: [] };
  return d || { entries: [] };
}
function goalsFor(key) { return db.days[key]?.goals || db.settings.goals; }

// ---------- Utilitare ----------
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dateOf = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };
const shiftKey = (key, n) => { const d = dateOf(key); d.setDate(d.getDate() + n); return keyOf(d); };
const todayKey = () => keyOf(new Date());
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Citește un număr scris cu virgulă sau punct; gol -> null */
function num(v) {
  if (v === null || v === undefined) return null;
  const s = String(v).trim().replace(',', '.');
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}
const nf1 = new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 0 });
const fmt = (k, v) => (k === 'kcal' ? nf0 : nf1).format(v || 0);
const inputVal = (v) => (v === null || v === undefined || v === '' ? '' : String(Math.round(v * 100) / 100).replace('.', ','));

/** Valori pentru o cantitate dată, direct proporțional cu valorile la 100 g */
function scale(per100, grams) {
  const out = {};
  for (const { k } of NUTR) out[k] = ((per100?.[k] || 0) * grams) / 100;
  return out;
}
function sum(entries) {
  const t = { kcal: 0, carbs: 0, protein: 0, fat: 0 };
  for (const e of entries) {
    const v = scale(e.per100, e.grams);
    for (const { k } of NUTR) t[k] += v[k];
  }
  return t;
}

function toast(msg, ms = 2200) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), ms);
}

// ---------- Ecranul principal ----------
let current = todayKey();
const RING_C = 2 * Math.PI * 52;

function dateLabel(key) {
  const t = todayKey();
  if (key === t) return 'Azi';
  if (key === shiftKey(t, -1)) return 'Ieri';
  if (key === shiftKey(t, 1)) return 'Mâine';
  const s = dateOf(key).toLocaleDateString('ro-RO', { weekday: 'short', day: 'numeric', month: 'short', year: dateOf(key).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function render() {
  const day = getDay(current);
  const goals = goalsFor(current);
  const tot = sum(day.entries);

  $('#dateText').textContent = dateLabel(current) + (db.days[current]?.goals ? ' •' : '');
  $('#datePicker').value = current;

  // inel calorii
  const left = goals.kcal - tot.kcal;
  const pct = goals.kcal > 0 ? Math.min(tot.kcal / goals.kcal, 1) : 0;
  const ring = $('#ringFg');
  ring.style.strokeDasharray = RING_C;
  ring.style.strokeDashoffset = RING_C * (1 - pct);
  ring.classList.toggle('over', left < 0);
  $('#kcalLeft').textContent = fmt('kcal', Math.abs(left));
  $('#kcalLeft').classList.toggle('over', left < 0);
  $('#kcalLeftLabel').textContent = left < 0 ? 'kcal peste' : 'kcal rămase';
  $('#kcalEaten').textContent = fmt('kcal', tot.kcal);
  $('#kcalGoal').textContent = fmt('kcal', goals.kcal);

  $('#macroBars').innerHTML = MACROS.map(({ k, label }) => {
    const g = goals[k] || 0;
    const p = g > 0 ? Math.min((tot[k] / g) * 100, 100) : 0;
    const over = g > 0 && tot[k] > g * 1.0001;
    return `<div class="macro">
      <div class="macro-top"><span>${label}</span><span>${fmt(k, tot[k])} / ${fmt(k, g)} g</span></div>
      <div class="bar"><i class="${over ? 'over' : ''}" style="width:${p}%;background:var(--${k})"></i></div>
    </div>`;
  }).join('');

  // mese
  $('#meals').innerHTML = MEALS.map((m) => {
    const list = day.entries.filter((e) => e.meal === m.id);
    const mt = sum(list);
    return `<section class="card meal">
      <div class="meal-head">
        <h3>${m.name}</h3>
        <span class="meal-kcal">${list.length ? fmt('kcal', mt.kcal) + ' kcal' : ''}</span>
        <button class="add-mini" data-add="${m.id}" aria-label="Adaugă la ${m.name}">+</button>
      </div>
      ${list.length ? list.map(entryRow).join('') : ''}
    </section>`;
  }).join('') + weekCard();
  renderWeight();
}

function entryRow(e) {
  const v = scale(e.per100, e.grams);
  return `<button class="entry" data-entry="${e.id}">
    <div class="entry-main">
      <div class="entry-name">${esc(e.name)}</div>
      <div class="entry-sub">${fmt('g', e.grams)} g · C ${fmt('carbs', v.carbs)} · P ${fmt('protein', v.protein)} · G ${fmt('fat', v.fat)}</div>
    </div>
    <div class="entry-kcal">${fmt('kcal', v.kcal)}</div>
  </button>`;
}

function weekCard() {
  const days = [];
  for (let i = 6; i >= 0; i--) days.push(shiftKey(current, -i));
  const vals = days.map((k) => ({ k, kcal: sum(getDay(k).entries).kcal, goal: goalsFor(k).kcal }));
  const max = Math.max(...vals.map((v) => Math.max(v.kcal, v.goal)), 1);
  const avg = vals.filter((v) => v.kcal > 0);
  const avgK = avg.length ? avg.reduce((a, v) => a + v.kcal, 0) / avg.length : 0;
  return `<section class="card">
    <div class="meal-head"><h3>Ultimele 7 zile</h3><span class="meal-kcal">${avg.length ? 'medie ' + fmt('kcal', avgK) + ' kcal' : ''}</span></div>
    <div class="week">
      ${vals.map((v) => `<button class="col ${v.k === current ? 'cur' : ''}" data-goto="${v.k}" aria-label="${esc(dateLabel(v.k))}: ${fmt('kcal', v.kcal)} kcal">
        <div class="colbar ${v.kcal > v.goal ? 'over' : ''}" style="height:${(v.kcal / max) * 100}%"></div>
        <small>${dateOf(v.k).toLocaleDateString('ro-RO', { weekday: 'narrow' })}</small>
      </button>`).join('')}
    </div>
  </section>`;
}

// ---------- Foaie modală (bottom sheet) ----------
const sheet = $('#sheet');
let sheetStack = [];
function openSheet(title, html, mount, { push = false } = {}) {
  stopScanner();
  if (!push) sheetStack = [];
  sheetStack.push({ title, html, mount });
  showTop();
}
function showTop() {
  const top = sheetStack[sheetStack.length - 1];
  $('#sheetTitle').textContent = top.title;
  $('#sheetBody').innerHTML = top.html;
  $('#sheetBack').hidden = sheetStack.length < 2;
  sheet.hidden = false;
  document.body.style.overflow = 'hidden';
  $('#sheetBody').scrollTop = 0;
  top.mount?.($('#sheetBody'));
}
function back() {
  stopScanner();
  if (sheetStack.length > 1) { sheetStack.pop(); showTop(); } else closeSheet();
}
function closeSheet() {
  stopScanner();
  sheet.hidden = true;
  sheetStack = [];
  $('#sheetBody').innerHTML = '';
  document.body.style.overflow = '';
}
sheet.addEventListener('click', (ev) => { if (ev.target.closest('[data-close]')) closeSheet(); });
$('#sheetBack').addEventListener('click', back);
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !sheet.hidden) closeSheet(); });

// ---------- Adăugare aliment ----------
function defaultMeal() {
  const h = new Date().getHours();
  if (h < 11) return 'breakfast';
  if (h < 16) return 'lunch';
  if (h < 21) return 'dinner';
  return 'snack';
}

function productsSorted() {
  return Object.entries(db.products)
    .map(([key, p]) => ({ key, ...p }))
    .sort((a, b) => (b.lastUsed || 0) - (a.lastUsed || 0));
}

function productRow(p) {
  const attr = p.onlineIdx !== undefined ? `data-online="${p.onlineIdx}"` : `data-prod="${esc(p.key)}"`;
  const kc = p.per100.kcal === null || p.per100.kcal === undefined ? '? kcal' : fmt('kcal', p.per100.kcal) + ' kcal';
  return `<button class="list-item" ${attr}>
    ${p.image ? `<img class="thumb" src="${esc(p.image)}" alt="" loading="lazy">` : ''}
    <div class="grow">
      <div class="t">${esc(p.name)}</div>
      <div class="s">${p.brand ? esc(p.brand) + ' · ' : ''}${kc} / 100 g${p.source === 'generic' ? ' · valori medii' : ''}</div>
    </div>
    <span class="muted">›</span>
  </button>`;
}

function matchScore(q, p) {
  const toks = norm(q).split(/\s+/).filter(Boolean);
  const name = norm(p.name);
  const all = name + ' ' + norm((p.brand || '') + ' ' + (p.barcode || '') + ' ' + (p.tags || ''));
  if (!toks.every((t) => all.includes(t))) return -1;
  if (name.startsWith(toks[0])) return 0;
  if (toks.every((t) => name.includes(t))) return 1;
  return 2;
}
function searchList(q, items) {
  return items.map((p) => [matchScore(q, p), p]).filter(([s]) => s >= 0)
    .sort((a, b) => a[0] - b[0] || a[1].name.localeCompare(b[1].name, 'ro')).map(([, p]) => p);
}

function openAdd(meal = defaultMeal()) {
  const html = `
    <div class="actions-row">
      <button class="btn primary" data-act="scan">▥ Scanează cod</button>
      <button class="btn" data-act="manual">✏️ Produs nou</button>
    </div>
    <input class="input" type="search" id="prodSearch" placeholder="Caută: banană, piept de pui, orez…" autocomplete="off">
    <div id="results"></div>`;
  openSheet('Adaugă la ' + MEALS.find((m) => m.id === meal).name, html, (body) => {
    const input = $('#prodSearch', body);
    const res = $('#results', body);
    let online = [];
    let onlineQ = '';
    let reqId = 0;

    const draw = () => {
      const q = input.value.trim();
      const saved = productsSorted();
      if (!q) {
        res.innerHTML = saved.length
          ? `<div class="section-title">Folosite recent</div>${saved.slice(0, 40).map(productRow).join('')}`
          : `<p class="muted" style="margin-top:14px">Caută un aliment (de ex. „banană”) sau scanează codul de bare al unui produs.</p>`;
        return;
      }
      const mine = searchList(q, saved);
      const savedKeys = new Set(saved.map((p) => p.key));
      const basic = searchList(q, FOODS.filter((f) => !savedKeys.has(f.key)));
      let h = '';
      if (mine.length) h += `<div class="section-title">Produsele tale</div>${mine.slice(0, 30).map(productRow).join('')}`;
      if (basic.length) h += `<div class="section-title">Alimente de bază · valori medii</div>${basic.slice(0, 30).map(productRow).join('')}`;
      if (!mine.length && !basic.length) h += `<p class="muted" style="margin-top:14px">Nu am găsit „${esc(q)}” în listă.</p>`;
      h += `<div class="section-title">Produse de marcă (online)</div><div id="online">`;
      if (onlineQ === q && online.length) h += online.map((p, i) => productRow({ ...p, key: '', onlineIdx: i })).join('');
      else if (onlineQ === q) h += `<p class="muted">Niciun rezultat online pentru „${esc(q)}”.</p>`;
      else h += `<button class="btn block" data-act="online">🔎 Caută „${esc(q)}” online</button>`;
      h += `</div>`;
      res.innerHTML = h;
    };
    draw();
    input.addEventListener('input', draw);
    input.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') input.blur(); });

    body.addEventListener('click', async (ev) => {
      const a = ev.target.closest('[data-act]')?.dataset.act;
      if (a === 'scan') return openScanner(meal, true);
      if (a === 'manual') return openManual({ meal, push: true, prefill: { name: input.value.trim() } });
      if (a === 'online') {
        const q = input.value.trim();
        const my = ++reqId;
        $('#online', body).innerHTML = '<div class="spinner"></div>';
        try {
          const r = await searchOFF(q);
          if (my !== reqId) return;
          online = r; onlineQ = q;
        } catch (e) {
          console.warn(e);
          if (my !== reqId) return;
          $('#online', body).innerHTML = '<p class="muted">Căutarea online nu a mers (fără internet?). Încearcă din nou.</p>';
          return;
        }
        if (input.value.trim() === q) draw();
        return;
      }
      const oi = ev.target.closest('[data-online]')?.dataset.online;
      if (oi !== undefined) return pickOnline(online[+oi], meal);
      const key = ev.target.closest('[data-prod]')?.dataset.prod;
      if (key) {
        const p = db.products[key] ? { key, ...db.products[key] } : FOODS.find((f) => f.key === key);
        if (p) openPortion({ product: p, meal, push: true });
      }
    });
  });
}

function pickOnline(found, meal) {
  if (!found) return;
  const v = found.per100;
  const complete = v.kcal !== null && v.carbs !== null && v.protein !== null && v.fat !== null && found.name;
  if (!complete) {
    openManual({ meal, push: true, prefill: found, warn: true,
      notice: 'Produsului îi lipsesc unele valori. Completează-le de pe etichetă (la 100 g).' });
    return;
  }
  const key = found.barcode || 'm:' + uid();
  const product = { ...found, per100: { ...v }, source: 'off' };
  for (const { k } of NUTR) product.per100[k] = Math.round(product.per100[k] * 10) / 10;
  openPortion({ product: { key, ...product }, meal, push: true });
}

// ---------- Porție: cantitate în grame -> valori calculate ----------
function openPortion({ product, meal, entry, push = false }) {
  const editing = !!entry;
  const p = product;
  const startGrams = entry?.grams ?? p.lastGrams ?? 100;
  const chips = (vals, big) => `<div class="chips ${big ? 'big' : ''}">${NUTR.map(({ k, short, unit }) =>
    `<div class="chip ${k}"><b data-v="${k}">${fmt(k, vals[k])}</b><small>${short}${unit === 'g' ? ' (g)' : ''}</small></div>`).join('')}</div>`;

  const html = `
    <div class="prod-head">
      ${p.image ? `<img class="thumb" src="${esc(p.image)}" alt="">` : ''}
      <div>
        <div class="t">${esc(p.name)}</div>
        <div class="muted">${[p.brand, p.barcode].filter(Boolean).map(esc).join(' · ')}</div>
      </div>
    </div>
    <div class="section-title">La 100 g</div>
    ${chips(p.per100)}
    <label class="field"><span>Cantitate mâncată (grame)</span>
      <input class="input" id="grams" inputmode="decimal" value="${inputVal(startGrams)}" autocomplete="off">
    </label>
    <div class="quick">${[25, 50, 100, 150, 200, 250].map((g) => `<button data-g="${g}">${g} g</button>`).join('')}</div>
    <label class="field"><span>Masa</span>
      <select class="input" id="meal">${MEALS.map((m) => `<option value="${m.id}" ${m.id === (entry?.meal || meal) ? 'selected' : ''}>${m.name}</option>`).join('')}</select>
    </label>
    <div class="section-title">Pentru cantitatea aleasă</div>
    <div id="calc">${chips(scale(p.per100, startGrams), true)}</div>
    <div class="stack">
      <button class="btn primary block" id="savePortion">${editing ? 'Salvează modificările' : 'Adaugă în jurnal'}</button>
      ${editing ? '<button class="btn danger block" id="delEntry">Șterge din jurnal</button>' : ''}
      ${!editing ? '<button class="btn block" id="editProd">Corectează valorile produsului</button>' : ''}
    </div>`;

  openSheet(editing ? 'Editează' : 'Cantitate', html, (body) => {
    const gramsEl = $('#grams', body);
    const update = () => {
      const g = num(gramsEl.value) || 0;
      const v = scale(p.per100, g);
      for (const { k } of NUTR) $(`#calc [data-v="${k}"]`, body).textContent = fmt(k, v[k]);
      $('#savePortion', body).disabled = !(g > 0);
    };
    gramsEl.addEventListener('input', update);
    update();
    if (!editing) setTimeout(() => { gramsEl.focus(); gramsEl.select(); }, 250);
    $('.quick', body).addEventListener('click', (ev) => {
      const g = ev.target.closest('[data-g]')?.dataset.g;
      if (g) { gramsEl.value = g; update(); }
    });
    $('#savePortion', body).addEventListener('click', () => {
      const grams = num(gramsEl.value);
      if (!(grams > 0)) return;
      const mealId = $('#meal', body).value;
      const day = getDay(current, true);
      if (editing) {
        const e = day.entries.find((x) => x.id === entry.id);
        if (e) { e.grams = grams; e.meal = mealId; }
      } else {
        day.entries.push({
          id: uid(), meal: mealId, name: p.name, brand: p.brand || '', barcode: p.barcode || '',
          productKey: p.key, grams, per100: { ...p.per100 }, ts: Date.now(),
        });
        if (p.key && !db.products[p.key]) {
          db.products[p.key] = { name: p.name, brand: p.brand || '', barcode: p.barcode || '', per100: { ...p.per100 }, source: p.source || 'manual', image: p.image || '' };
        }
        if (p.key && db.products[p.key]) {
          db.products[p.key].lastUsed = Date.now();
          db.products[p.key].lastGrams = grams;
        }
      }
      save(); render(); closeSheet();
      toast(editing ? 'Salvat' : `Adăugat: ${p.name} (${fmt('g', grams)} g)`);
    });
    $('#delEntry', body)?.addEventListener('click', () => {
      const day = getDay(current, true);
      const idx = day.entries.findIndex((x) => x.id === entry.id);
      if (idx < 0) return;
      const [removed] = day.entries.splice(idx, 1);
      save(); render(); closeSheet();
      toastUndo('Șters din jurnal', () => { getDay(current, true).entries.splice(idx, 0, removed); save(); render(); });
    });
    $('#editProd', body)?.addEventListener('click', () => openManual({ meal: $('#meal', body).value, prefill: p, push: true }));
  }, { push });
}

function toastUndo(msg, undo) {
  const t = $('#toast');
  t.innerHTML = `${esc(msg)} &nbsp;<u style="pointer-events:auto;cursor:pointer;font-weight:700">Anulează</u>`;
  t.classList.add('show');
  const u = t.querySelector('u');
  u.onclick = () => { undo(); t.classList.remove('show'); };
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), 5000);
}

// ---------- Produs nou / corectare valori (la 100 g) ----------
function openManual({ meal, prefill = {}, notice = '', warn = false, push = false, afterSave = null }) {
  const pp = prefill.per100 || {};
  const html = `
    ${notice ? `<div class="notice ${warn ? 'warn' : ''}">${esc(notice)}</div>` : ''}
    <form id="manualForm" novalidate>
      <label class="field"><span>Nume produs *</span>
        <input class="input" name="name" value="${esc(prefill.name || '')}" required autocomplete="off"></label>
      <div class="grid2">
        <label class="field"><span>Marcă</span><input class="input" name="brand" value="${esc(prefill.brand || '')}" autocomplete="off"></label>
        <label class="field"><span>Cod de bare</span><input class="input" name="barcode" inputmode="numeric" value="${esc(prefill.barcode || '')}" autocomplete="off"></label>
      </div>
      <div class="section-title">Valori nutriționale la 100 g</div>
      <div class="grid2">
        ${NUTR.map(({ k, label, unit }) => `<label class="field"><span>${label} (${unit})</span>
          <input class="input" name="${k}" inputmode="decimal" value="${inputVal(pp[k])}" placeholder="0" autocomplete="off"></label>`).join('')}
      </div>
      <p class="hint">Dacă lași caloriile goale, le calculez din macronutrienți (4 kcal/g carbohidrați și proteine, 9 kcal/g grăsimi).</p>
      <button class="btn primary block" type="submit">Salvează produsul</button>
    </form>`;
  openSheet(prefill.key ? 'Corectează produsul' : 'Produs nou', html, (body) => {
    const form = $('#manualForm', body);
    const F = form.elements;
    if (!prefill.name) setTimeout(() => F.name.focus(), 250);
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const name = F.name.value.trim();
      if (!name) { F.name.focus(); toast('Scrie numele produsului'); return; }
      const per100 = {};
      for (const { k } of MACROS) per100[k] = Math.max(0, num(F[k].value) || 0);
      const kcal = num(F.kcal.value);
      per100.kcal = kcal !== null ? Math.max(0, kcal) : Math.round(per100.carbs * 4 + per100.protein * 4 + per100.fat * 9);
      if (!per100.kcal && !per100.carbs && !per100.protein && !per100.fat) {
        toast('Completează cel puțin o valoare nutrițională'); return;
      }
      for (const { k } of MACROS) if (per100[k] > 100) { toast('Valorile la 100 g nu pot depăși 100 g'); return; }
      const barcode = F.barcode.value.replace(/\D/g, '');
      // cheia: codul de bare (ca la următoarea scanare să fie găsit) sau un id local
      let key = barcode || (prefill.key && !prefill.key.match(/^\d+$/) ? prefill.key : 'm:' + uid());
      if (prefill.key && prefill.key !== key && db.products[prefill.key]) delete db.products[prefill.key];
      const product = {
        name, brand: F.brand.value.trim(), barcode, per100,
        source: 'manual', image: prefill.image || '',
        lastUsed: Date.now(), lastGrams: prefill.lastGrams,
      };
      db.products[key] = product;
      save();
      toast('Produs salvat');
      if (afterSave) afterSave();
      else openPortion({ product: { key, ...product }, meal });
    });
  }, { push });
}

// ---------- Căutare cod de bare ----------
function offProduct(p, code) {
  const n = p.nutriments || {};
  const g = (...keys) => { for (const k of keys) { const v = num(n[k]); if (v !== null) return v; } return null; };
  let kcal = g('energy-kcal_100g');
  if (kcal === null) { const kj = g('energy-kj_100g', 'energy_100g'); if (kj !== null) kcal = kj / 4.184; }
  const str = (v) => (typeof v === 'string' ? v : '');
  let brand = Array.isArray(p.brands) ? p.brands[0] : str(p.brands).split(',')[0];
  brand = String(brand || '').replace(/^[a-z]{2}:/, '').trim();
  return {
    name: (str(p.product_name_ro) || str(p.product_name) || str(p.generic_name)).trim(),
    brand,
    barcode: String(code || p.code || '').replace(/\D/g, ''),
    image: str(p.image_front_small_url),
    per100: { kcal, carbs: g('carbohydrates_100g'), protein: g('proteins_100g'), fat: g('fat_100g') },
  };
}

async function searchOFF(q) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const url = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&page_size=25&fields=code,product_name,product_name_ro,generic_name,brands,nutriments,image_front_small_url`;
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    return (j.hits || []).map((h) => offProduct(h)).filter((p) => p.name);
  } finally { clearTimeout(timer); }
}

async function fetchOFF(code) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=code,product_name,product_name_ro,generic_name,brands,nutriments,image_front_small_url`;
    const r = await fetch(url, { signal: ctrl.signal });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json();
    if (j.status !== 1 || !j.product) return null;
    return offProduct(j.product, code);
  } finally { clearTimeout(timer); }
}

async function lookup(code, meal) {
  code = String(code).replace(/\D/g, '');
  if (!code) return;
  // 1) produsele tale (inclusiv cele adăugate manual)
  if (db.products[code]) {
    openPortion({ product: { key: code, ...db.products[code] }, meal, push: true });
    toast('Găsit în produsele tale');
    return;
  }
  // 2) Open Food Facts
  openSheet('Caut produsul…', `<div class="spinner"></div><p class="muted" style="text-align:center">Cod ${esc(code)}</p>`, null, { push: true });
  let found;
  try {
    found = await fetchOFF(code);
  } catch (e) {
    console.warn(e);
    if (sheet.hidden) return;
    sheetStack.pop();
    openManual({ meal, push: true, prefill: { barcode: code }, warn: true,
      notice: 'Nu am putut verifica produsul online (fără internet?). Introdu valorile de pe etichetă, la 100 g.' });
    return;
  }
  if (sheet.hidden) return; // utilizatorul a închis între timp
  sheetStack.pop(); // scoate ecranul de încărcare
  if (!found) {
    openManual({ meal, push: true, prefill: { barcode: code }, warn: true,
      notice: 'Produsul nu a fost găsit în baza de date. Introdu valorile de pe etichetă, la 100 g — data viitoare îl recunosc automat.' });
    return;
  }
  const v = found.per100;
  const complete = v.kcal !== null && v.carbs !== null && v.protein !== null && v.fat !== null && found.name;
  if (!complete) {
    openManual({ meal, push: true, prefill: found, warn: true,
      notice: 'Am găsit produsul, dar îi lipsesc unele valori. Completează-le de pe etichetă (la 100 g).' });
    return;
  }
  for (const { k } of NUTR) v[k] = Math.round(v[k] * 10) / 10;
  const product = { ...found, source: 'off', lastUsed: Date.now() };
  db.products[code] = product;
  save();
  openPortion({ product: { key: code, ...product }, meal, push: true });
}

// ---------- Scanner ----------
let scanCtl = null;
function stopScanner() {
  if (scanCtl) { try { scanCtl.stop(); } catch {} scanCtl = null; }
}

async function startScanner(video, status, onCode) {
  stopScanner();
  const ctl = { stopped: false, stop() { this.stopped = true; } };
  scanCtl = ctl;
  const done = (code) => {
    if (ctl.stopped) return;
    if (navigator.vibrate) navigator.vibrate(60);
    stopScanner();
    onCode(code);
  };

  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    status.textContent = 'Camera funcționează doar dacă aplicația e deschisă prin HTTPS. Poți introduce codul manual mai jos.';
    return;
  }
  const constraints = { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false };

  try {
    let native = false;
    if ('BarcodeDetector' in window) {
      try {
        const fm = await window.BarcodeDetector.getSupportedFormats();
        native = ['ean_13', 'ean_8', 'upc_a'].some((f) => fm.includes(f));
      } catch {}
    }

    if (native) {
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      ctl.stop = function () { this.stopped = true; stream.getTracks().forEach((t) => t.stop()); video.srcObject = null; };
      if (ctl.stopped || scanCtl !== ctl) { ctl.stop(); return; }
      video.srcObject = stream;
      await video.play();
      const fm = await window.BarcodeDetector.getSupportedFormats();
      const det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf'].filter((f) => fm.includes(f)) });
      status.textContent = 'Îndreaptă camera spre codul de bare';
      const tick = async () => {
        if (ctl.stopped) return;
        try {
          if (video.readyState >= 2) {
            const codes = await det.detect(video);
            if (codes.length) return done(codes[0].rawValue);
          }
        } catch {}
        setTimeout(tick, 120);
      };
      tick();
    } else {
      // iPhone / browsere fără BarcodeDetector: folosesc biblioteca ZXing
      status.textContent = 'Pornesc scannerul…';
      const { BrowserMultiFormatReader } = await import('https://cdn.jsdelivr.net/npm/@zxing/browser@0.1.5/+esm');
      if (ctl.stopped || scanCtl !== ctl) return;
      const reader = new BrowserMultiFormatReader();
      const controls = await reader.decodeFromConstraints(constraints, video, (result) => {
        if (result) done(result.getText());
      });
      ctl.stop = function () { this.stopped = true; try { controls.stop(); } catch {} };
      if (scanCtl !== ctl) { ctl.stop(); return; }
      status.textContent = 'Îndreaptă camera spre codul de bare';
    }
  } catch (e) {
    console.warn(e);
    if (ctl.stopped) return;
    status.textContent = e?.name === 'NotAllowedError'
      ? 'Accesul la cameră a fost refuzat. Permite-l din setările browserului sau introdu codul manual.'
      : e?.name === 'NotFoundError'
        ? 'Nu am găsit nicio cameră. Introdu codul manual.'
        : 'Nu am putut porni camera. Introdu codul manual mai jos.';
  }
}

function openScanner(meal = defaultMeal(), push = false) {
  const html = `
    <div class="scanner">
      <video playsinline muted autoplay></video>
      <div class="scan-frame"></div><div class="scan-line"></div>
    </div>
    <p class="muted" id="scanStatus">Pornesc camera…</p>
    <form class="row" id="codeForm">
      <input class="input" name="code" inputmode="numeric" placeholder="sau scrie codul de bare" autocomplete="off">
      <button class="btn primary" type="submit">Caută</button>
    </form>
    <label class="field" style="margin-top:12px"><span>Adaug la</span>
      <select class="input" id="scanMeal">${MEALS.map((m) => `<option value="${m.id}" ${m.id === meal ? 'selected' : ''}>${m.name}</option>`).join('')}</select>
    </label>`;
  openSheet('Scanează codul de bare', html, (body) => {
    const mealSel = $('#scanMeal', body);
    startScanner($('video', body), $('#scanStatus', body), (code) => lookup(code, mealSel.value));
    $('#codeForm', body).addEventListener('submit', (ev) => {
      ev.preventDefault();
      const code = ev.target.code.value.replace(/\D/g, '');
      if (code.length < 6) { toast('Cod de bare invalid'); return; }
      stopScanner();
      lookup(code, mealSel.value);
    });
  }, { push });
}

// ---------- Obiective ----------
function openGoals() {
  const own = db.days[current]?.goals;
  const g = goalsFor(current);
  const html = `
    <p class="muted" style="margin-top:0">${own
      ? `Ziua <b>${esc(dateLabel(current))}</b> are obiective proprii.`
      : `Ziua <b>${esc(dateLabel(current))}</b> folosește obiectivele implicite.`}</p>
    <form id="goalsForm" novalidate>
      <div class="grid2">
        ${NUTR.map(({ k, label, unit }) => `<label class="field"><span>${label} (${unit})</span>
          <input class="input" name="${k}" inputmode="decimal" value="${inputVal(g[k])}" autocomplete="off"></label>`).join('')}
      </div>
      <p class="hint" id="macroKcal"></p>
      <div class="stack">
        <button class="btn primary block" type="submit" data-scope="day">Salvează doar pentru ${esc(dateLabel(current).toLowerCase())}</button>
        <button class="btn block" type="submit" data-scope="default">Salvează ca implicit (toate zilele)</button>
        ${own ? '<button class="btn danger block" type="button" id="resetDay">Revino la obiectivele implicite</button>' : ''}
      </div>
    </form>`;
  openSheet('Obiectivele zilei', html, (body) => {
    const form = $('#goalsForm', body);
    const info = () => {
      const F = form.elements;
      const c = num(F.carbs.value) || 0, p = num(F.protein.value) || 0, f = num(F.fat.value) || 0;
      const k = c * 4 + p * 4 + f * 9;
      $('#macroKcal', body).textContent = k ? `Macronutrienții aleși înseamnă ~${fmt('kcal', k)} kcal (C ${Math.round(c * 400 / k)}% · P ${Math.round(p * 400 / k)}% · G ${Math.round(f * 900 / k)}%).` : '';
    };
    form.addEventListener('input', info); info();
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const scope = ev.submitter?.dataset.scope || 'day';
      const goals = {};
      for (const { k } of NUTR) {
        const v = num(form.elements[k].value);
        if (v === null || v < 0) { toast('Completează toate obiectivele'); form.elements[k].focus(); return; }
        goals[k] = v;
      }
      if (scope === 'default') {
        db.settings.goals = goals;
        if (db.days[current]) delete db.days[current].goals;
        toast('Obiective implicite salvate');
      } else {
        getDay(current, true).goals = goals;
        toast('Obiective salvate pentru ' + dateLabel(current).toLowerCase());
      }
      save(); render(); closeSheet();
    });
    $('#resetDay', body)?.addEventListener('click', () => {
      delete db.days[current].goals;
      save(); render(); closeSheet();
      toast('Ziua folosește acum obiectivele implicite');
    });
  });
}

// ---------- Greutate ----------
function weightEntries() {
  return Object.entries(db.weights).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, kg]) => ({ k, kg }));
}
function weightAt(key) {
  let last = null;
  for (const e of weightEntries()) { if (e.k <= key) last = e; else break; }
  return last;
}
const daysBetween = (a, b) => Math.round((dateOf(b) - dateOf(a)) / 86400000);
const shortDate = (key) => dateOf(key).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' });
const kgFmt = (v) => nf1.format(v);
const signed = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + nf1.format(Math.abs(v));

/** ritmul (kg/săptămână) din cântăririle ultimelor 28 de zile – regresie liniară */
function weeklyRate(upTo) {
  const pts = weightEntries().filter((e) => e.k <= upTo && daysBetween(e.k, upTo) <= 28);
  if (pts.length < 3 || daysBetween(pts[0].k, pts[pts.length - 1].k) < 6) return null;
  const xs = pts.map((p) => daysBetween(pts[0].k, p.k)), ys = pts.map((p) => p.kg);
  const mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
  let num_ = 0, den = 0;
  xs.forEach((x, i) => { num_ += (x - mx) * (ys[i] - my); den += (x - mx) ** 2; });
  return den ? (num_ / den) * 7 : null;
}

function weightChart(points, goal, { h = 150, labels = true } = {}) {
  const W = 320, H = h, padL = labels ? 34 : 4, padR = 8, padT = 10, padB = labels ? 20 : 6;
  if (!points.length) return '';
  const vals = points.map((p) => p.kg).concat(goal ? [goal] : []);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = Math.max((hi - lo) * 0.15, 0.5);
  lo -= pad; hi += pad;
  const span = Math.max(daysBetween(points[0].k, points[points.length - 1].k), 1);
  const X = (k) => points.length === 1 ? (padL + W - padR) / 2 : padL + (daysBetween(points[0].k, k) / span) * (W - padL - padR);
  const Y = (v) => padT + (1 - (v - lo) / (hi - lo)) * (H - padT - padB);
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${X(p.k).toFixed(1)},${Y(p.kg).toFixed(1)}`).join('');
  let s = `<svg class="wchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Evoluția greutății">`;
  if (labels) {
    for (const v of [hi - pad, lo + pad]) {
      s += `<line class="grid" x1="${padL}" x2="${W - padR}" y1="${Y(v)}" y2="${Y(v)}"></line><text x="${padL - 4}" y="${Y(v) + 3}" text-anchor="end">${kgFmt(v)}</text>`;
    }
    s += `<text x="${padL}" y="${H - 4}">${shortDate(points[0].k)}</text>`;
    if (points.length > 1) s += `<text x="${W - padR}" y="${H - 4}" text-anchor="end">${shortDate(points[points.length - 1].k)}</text>`;
  }
  if (goal) s += `<line class="wg" x1="${padL}" x2="${W - padR}" y1="${Y(goal)}" y2="${Y(goal)}"></line>${labels ? `<text class="wgt" x="${W - padR}" y="${Y(goal) - 4}" text-anchor="end">obiectiv ${kgFmt(goal)}</text>` : ''}`;
  s += `<path class="wl" d="${path}"></path>`;
  if (points.length <= 60) s += points.map((p) => `<circle class="wp" cx="${X(p.k).toFixed(1)}" cy="${Y(p.kg).toFixed(1)}" r="${labels ? 3.2 : 2.4}"></circle>`).join('');
  return s + '</svg>';
}

function renderWeight() {
  const el = $('#weightCard');
  const list = weightEntries();
  const goal = db.settings.weightGoal;
  const has = db.weights[current] !== undefined;
  const dl = dateLabel(current).toLowerCase();
  const btn = `<button class="btn ${has ? '' : 'primary'} block" data-wact="weigh">${has ? `✎ Modifică greutatea de ${esc(dl)}` : `⚖ Cântărește-te ${current === todayKey() ? 'azi' : '– ' + esc(dl)}`}</button>`;
  if (!list.length) {
    el.innerHTML = `<div class="meal-head"><h3>Greutate</h3></div>
      <p class="muted">Cântărește-te zilnic (ideal dimineața) ca să vezi evoluția și cât mai ai până la obiectiv.</p>${btn}`;
    return;
  }
  const cur = weightAt(current);
  if (!cur) {
    el.innerHTML = `<div class="meal-head"><h3>Greutate</h3></div><p class="muted">Nicio cântărire până la această dată.</p>${btn}`;
    return;
  }
  const start = list[0];
  const fromStart = cur.kg - start.kg;
  let goalHtml = '';
  if (goal) {
    const left = cur.kg - goal;
    const total = start.kg - goal;
    const reached = total === 0 ? Math.abs(left) < 0.05 : (total > 0 ? left <= 0 : left >= 0);
    const prog = total === 0 ? 1 : Math.max(0, Math.min(1, (start.kg - cur.kg) / total));
    goalHtml = `<div class="macro" style="margin-top:8px">
      <div class="macro-top"><span>${reached ? '🎉 Obiectiv atins!' : `Mai ai <b>${kgFmt(Math.abs(left))} kg</b> până la ${kgFmt(goal)} kg`}</span><span>${Math.round(prog * 100)}%</span></div>
      <div class="bar"><i style="width:${prog * 100}%;background:var(--accent)"></i></div></div>`;
  }
  const recent = list.filter((e) => e.k <= current && daysBetween(e.k, current) <= 30);
  el.innerHTML = `<div class="meal-head"><h3>Greutate</h3><span class="meal-kcal">${goal ? 'obiectiv ' + kgFmt(goal) + ' kg' : ''}</span></div>
    <div class="wrow">
      <div><span class="weight-big">${kgFmt(cur.kg)}</span> kg
        <div class="muted">${cur.k === current ? esc(dateLabel(cur.k)) : 'ultima: ' + esc(dateLabel(cur.k))}${list.length > 1 ? ` · ${signed(fromStart)} kg de la început` : ''}</div></div>
    </div>
    ${goalHtml}
    ${recent.length > 1 ? weightChart(recent, null, { h: 60, labels: false }) : ''}
    <div style="margin-top:10px" class="row">${btn}<button class="btn" data-wact="open" aria-label="Istoric greutate">📈</button></div>`;
}

function openWeight({ range = 90 } = {}) {
  const list = weightEntries();
  const goal = db.settings.weightGoal;
  const own = db.weights[current];
  const dl = dateLabel(current);
  const shown = range ? list.filter((e) => daysBetween(e.k, current) <= range && e.k <= current) : list.filter((e) => e.k <= current);
  const rate = weeklyRate(current);
  const cur = weightAt(current);
  let rateHtml = '';
  if (rate !== null) {
    rateHtml = `<p class="muted">Ritm în ultimele 4 săptămâni: <b>${signed(rate)} kg/săptămână</b>`;
    if (goal && cur && Math.abs(rate) >= 0.05 && Math.sign(goal - cur.kg) === Math.sign(rate) && Math.abs(goal - cur.kg) >= 0.1) {
      const weeks = Math.abs(goal - cur.kg) / Math.abs(rate);
      const eta = new Date(dateOf(current).getTime() + weeks * 7 * 86400000);
      rateHtml += ` · la ritmul ăsta atingi obiectivul în ~${Math.round(weeks)} săpt. (${eta.toLocaleDateString('ro-RO', { day: 'numeric', month: 'short', year: 'numeric' })})`;
    }
    rateHtml += '</p>';
  }
  const rows = list.slice().reverse().map((e, i, arr) => {
    const prev = arr[i + 1];
    const d = prev ? e.kg - prev.kg : null;
    return `<div class="list-item">
      <div class="grow"><div class="t">${kgFmt(e.kg)} kg</div><div class="s">${esc(dateLabel(e.k))}${d !== null ? ` · ${signed(d)} kg` : ''}</div></div>
      <button class="icon-btn small" data-wdel="${e.k}" aria-label="Șterge cântărirea din ${esc(dateLabel(e.k))}">🗑</button>
    </div>`;
  }).join('');

  const html = `
    <form id="wForm" novalidate>
      <label class="field"><span>Greutatea de ${esc(dl.toLowerCase())} (kg)</span>
        <div class="row"><input class="input" name="kg" inputmode="decimal" value="${inputVal(own)}" placeholder="${cur ? inputVal(cur.kg) : 'ex. 80,5'}" autocomplete="off">
        <button class="btn primary" type="submit">Salvează</button></div></label>
    </form>
    <form id="wgForm" novalidate>
      <label class="field"><span>Greutatea țintă (kg)</span>
        <div class="row"><input class="input" name="goal" inputmode="decimal" value="${inputVal(goal)}" placeholder="ex. 75" autocomplete="off">
        <button class="btn" type="submit">Setează</button></div></label>
    </form>
    ${list.length ? `
      <div class="section-title">Evoluție</div>
      <div class="quick seg">${[[30, '30 zile'], [90, '90 zile'], [0, 'Tot']].map(([r, l]) => `<button data-range="${r}" class="${r === range ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${shown.length ? weightChart(shown, goal) : '<p class="muted">Nicio cântărire în perioada aleasă.</p>'}
      ${rateHtml}
      <div class="section-title">Cântăriri</div>${rows}` : ''}`;
  openSheet('Greutate', html, (body) => {
    if (own === undefined) { const inp = $('#wForm', body).elements.kg; setTimeout(() => inp.isConnected && inp.focus(), 250); }
    $('#wForm', body).addEventListener('submit', (ev) => {
      ev.preventDefault();
      const kg = num(ev.target.elements.kg.value);
      if (kg === null || kg < 20 || kg > 400) { toast('Scrie o greutate validă (kg)'); return; }
      db.weights[current] = Math.round(kg * 10) / 10;
      save(); render(); closeSheet();
      toast(`Salvat: ${kgFmt(kg)} kg`);
    });
    $('#wgForm', body).addEventListener('submit', (ev) => {
      ev.preventDefault();
      const v = ev.target.elements.goal.value.trim();
      const kg = num(v);
      if (v && (kg === null || kg < 20 || kg > 400)) { toast('Scrie o greutate țintă validă (kg)'); return; }
      db.settings.weightGoal = v ? Math.round(kg * 10) / 10 : null;
      save(); render();
      toast(v ? `Obiectiv: ${kgFmt(kg)} kg` : 'Obiectiv șters');
      openWeight({ range });
    });
    body.addEventListener('click', (ev) => {
      const r = ev.target.closest('[data-range]')?.dataset.range;
      if (r !== undefined) return openWeight({ range: +r });
      const k = ev.target.closest('[data-wdel]')?.dataset.wdel;
      if (k) {
        const old = db.weights[k];
        delete db.weights[k];
        save(); render(); openWeight({ range });
        toastUndo('Cântărire ștearsă', () => { db.weights[k] = old; save(); render(); if (!sheet.hidden) openWeight({ range }); });
      }
    });
  });
}

// ---------- Setări ----------
function openSettings() {
  const prods = productsSorted();
  const html = `
    <div class="section-title" style="margin-top:0">Copie de siguranță</div>
    <p class="muted">Datele sunt salvate doar pe acest telefon. Exportă-le din când în când.</p>
    <div class="actions-row">
      <button class="btn" id="exportBtn">⬇ Exportă</button>
      <label class="btn" style="text-align:center">⬆ Importă<input type="file" id="importFile" accept="application/json,.json" hidden></label>
    </div>
    <div class="section-title">Ziua curentă</div>
    <button class="btn block" id="copyPrev">Copiază alimentele de ieri în ${esc(dateLabel(current).toLowerCase())}</button>
    <div class="section-title">Produsele tale (${prods.length})</div>
    <div id="prodManage">${prods.length ? prods.map((p) => `
      <div class="list-item">
        <div class="grow"><div class="t">${esc(p.name)}</div>
        <div class="s">${p.barcode ? esc(p.barcode) + ' · ' : ''}${fmt('kcal', p.per100.kcal)} kcal · C ${fmt('carbs', p.per100.carbs)} · P ${fmt('protein', p.per100.protein)} · G ${fmt('fat', p.per100.fat)}</div></div>
        <button class="icon-btn small" data-edit="${esc(p.key)}" aria-label="Editează">✎</button>
        <button class="icon-btn small" data-del="${esc(p.key)}" aria-label="Șterge">🗑</button>
      </div>`).join('') : '<p class="muted">Niciun produs salvat încă.</p>'}</div>`;
  openSheet('Setări', html, (body) => {
    $('#exportBtn', body).addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(db, null, 1)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `calorii-backup-${todayKey()}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    });
    $('#importFile', body).addEventListener('change', async (ev) => {
      const f = ev.target.files[0];
      if (!f) return;
      try {
        const d = JSON.parse(await f.text());
        if (!d || typeof d.days !== 'object') throw new Error('format');
        if (!confirm('Importul înlocuiește toate datele actuale de pe telefon. Continui?')) return;
        localStorage.setItem(STORE_KEY, JSON.stringify(d));
        db = load(); save(); render(); closeSheet();
        toast('Date importate');
      } catch { toast('Fișierul nu este o copie validă'); }
    });
    $('#copyPrev', body).addEventListener('click', () => {
      const prev = getDay(shiftKey(current, -1)).entries;
      if (!prev.length) { toast('Ziua anterioară e goală'); return; }
      const day = getDay(current, true);
      for (const e of prev) day.entries.push({ ...e, per100: { ...e.per100 }, id: uid(), ts: Date.now() });
      save(); render(); closeSheet();
      toast(`Copiate ${prev.length} alimente`);
    });
    $('#prodManage', body).addEventListener('click', (ev) => {
      const del = ev.target.closest('[data-del]')?.dataset.del;
      const edit = ev.target.closest('[data-edit]')?.dataset.edit;
      if (del && confirm(`Ștergi „${db.products[del]?.name}” din produsele tale? (Jurnalul rămâne neschimbat.)`)) {
        delete db.products[del]; save(); openSettings();
      }
      if (edit) openManual({ meal: defaultMeal(), prefill: { key: edit, ...db.products[edit] }, push: true, afterSave: openSettings });
    });
  });
}

// ---------- Evenimente ----------
$('#prevDay').addEventListener('click', () => { current = shiftKey(current, -1); render(); });
$('#nextDay').addEventListener('click', () => { current = shiftKey(current, 1); render(); });
$('#datePicker').addEventListener('change', (ev) => { if (ev.target.value) { current = ev.target.value; render(); } });
$('#goalsBtn').addEventListener('click', openGoals);
$('#weightCard').addEventListener('click', (ev) => { if (ev.target.closest('[data-wact]')) openWeight(); });
$('#settingsBtn').addEventListener('click', openSettings);
$('#addBtn').addEventListener('click', () => openAdd());
$('#scanBtn').addEventListener('click', () => openScanner());
$('#meals').addEventListener('click', (ev) => {
  const add = ev.target.closest('[data-add]')?.dataset.add;
  if (add) return openAdd(add);
  const go = ev.target.closest('[data-goto]')?.dataset.goto;
  if (go) { current = go; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  const id = ev.target.closest('[data-entry]')?.dataset.entry;
  if (id) {
    const e = getDay(current).entries.find((x) => x.id === id);
    if (e) openPortion({ product: { key: e.productKey, name: e.name, brand: e.brand, barcode: e.barcode, per100: e.per100, image: db.products[e.productKey]?.image }, meal: e.meal, entry: e });
  }
});
// când aplicația revine în prim-plan a doua zi, sare la ziua curentă
let lastToday = todayKey();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && todayKey() !== lastToday) {
    if (current === lastToday) current = todayKey();
    lastToday = todayKey();
    render();
  }
  if (document.visibilityState === 'hidden') stopScanner();
});
window.addEventListener('storage', (ev) => { if (ev.key === STORE_KEY) { db = load(); render(); } });

render();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW', e));
}
