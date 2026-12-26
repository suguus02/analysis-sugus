// SCRIMS · piezas comunes de la página de jugadores (index.html) y la del coach (panel.html)
const SB = 'https://bwwboxtbmpfkwzathwrk.supabase.co', SBK = 'sb_publishable_BO-RohlieDUKF4y3jX-Mqw_v0hIqjq6';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('scrims:' + k)); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem('scrims:' + k) : localStorage.setItem('scrims:' + k, JSON.stringify(v)); } catch { /* */ } },
};
async function call(body, token) {
  const r = await fetch(SB + '/functions/v1/scrims', { method: 'POST', cache: 'no-store',
    headers: { 'Content-Type': 'application/json', apikey: SBK, ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body) });
  return r.json();
}

// ── fechas: todo se guarda en UTC y se enseña con la hora del equipo ──
const US = /^America\/(New_York|Chicago|Denver|Los_Angeles)$/;
const ZONES = [['America/New_York', 'EST'], ['America/Sao_Paulo', 'BRT'], ['America/Argentina/Buenos_Aires', 'ART'], ['America/Santiago', 'CLT'], ['America/Bogota', 'COT'], ['America/Lima', 'PET']];
const DEVICE_TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;
function parts(at, tz) {
  const o = {};
  for (const p of new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(at))) o[p.type] = p.value;
  return { date: `${o.year}-${o.month}-${o.day}`, h: +o.hour, m: +o.minute, time: `${o.hour}:${o.minute}` };
}
function toUTC(date, h, m, tz) {
  const want = Date.parse(`${date}T00:00:00Z`) + (h * 60 + m) * 6e4;
  let t = want;
  for (let i = 0; i < 2; i++) { const p = parts(t, tz); t += want - Date.parse(`${p.date}T${p.time}:00Z`); }
  return t;
}
const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const dayIndex = (d) => (new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7;
const fmtDay = (d, lang, o) => new Intl.DateTimeFormat(lang, { timeZone: 'UTC', ...o }).format(new Date(d + 'T00:00:00Z'));
// los días de la semana, en brasileño para SA y en inglés para NA
const PT = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
const wday = (d, team, short) => team === 'sa' ? (short ? PT[dayIndex(d)].slice(0, 3) : PT[dayIndex(d)]) : fmtDay(d, 'en-US', { weekday: short ? 'short' : 'long' });
const hhmm = (h, m, h12) => h12 ? `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h % 24 < 12 ? 'AM' : 'PM'}` : `${String(h % 24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
const clock = (at, tz, h12 = US.test(tz)) => { const p = parts(at, tz); return hhmm(p.h, p.m, h12); };
function zoneName(tz, at) {
  const z = ZONES.find((x) => x[0] === tz);
  if (z && !US.test(tz)) return z[1];
  return new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'short' }).formatToParts(new Date(at)).find((p) => p.type === 'timeZoneName').value;
}
const sameClock = (a, b, at) => { const x = parts(at, a), y = parts(at, b); return x.date === y.date && x.time === y.time; };
function weekLabel(w, lang) {
  const e = addDays(w, 6), same = w.slice(0, 7) === e.slice(0, 7);
  return lang === 'es' ? `${fmtDay(w, 'es', same ? { day: 'numeric' } : { day: 'numeric', month: 'short' })} – ${fmtDay(e, 'es', { day: 'numeric', month: 'short' })}`
    : `${fmtDay(w, 'en-US', { month: 'short', day: 'numeric' })} – ${fmtDay(e, 'en-US', same ? { day: 'numeric' } : { month: 'short', day: 'numeric' })}`;
}

// ── scrims de 1:30 h, cuadrícula hora a hora, 2 h entre inicios ──
const DUR = 90, GAP = 120, STEP = 1;
const blocks = (t) => { const r = []; for (let h = t.from; h < t.to; h += STEP) r.push(h); return r; };
// huecos que pisa una scrim que empieza en el minuto m del día
const hits = (t, m) => blocks(t).filter((h) => h * 60 < m + DUR && (h + STEP) * 60 > m);
const plus = (at, min) => new Date(at).getTime() + min * 6e4;
function range(at, tz, h12 = US.test(tz)) {
  const a = clock(at, tz, h12), b = clock(plus(at, DUR), tz, h12);
  return h12 && a.slice(-2) === b.slice(-2) ? `${a.slice(0, -3)} – ${b}` : `${a} – ${b}`;
}
// ── colores del equipo ──
function lum(c) { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((x) => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }
function theme(c) {
  if (!/^#[0-9a-f]{6}$/.test(c || '')) return;
  const l = lum(c), r = document.documentElement.style;
  r.setProperty('--team', c); r.setProperty('--on', (l + .05) / .053 > 1.05 / (l + .05) ? '#0b0b0c' : '#ffffff');
  r.setProperty('--ink', l > .16 ? c : '#ffffff');   // un color muy oscuro no se leería sobre negro
}
const crest = (t, cls) => t.logo ? `<img class="${cls}" src="${esc(t.logo)}" alt="">` : '';

// ── notificaciones ──
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const STANDALONE = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const push = {
  // install: iPhone sin añadir a la pantalla de inicio · none: navegador sin avisos · denied/off/on
  async state() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return IOS && !STANDALONE ? 'install' : 'none';
    if (Notification.permission === 'denied') return 'denied';
    if (Notification.permission !== 'granted') return 'off';
    const reg = await navigator.serviceWorker.getRegistration();
    return reg && await reg.pushManager.getSubscription() ? 'on' : 'off';
  },
  async subscribe(vapid) {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') throw new Error('denied');
    await navigator.serviceWorker.register('sw.js');
    const reg = await navigator.serviceWorker.ready;
    const key = Uint8Array.from(atob(vapid.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    let s = await reg.pushManager.getSubscription();
    if (s && s.options.applicationServerKey && btoa(String.fromCharCode(...new Uint8Array(s.options.applicationServerKey))) !== btoa(String.fromCharCode(...key))) { await s.unsubscribe(); s = null; }
    return (s || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })).toJSON();
  },
  async current() { const reg = await navigator.serviceWorker?.getRegistration(); const s = reg && await reg.pushManager?.getSubscription(); return s ? s.toJSON() : null; },
};
let toastT;
function toast(t, bad) {
  const e = $('#toast'); e.textContent = t; e.className = 'on' + (bad ? ' bad' : '');
  clearTimeout(toastT); toastT = setTimeout(() => { e.className = ''; }, bad ? 5000 : 2600);
}
// solo toca la página si algo cambió de verdad, para que no parpadee
function paint(el, html) {
  if (el.__h === html) return;
  const i = $$('button', el).indexOf(document.activeElement);
  el.__h = html; el.innerHTML = html;
  if (i >= 0) $$('button', el)[i]?.focus({ preventScroll: true });
}
