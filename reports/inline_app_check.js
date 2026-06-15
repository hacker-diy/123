
/* ===== ЭКРАН БЛОКИРОВКИ ===== */
const SETTINGS = { codeLength: 4, unlockMethod: 'sos', attemptsToUnlock: 3 };
let currentInput = '', attemptCount = 0, sosArmed = false;

/* ===== СТАТУС-БАР: ВРЕМЯ ===== */
function updateTime() {
  const now = new Date();
  const t = String(now.getHours()).padStart(2,'0') + ':' + String(now.getMinutes()).padStart(2,'0');
  const elLock = document.getElementById('statusTimeLock');
  const elHome = document.getElementById('statusTimeHome');
  if (elLock) elLock.textContent = t;
  if (elHome) elHome.textContent = t;
}
updateTime();
setInterval(updateTime, 1000);

/* ===== БАТАРЕЯ (iOS-стиль) =====
   - белая заливка по объёму заряда
   - пустая область прозрачная
   - цифра тёмная поверх белой заливки; если заряд мал — становится светлой */
function paintBattery(level, charging) {
  const pct = Math.round(level * 100);
  ['Lock', 'Home'].forEach(suffix => {
    const label = document.getElementById('battLabel' + suffix);
    const fill = document.getElementById('battFill' + suffix);
    if (label) {
      label.textContent = pct;
      // если заливки мало (<35%) или красный low — цифра светлая, иначе тёмная на белом
      const lightDigit = pct < 35 || (pct <= 20 && !charging);
      label.classList.toggle('light', lightDigit);
    }
    if (fill) {
      fill.style.width = Math.max(4, pct) + '%';
      fill.classList.toggle('low', pct <= 20 && !charging);
      fill.classList.toggle('charging', charging);
    }
  });
}

if (navigator.getBattery) {
  navigator.getBattery().then(batt => {
    const refresh = () => paintBattery(batt.level, batt.charging);
    refresh();
    batt.addEventListener('levelchange', refresh);
    batt.addEventListener('chargingchange', refresh);
  }).catch(() => paintBattery(0.31, false));
} else {
  paintBattery(0.31, false);
}

/* ===== СЕТЬ / WI-FI ===== */
function updateNetwork() {
  const online = navigator.onLine;
  ['Lock', 'Home'].forEach(suffix => {
    const wifi = document.getElementById('wifi' + suffix);
    const sig = document.getElementById('sig' + suffix);
    if (wifi) wifi.style.opacity = online ? '1' : '0.35';
    if (sig) sig.style.opacity = online ? '1' : '0.5';
  });
}
updateNetwork();
window.addEventListener('online', updateNetwork);
window.addEventListener('offline', updateNetwork);

/* ===== ТОЧКИ ВВОДА ===== */
function buildDots() {
  const c = document.getElementById('dotsContainer');
  c.innerHTML = '';
  for (let i = 0; i < SETTINGS.codeLength; i++) {
    const d = document.createElement('div');
    d.className = 'dot';
    c.appendChild(d);
  }
}
buildDots();

function updateDots() {
  document.querySelectorAll('.dot').forEach((dot, i) => {
    dot.classList.toggle('filled', i < currentInput.length);
  });
}

function pressKey(num) {
  if (currentInput.length >= SETTINGS.codeLength) return;
  currentInput += num;
  updateDots();
  if (currentInput.length === SETTINGS.codeLength) setTimeout(checkCode, 300);
}

function deleteKey() {
  if (currentInput.length === 0) return;
  currentInput = currentInput.slice(0, -1);
  updateDots();
}

function checkCode() {
  attemptCount++;
  recordAttempt(currentInput);
  if (SETTINGS.unlockMethod === 'instant') { doUnlock(); return; }
  if (SETTINGS.unlockMethod === 'sos') {
    if (sosArmed) { sosArmed = false; doUnlock(); }
    else wrongPasswordAnimation();
    return;
  }
  if (SETTINGS.unlockMethod === 'attempts') {
    if (attemptCount >= SETTINGS.attemptsToUnlock) { doUnlock(); return; }
    wrongPasswordAnimation();
    return;
  }
}

function wrongPasswordAnimation() {
  const dots = document.getElementById('dotsContainer');
  dots.classList.add('wrong-animation');
  document.querySelectorAll('.dot').forEach(d => { d.style.background = '#ff3b30'; d.style.borderColor = '#ff3b30'; });
  setTimeout(() => {
    dots.classList.remove('wrong-animation');
    document.querySelectorAll('.dot').forEach(d => { d.style.background = ''; d.style.borderColor = ''; d.classList.remove('filled'); });
    currentInput = '';
  }, 600);
}

function doUnlock() {
  document.getElementById('unlockScreen').classList.add('show');
  renderHome();
}

function closeHome() {
  closeFolder();
  closeHsSettings();
  phone.classList.remove('edit', 'choosing-trigger', 'choosing-attempt', 'choosing-lock');
  document.getElementById('unlockScreen').classList.remove('show');
  resetScreen();
}

function resetScreen() {
  currentInput = ''; attemptCount = 0; sosArmed = false;
  updateDots();
}

/* ===== ФОН ЭКРАНА БЛОКИРОВКИ ===== */
async function changeBg(event) {
  const file = event.target.files[0];
  if (!file || !file.type || !file.type.startsWith('image/')) return;
  try {
    const imageData = await prepareImageDataURL(file, { maxSize: 1600, quality: 0.86 });
    if (!imageData) return;
    const wp = document.getElementById('wallpaper');
    wp.style.backgroundImage = `url('${imageData}')`;
    wp.style.backgroundSize = 'cover'; wp.style.backgroundPosition = 'center';
    safeStorageSet('lockBg', imageData);
  } finally {
    event.target.value = '';
  }
}

function resetBg() {
  const wp = document.getElementById('wallpaper');
  wp.style.backgroundImage = 'none';
  wp.style.background = '#000';
  safeStorageRemove('lockBg');
}

function changeKeySize(val) {
  document.documentElement.style.setProperty('--key-size', val + 'px');
  document.getElementById('sizeValue').textContent = val + ' px';
  safeStorageSet('keySize', val);
}

function setUnlockMethod(method, btn) {
  SETTINGS.unlockMethod = method;
  document.querySelectorAll('[data-method]').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  const hint = document.getElementById('methodHint');
  if (method === 'sos') hint.textContent = 'Нажмите SOS, затем введите код';
  else if (method === 'attempts') hint.textContent = 'Разблокировка после 3 попыток ввода';
  else if (method === 'instant') hint.textContent = 'Разблокировка с первого ввода';
  resetScreen();
}

function setStyle(style, btn) {
  document.body.classList.remove('style-ios', 'style-android');
  document.body.classList.add('style-' + style);
  document.querySelectorAll('[data-style]').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  const label = document.getElementById('topLabel');
  if (style === 'android') label.innerHTML = 'Введите PIN-код';
  else label.innerHTML = 'Смахните вверх для Face ID<br>или введите код-пароль';
}

function openSettings() { document.getElementById('settingsOverlay').classList.add('show'); }
function closeSettings() { document.getElementById('settingsOverlay').classList.remove('show'); }

/* ===== КНОПКА SOS ===== */
const sosKey = document.getElementById('sosKey');
let sosHoldTimer = null, sosLongPressed = false, sosTouchUsed = false;
function startSosHold() { sosLongPressed = false; sosHoldTimer = setTimeout(() => { sosLongPressed = true; toggleCodeLength(); }, 3000); }
function endSosHold() { clearTimeout(sosHoldTimer); if (!sosLongPressed) sosShortPress(); sosLongPressed = false; }
function cancelSosHold() { clearTimeout(sosHoldTimer); sosLongPressed = false; }
function sosShortPress() {
  if (SETTINGS.unlockMethod === 'sos') sosArmed = true;
  currentInput = ''; updateDots();
  sosKey.style.opacity = '0.3';
  setTimeout(() => sosKey.style.opacity = '1', 250);
}
function toggleCodeLength() {
  SETTINGS.codeLength = SETTINGS.codeLength === 4 ? 6 : 4;
  currentInput = ''; sosArmed = false; buildDots();
  sosKey.style.opacity = '0.3';
  setTimeout(() => sosKey.style.opacity = '1', 400);
}
sosKey.addEventListener('touchstart', (e) => { e.preventDefault(); sosTouchUsed = true; startSosHold(); }, {passive:false});
sosKey.addEventListener('touchend', (e) => { e.preventDefault(); endSosHold(); }, {passive:false});
sosKey.addEventListener('touchcancel', cancelSosHold);
sosKey.addEventListener('mousedown', () => { if (sosTouchUsed) return; startSosHold(); });
sosKey.addEventListener('mouseup', () => { if (sosTouchUsed) { sosTouchUsed = false; return; } endSosHold(); });
sosKey.addEventListener('mouseleave', cancelSosHold);

/* ===== КНОПКА «ОТМЕНИТЬ» ===== */
const cancelKey = document.getElementById('cancelKey');
let cancelHoldTimer = null, cancelLongPressed = false, cancelTouchUsed = false;
function startCancelHold() { cancelLongPressed = false; cancelHoldTimer = setTimeout(() => { cancelLongPressed = true; openSettings(); }, 2000); }
function endCancelHold() { clearTimeout(cancelHoldTimer); if (!cancelLongPressed) deleteKey(); cancelLongPressed = false; }
function cancelCancelHold() { clearTimeout(cancelHoldTimer); cancelLongPressed = false; }
cancelKey.addEventListener('touchstart', (e) => { e.preventDefault(); cancelTouchUsed = true; startCancelHold(); }, {passive:false});
cancelKey.addEventListener('touchend', (e) => { e.preventDefault(); endCancelHold(); }, {passive:false});
cancelKey.addEventListener('touchcancel', cancelCancelHold);
cancelKey.addEventListener('mousedown', () => { if (cancelTouchUsed) return; startCancelHold(); });
cancelKey.addEventListener('mouseup', () => { if (cancelTouchUsed) { cancelTouchUsed = false; return; } endCancelHold(); });
cancelKey.addEventListener('mouseleave', cancelCancelHold);

/* ===== КЛАВИАТУРА ===== */
document.addEventListener('keydown', (e) => {
  if (document.getElementById('settingsOverlay').classList.contains('show')) {
    if (e.key === 'Escape') closeSettings();
    return;
  }
  if (document.getElementById('unlockScreen').classList.contains('show')) {
    if (e.key === 'Escape') {
      if (document.getElementById('hsSettings').classList.contains('open')) closeHsSettings();
      else if (document.getElementById('folderView').classList.contains('open')) closeFolder();
      else closeHome();
    }
    return;
  }
  if (e.key >= '0' && e.key <= '9') pressKey(e.key);
  else if (e.key === 'Backspace') deleteKey();
  else if (e.key === 'Enter') sosShortPress();
});


/* ===== SAFE STORAGE / TEXT HELPERS =====
   Technical hardening only: no UI/visual behavior changes. */
const HOME_STATE_KEY = 'homeStateV1';
const HOME_BG_KEY = 'homeBg';

function safeStorageGet(key) {
  try { return localStorage.getItem(key); }
  catch (err) { return null; }
}

function safeStorageSet(key, value) {
  try { localStorage.setItem(key, value); return true; }
  catch (err) { return false; }
}

function safeStorageRemove(key) {
  try { localStorage.removeItem(key); }
  catch (err) {}
}

function safeJsonGet(key, fallback) {
  const raw = safeStorageGet(key);
  if (raw === null || raw === '') return fallback;
  try {
    const value = JSON.parse(raw);
    return value === null || value === undefined ? fallback : value;
  } catch (err) {
    safeStorageRemove(key);
    return fallback;
  }
}

function safeJsonSet(key, value) {
  try { return safeStorageSet(key, JSON.stringify(value)); }
  catch (err) { return false; }
}

function safeIntGet(key, fallback) {
  const value = parseInt(safeStorageGet(key), 10);
  return Number.isFinite(value) ? value : fallback;
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function escapeAttr(value) { return escapeHTML(value); }

function safeCssColor(value, fallback = '#333') {
  const str = String(value || '').trim();
  if (/^#[0-9a-f]{3,8}$/i.test(str)) return str;
  if (/^rgba?\([0-9.,%\s]+\)$/i.test(str)) return str;
  return fallback;
}

function isSafeImageSrc(value) {
  return typeof value === 'string' && /^data:image\/(png|jpe?g|gif|webp);base64,/i.test(value);
}

function safeImageSrc(value) { return isSafeImageSrc(value) ? value : ''; }

/* ===== SAFE IMAGE COMPRESSION =====
   Technical hardening only: keep uploaded images visually the same, but store smaller DataURLs. */
function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error('File read failed'));
    reader.readAsDataURL(file);
  });
}

function loadImageFromDataURL(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image decode failed'));
    img.src = dataUrl;
  });
}

function canvasToDataURL(canvas, mimeType, quality) {
  try {
    const out = canvas.toDataURL(mimeType, quality);
    return isSafeImageSrc(out) ? out : canvas.toDataURL('image/png');
  } catch (err) {
    return canvas.toDataURL('image/png');
  }
}

async function prepareImageDataURL(file, options = {}) {
  if (!file || !file.type || !file.type.startsWith('image/')) return '';
  const original = await fileToDataURL(file);
  if (!isSafeImageSrc(original)) return '';

  const maxSize = options.maxSize || 1600;
  const quality = options.quality ?? 0.86;
  const mimeType = options.mimeType || 'image/webp';

  try {
    const img = await loadImageFromDataURL(original);
    const naturalWidth = img.naturalWidth || img.width || 1;
    const naturalHeight = img.naturalHeight || img.height || 1;
    const scale = Math.min(1, maxSize / Math.max(naturalWidth, naturalHeight));
    const width = Math.max(1, Math.round(naturalWidth * scale));
    const height = Math.max(1, Math.round(naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return original;
    ctx.drawImage(img, 0, 0, width, height);

    const optimized = canvasToDataURL(canvas, mimeType, quality);
    return optimized && optimized.length < original.length ? optimized : original;
  } catch (err) {
    return original;
  }
}

function loadSavedSettings() {
  const lockBg = safeStorageGet('lockBg');
  if (isSafeImageSrc(lockBg)) {
    const wp = document.getElementById('wallpaper');
    wp.style.backgroundImage = `url('${lockBg}')`;
    wp.style.backgroundSize = 'cover'; wp.style.backgroundPosition = 'center';
  }
  const ks = safeStorageGet('keySize');
  if (ks) {
    document.documentElement.style.setProperty('--key-size', ks + 'px');
    document.getElementById('sizeSlider').value = ks;
    document.getElementById('sizeValue').textContent = ks + ' px';
  }
}

/* ===== РАБОЧИЙ СТОЛ ===== */
let apps = [
  [
    { name: "ФОТО📸", folder: true, badge: 0, items: [
        { bg: "#ff5ea0", emoji: "🌸", name: "Lightroom" },{ bg: "#222", emoji: "📷", name: "Halide" },
        { bg: "#5c6bc0", emoji: "🎨", name: "Canva" },{ bg: "#000", emoji: "🐦", name: "Snap" },
        { bg: "#1ec773", emoji: "📈", name: "Edit" },{ bg: "#8e6bff", emoji: "✂️", name: "Cut" } ] },
    { name: "СОЦ.СЕТИ📱", folder: true, badge: 27863, items: [
        { bg: "#e1306c", emoji: "📷", name: "Instagram" },{ bg: "#29a9eb", emoji: "✈️", name: "Telegram" },
        { bg: "#25d366", emoji: "💬", name: "WhatsApp" },{ bg: "#0077ff", emoji: "VK", name: "VK" },
        { bg: "#000", emoji: "𝕏", name: "X" },{ bg: "#ff0000", emoji: "▶", name: "YouTube" } ] },
    { name: "ВИДЕО🎬", folder: true, badge: 0, items: [
        { bg: "#ff3b50", emoji: "🎞", name: "InShot" },{ bg: "#000", emoji: "✂️", name: "CapCut" } ] },
    { name: "STORIES📰", folder: true, badge: 0, items: [
        { bg: "#888", emoji: "📖", name: "Books" },{ bg: "#3949ab", emoji: "📰", name: "News" },
        { bg: "#00897b", emoji: "📑", name: "Docs" } ] }
  ],
  [
    { name: "🔍ПОИСК🔍", folder: true, badge: 29, items: [
        { bg: "#0a84ff", emoji: "A", name: "Arc" },{ bg: "#fff", emoji: "G", name: "Google" },
        { bg: "#1aa3ff", emoji: "🧭", name: "Safari" } ] },
    { name: "МАГАЗИНЫ🛍️", folder: true, badge: 10, items: [
        { bg: "#ff5252", emoji: "Д", name: "Дом" },{ bg: "#7b2cff", emoji: "wb", name: "WB" },
        { bg: "#0a5cff", emoji: "oz", name: "Ozon" } ] },
    { name: "НУЖНОЕ👀", folder: true, badge: 5, items: [
        { bg: "#03a9f4", emoji: "☁️", name: "Cloud" },{ bg: "#27ae60", emoji: "💬", name: "Chat" },
        { bg: "#34495e", emoji: "⚙️", name: "Tools" } ] },
    { name: "ГОРОД🚦", folder: true, badge: 0, items: [
        { bg: "#e74c3c", emoji: "F", name: "Fuel" },{ bg: "#27ae60", emoji: "💬", name: "Map" } ] }
  ],
  [
    { name: "ФИНАНСЫ💰", folder: true, badge: 0, items: [
        { bg: "#0a5cff", emoji: "РФ", name: "Госуслуги" },{ bg: "#16a085", emoji: "$", name: "Банк" } ] },
    { name: "SmartHome", bg: "#f5c518", emoji: "🏠", img: null, badge: 0 },
    { widget: true, percent: 90 }
  ],
  [
    { name: "Т-Банк", bg: "#ffdd2d", emoji: "T", img: null, badge: 0 },
    { name: "HitVPN", bg: "#1a1a1a", emoji: "✊", img: null, badge: 0 }
  ],
  [
    { name: "ChatGPT", bg: "#ffffff", emoji: "🟢", img: null, badge: 0 },
    { name: "STEPN", bg: "#2ecc71", emoji: "👟", img: null, badge: 0 }
  ]
];

let dock = [
  { name: "Телефон", bg: "#34c759", emoji: "📞", img: null, badge: 0 },
  { name: "Сообщ.", bg: "#34c759", emoji: "💬", img: null, badge: 570 },
  { name: "Камера", bg: "#3a3a3c", emoji: "📷", img: null, badge: 0 },
  { name: "Почта", bg: "#ffffff", emoji: "✉️", img: null, badge: 2738 }
];

let openFolderPos = null;
const phone = document.getElementById('phone');

function restoreHomeState() {
  const saved = safeJsonGet(HOME_STATE_KEY, null);
  if (saved && Array.isArray(saved.apps) && Array.isArray(saved.dock)) {
    apps = saved.apps;
    dock = saved.dock;
  }
  const homeBg = safeStorageGet(HOME_BG_KEY);
  if (isSafeImageSrc(homeBg)) {
    phone.style.background = `#000 url('${homeBg}') center/cover no-repeat`;
  }
}

function saveHomeState() {
  safeJsonSet(HOME_STATE_KEY, { apps, dock });
}

restoreHomeState();

let savedModes = safeJsonGet('triggerModes', null);
if (!savedModes || !Array.isArray(savedModes) || savedModes.length === 0) savedModes = ['hold'];
let triggerModes = new Set(savedModes);
let triggerIcon = safeJsonGet('triggerIcon', null);

let HOLD_MS = safeIntGet('holdDuration', 2000);
let SCREEN_TAP_COUNT = safeIntGet('screenTapCount', 2);
let ICON_TAP_COUNT = safeIntGet('iconTapCount', 3);
let ICON_RESET = 600;

let pressTimer = null, screenTaps = 0, screenTapTimer = null, iconTaps = 0, iconTimer = null;

function saveModes() { safeJsonSet('triggerModes', [...triggerModes]); }

/* ===== ВОЗВРАТ К ЭКРАНУ БЛОКИРОВКИ ===== */
let savedLockModes = safeJsonGet('lockModes', null);
if (!savedLockModes || !Array.isArray(savedLockModes)) savedLockModes = ['swipe'];
let lockModes = new Set(savedLockModes);
let lockIcon = safeJsonGet('lockIcon', null);

let LOCK_TAP_COUNT = safeIntGet('lockTapCount', 3);
let LOCK_ICON_TAP_COUNT = safeIntGet('lockIconTapCount', 2);

let lockTaps = 0, lockTapTimer = null;
let lockIconTaps = 0, lockIconTimer = null;
let swipeStartY = null, swipeStartX = null, swipeStartTime = 0;

function saveLockModes() { safeJsonSet('lockModes', [...lockModes]); }

/* ===== ПОПЫТКИ ВВОДА НА ИКОНКАХ ===== */
let passwordAttempts = safeJsonGet('passwordAttempts', []);
let ATTEMPT_COUNT = safeIntGet('attemptCount', 2);
let attemptTargets = safeJsonGet('attemptTargets', []);
let choosingAttemptIndex = -1;

function recordAttempt(code) {
  passwordAttempts.unshift(code);
  if (passwordAttempts.length > 5) passwordAttempts = passwordAttempts.slice(0, 5);
  safeJsonSet('passwordAttempts', passwordAttempts);
}

function sameTarget(a, b) {
  if (!a || !b) return false;
  if (a.type !== b.type) return false;
  if (a.type === 'app') return a.r === b.r && a.c === b.c;
  if (a.type === 'dock') return a.i === b.i;
  if (a.type === 'folder') return JSON.stringify(a.fpos) === JSON.stringify(b.fpos) && a.idx === b.idx;
  return false;
}

function targetLabel(pos) {
  if (!pos) return 'не выбрана';
  const cell = getCell(pos);
  return cell ? (cell.name || 'без имени') : 'не найдена';
}

function buildAttemptList() {
  const list = document.getElementById('attemptList');
  list.innerHTML = '';
  for (let i = 0; i < ATTEMPT_COUNT; i++) {
    const row = document.createElement('div');
    row.className = 'attempt-row';
    const numLabel = i === 0 ? 'Последняя' : (i === 1 ? 'Предпоследняя' : `${i + 1}-я с конца`);
    row.innerHTML = `<span class="at-num">${escapeHTML(numLabel)}</span>
      <span class="at-target">${escapeHTML(targetLabel(attemptTargets[i]))}</span>
      <button class="at-btn">📌 Иконка</button>`;
    row.querySelector('.at-btn').onclick = () => {
      choosingAttemptIndex = i;
      closeHsSettings();
      phone.classList.add('choosing-attempt');
    };
    list.appendChild(row);
  }
}

function assignAttemptIcon(pos) {
  if (pos.type === 'folder') { alert('Целью может быть только иконка на главном экране или в доке.'); return; }
  attemptTargets[choosingAttemptIndex] = pos;
  safeJsonSet('attemptTargets', attemptTargets);
  phone.classList.remove('choosing-attempt');
  const idx = choosingAttemptIndex;
  choosingAttemptIndex = -1;
  const cell = getCell(pos);
  alert(`Для попытки №${idx + 1} назначена иконка: ${cell?.name || 'без имени'}`);
  renderHome();
}

function findIconElement(pos) {
  const cells = pos.type === 'dock'
    ? document.querySelectorAll('#dock .cell')
        : document.querySelectorAll('#grid .cell');
  for (const cell of cells) { if (sameTarget(cell._pos, pos)) return cell; }
  return null;
}

function showAttemptBadges() {
  document.querySelectorAll('.attempt-badge').forEach(b => b.remove());
  document.querySelectorAll('.cell.has-attempt').forEach(c => c.classList.remove('has-attempt'));
  for (let i = 0; i < ATTEMPT_COUNT; i++) {
    const pos = attemptTargets[i];
    const code = passwordAttempts[i];
    if (!pos || !code) continue;
    const iconEl = findIconElement(pos);
    if (!iconEl) continue;
    const badge = document.createElement('div');
    badge.className = 'badge attempt-badge';
    badge.textContent = code;
    iconEl.classList.add('has-attempt');
    iconEl.appendChild(badge);
  }
}

function getCell(pos) {
  if (!pos) return null;
  if (pos.type === 'app') return apps[pos.r] ? apps[pos.r][pos.c] : null;
  if (pos.type === 'dock') return dock[pos.i] || null;
  if (pos.type === 'folder') {
    const f = apps[pos.fpos.r] ? apps[pos.fpos.r][pos.fpos.c] : null;
    return f && f.items ? f.items[pos.idx] : null;
  }
  return null;
}

/* ===== РЕНДЕР ГЛАВНОГО ЭКРАНА ===== */
function makeIconHTML(item) {
  const bg = safeCssColor(item.bg || '#333');
  const img = safeImageSrc(item.img);
  if (img) return `<div class="icon" style="background:${bg}"><img src="${escapeAttr(img)}"></div>`;
  return `<div class="icon" style="background:${bg}">${escapeHTML(item.emoji || '📱')}</div>`;
}

function makeFolderHTML(item) {
  let mini = '';
  const items = (item.items || []).slice(0, 9);
  for (const it of items) {
    const bg = safeCssColor(it.bg || '#333');
    const img = safeImageSrc(it.img);
    if (img) mini += `<div class="mini" style="background:${bg}"><img src="${escapeAttr(img)}"></div>`;
    else mini += `<div class="mini" style="background:${bg}">${escapeHTML(it.emoji || '')}</div>`;
  }
  return `<div class="folder">${mini}</div>`;
}

function attachCellEvents(cell, pos) {
  cell._pos = pos;
  const item = getCell(pos);
  cell.addEventListener('click', (e) => {
    if (phone.classList.contains('choosing-trigger')) { assignTriggerIcon(pos); return; }
    if (phone.classList.contains('choosing-attempt')) { assignAttemptIcon(pos); return; }
    if (phone.classList.contains('choosing-lock')) { assignLockIcon(pos); return; }
    if (phone.classList.contains('edit')) return;
    if (triggerIcon && sameTarget(triggerIcon, pos)) { handleTriggerIconTap(); return; }
    if (lockIcon && sameTarget(lockIcon, pos)) { handleLockIconTap(); return; }
    if (item && item.folder) openFolder(pos);
  });
}

function buildCell(item, pos) {
  const cell = document.createElement('div');
  cell.className = 'cell';
  if (item.folder) cell.classList.add('folder-cell');
  cell.innerHTML = (item.folder ? makeFolderHTML(item) : makeIconHTML(item)) +
    `<div class="label">${escapeHTML(item.name || '')}</div>`;
  if (item.badge > 0) {
    const b = document.createElement('div');
    b.className = 'badge';
    b.textContent = item.badge > 999 ? '999+' : item.badge;
    cell.appendChild(b);
  }
  if (phone.classList.contains('edit')) {
    const tools = document.createElement('div');
    tools.className = 'tools';
    tools.innerHTML = `<button title="фото">🖼</button><button title="имя">✏️</button><button title="удалить">✕</button>`;
    const btns = tools.querySelectorAll('button');
    btns[0].onclick = (e) => { e.stopPropagation(); editIconPhoto(pos); };
    btns[1].onclick = (e) => { e.stopPropagation(); editIconName(pos); };
    btns[2].onclick = (e) => { e.stopPropagation(); deleteIcon(pos); };
    cell.appendChild(tools);
  }
  attachCellEvents(cell, pos);
  return cell;
}

function renderHome() {
  const grid = document.getElementById('grid');
  grid.innerHTML = '';
  apps.forEach((row, r) => {
    const rowEl = document.createElement('div');
    rowEl.className = 'row';
    row.forEach((item, c) => {
      if (item.widget) {
        const w = document.createElement('div');
        w.className = 'widget cell widget-cell';
        w.innerHTML = `<div class="ring"><div class="phone-ico">📱</div></div>
          <div class="pct">${item.percent||90}%</div><div class="ttl">Заряд</div>`;
        rowEl.appendChild(w);
      } else {
        rowEl.appendChild(buildCell(item, { type:'app', r, c }));
      }
    });
    if (phone.classList.contains('edit')) {
      const add = document.createElement('div');
      add.className = 'add-cell';
      add.textContent = '+';
      add.onclick = () => addIcon(r);
      rowEl.appendChild(add);
    }
    grid.appendChild(rowEl);
  });

  const dockEl = document.getElementById('dock');
  dockEl.innerHTML = '';
  dock.forEach((item, i) => dockEl.appendChild(buildCell(item, { type:'dock', i })));

  showAttemptBadges();
}

/* ===== ПАПКИ ===== */
function openFolder(pos) {
  openFolderPos = pos;
  const folder = getCell(pos);
  document.getElementById('folderTitle').textContent = folder.name || 'Папка';
  const box = document.getElementById('folderBox');
  box.innerHTML = '';
  (folder.items || []).forEach((it, idx) => {
    box.appendChild(buildCell(it, { type:'folder', fpos:pos, idx }));
  });
  document.getElementById('folderView').classList.add('open');
}
function closeFolder() {
  document.getElementById('folderView').classList.remove('open');
  openFolderPos = null;
}
document.getElementById('folderView').addEventListener('click', (e) => {
  if (e.target.id === 'folderView') closeFolder();
});

/* ===== РЕДАКТИРОВАНИЕ ИКОНОК ===== */
let photoTargetPos = null;
const hsIconInput = document.getElementById('hsIconInput');
hsIconInput.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file || !photoTargetPos || !file.type || !file.type.startsWith('image/')) return;
  try {
    const imageData = await prepareImageDataURL(file, { maxSize: 512, quality: 0.88 });
    if (!imageData) return;
    const item = getCell(photoTargetPos);
    if (item) item.img = imageData;
    saveHomeState();
    if (openFolderPos) openFolder(openFolderPos);
    renderHome();
    photoTargetPos = null;
  } finally {
    e.target.value = '';
  }
});
function editIconPhoto(pos) { photoTargetPos = pos; hsIconInput.click(); }
function editIconName(pos) {
  const item = getCell(pos);
  const nn = prompt('Введите название:', item.name || '');
  if (nn !== null) { item.name = nn; saveHomeState(); if (openFolderPos) openFolder(openFolderPos); renderHome(); }
}
function deleteIcon(pos) {
  if (!confirm('Удалить иконку?')) return;
  if (pos.type === 'app') apps[pos.r].splice(pos.c, 1);
  else if (pos.type === 'dock') dock.splice(pos.i, 1);
  else if (pos.type === 'folder') getCell(pos.fpos).items.splice(pos.idx, 1);
  saveHomeState();
  if (openFolderPos) openFolder(openFolderPos);
  renderHome();
}
function addIcon(r) {
  const name = prompt('Название новой иконки:', 'Новое');
  if (name === null) return;
  apps[r].push({ name, bg:'#'+Math.floor(Math.random()*16777215).toString(16).padStart(6,'0'), emoji:'📱', badge:0 });
  saveHomeState();
  renderHome();
}

/* ===== ТРИГГЕРЫ — ГЛОБАЛЬНЫЕ ОБРАБОТЧИКИ (вешаются ОДИН раз) =====
   ИСПРАВЛЕНИЕ: раньше обработчики добавлялись при каждой разблокировке
   через addEventListener и накапливались, ломая возврат. Теперь — один раз. */
function isBusy() {
  return phone.classList.contains('edit') ||
         phone.classList.contains('choosing-trigger') ||
         phone.classList.contains('choosing-attempt') ||
         phone.classList.contains('choosing-lock') ||
         document.getElementById('hsSettings').classList.contains('open');
}

phone.addEventListener('pointerdown', (e) => {
  if (isBusy()) return;
  swipeStartY = e.clientY;
  swipeStartX = e.clientX;
  swipeStartTime = Date.now();
  if (triggerModes.has('hold')) {
    clearTimeout(pressTimer);
    pressTimer = setTimeout(() => { if (!isBusy()) openHsSettings(); }, HOLD_MS);
  }
}, true);

phone.addEventListener('pointermove', (e) => {
  // если палец сильно сместился — отменяем долгое нажатие
  if (swipeStartY !== null) {
    const dy = Math.abs(e.clientY - swipeStartY);
    const dx = Math.abs(e.clientX - swipeStartX);
    if (dy > 12 || dx > 12) clearTimeout(pressTimer);
  }
});

phone.addEventListener('pointerup', (e) => {
  clearTimeout(pressTimer);
  if (isBusy()) { swipeStartY = null; return; }
  if (document.getElementById('folderView').classList.contains('open')) { swipeStartY = null; return; }

  // СВАЙП ВНИЗ — возврат к экрану блокировки
  if (swipeStartY !== null && lockModes.has('swipe')) {
    const dy = e.clientY - swipeStartY;
    const dx = Math.abs(e.clientX - swipeStartX);
    const dt = Date.now() - swipeStartTime;
    // свайп от верхней части экрана, заметный вниз, не слишком вбок, достаточно быстрый
    if (dy > 70 && dx < 90 && swipeStartY < 160 && dt < 800) {
      swipeStartY = null;
      closeHome();
      return;
    }
  }
  swipeStartY = null;
});

phone.addEventListener('pointercancel', () => { clearTimeout(pressTimer); swipeStartY = null; });

phone.addEventListener('click', (e) => {
  if (isBusy()) return;
  if (document.getElementById('folderView').classList.contains('open')) return;

  // МНОЖЕСТВЕННОЕ НАЖАТИЕ — вызов настроек
  if (triggerModes.has('double')) {
    screenTaps++;
    clearTimeout(screenTapTimer);
    if (screenTaps >= SCREEN_TAP_COUNT) {
      screenTaps = 0;
      openHsSettings();
      return;
    }
    screenTapTimer = setTimeout(() => screenTaps = 0, 600);
  }

  // МНОЖЕСТВЕННОЕ НАЖАТИЕ — возврат к блокировке
  if (lockModes.has('taps')) {
    lockTaps++;
    clearTimeout(lockTapTimer);
    if (lockTaps >= LOCK_TAP_COUNT) {
      lockTaps = 0;
      closeHome();
      return;
    }
    lockTapTimer = setTimeout(() => lockTaps = 0, 600);
  }
});

function handleTriggerIconTap() {
  if (!triggerModes.has('corner')) {
    const it = getCell(triggerIcon);
    if (it && it.folder) openFolder(triggerIcon);
    return;
  }
  iconTaps++;
  clearTimeout(iconTimer);
  if (iconTaps >= ICON_TAP_COUNT) { iconTaps = 0; openHsSettings(); return; }
  iconTimer = setTimeout(() => iconTaps = 0, ICON_RESET);
}

function handleLockIconTap() {
  if (!lockModes.has('icon')) {
    const it = getCell(lockIcon);
    if (it && it.folder) openFolder(lockIcon);
    return;
  }
  lockIconTaps++;
  clearTimeout(lockIconTimer);
  if (lockIconTaps >= LOCK_ICON_TAP_COUNT) { lockIconTaps = 0; closeHome(); return; }
  lockIconTimer = setTimeout(() => lockIconTaps = 0, ICON_RESET);
}

function assignTriggerIcon(pos) {
  if (pos.type === 'folder') { alert('Выберите иконку на главном экране или в доке.'); return; }
  triggerIcon = pos;
  safeJsonSet('triggerIcon', pos);
  phone.classList.remove('choosing-trigger');
  const cell = getCell(pos);
  alert(`Иконка-триггер назначена: ${cell?.name || 'без имени'}`);
}

function assignLockIcon(pos) {
  if (pos.type === 'folder') { alert('Выберите иконку на главном экране или в доке.'); return; }
  lockIcon = pos;
  safeJsonSet('lockIcon', pos);
  phone.classList.remove('choosing-lock');
  const cell = getCell(pos);
  alert(`Иконка блокировки назначена: ${cell?.name || 'без имени'}`);
}

/* ===== НАСТРОЙКИ РАБОЧЕГО СТОЛА ===== */
function openHsSettings() {
  refreshTriggerUI();
  refreshLockUI();
  document.getElementById('inAttemptCount').value = ATTEMPT_COUNT;
  buildAttemptList();
  document.getElementById('hsSettings').classList.add('open');
}
function closeHsSettings() { document.getElementById('hsSettings').classList.remove('open'); }

function refreshTriggerUI() {
  document.getElementById('tgHold').classList.toggle('on', triggerModes.has('hold'));
  document.getElementById('tgDouble').classList.toggle('on', triggerModes.has('double'));
  document.getElementById('tgCorner').classList.toggle('on', triggerModes.has('corner'));
  document.getElementById('triggerGroup').classList.toggle('show-choose', triggerModes.has('corner'));
  document.getElementById('cfgHold').classList.toggle('show', triggerModes.has('hold'));
  document.getElementById('cfgDouble').classList.toggle('show', triggerModes.has('double'));
  document.getElementById('cfgCorner').classList.toggle('show', triggerModes.has('corner'));
  document.getElementById('holdDuration').textContent = 'Длительность: ' + (HOLD_MS/1000) + ' сек';
  document.getElementById('tapCount').textContent = 'Количество: ' + SCREEN_TAP_COUNT + ' нажатия';
  document.getElementById('iconTapCount').textContent = 'Количество: ' + ICON_TAP_COUNT + ' нажатия';
  document.getElementById('inHold').value = HOLD_MS/1000;
  document.getElementById('inDouble').value = SCREEN_TAP_COUNT;
  document.getElementById('inCorner').value = ICON_TAP_COUNT;
}

function refreshLockUI() {
  document.getElementById('tgLockSwipe').classList.toggle('on', lockModes.has('swipe'));
  document.getElementById('tgLockTaps').classList.toggle('on', lockModes.has('taps'));
  document.getElementById('tgLockIcon').classList.toggle('on', lockModes.has('icon'));
  document.getElementById('lockGroup').classList.toggle('show-choose', lockModes.has('icon'));
  document.getElementById('cfgLockTaps').classList.toggle('show', lockModes.has('taps'));
  document.getElementById('cfgLockIcon').classList.toggle('show', lockModes.has('icon'));
  document.getElementById('lockTapCount').textContent = 'Количество: ' + LOCK_TAP_COUNT + ' нажатия';
  document.getElementById('lockIconTapCount').textContent = 'Количество: ' + LOCK_ICON_TAP_COUNT + ' нажатия';
  document.getElementById('inLockTaps').value = LOCK_TAP_COUNT;
  document.getElementById('inLockIcon').value = LOCK_ICON_TAP_COUNT;
}

document.querySelectorAll('.trigger-opt').forEach(row => {
  row.addEventListener('click', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.classList.contains('ci-save')) return;
    const mode = row.dataset.mode;
    if (triggerModes.has(mode)) triggerModes.delete(mode); else triggerModes.add(mode);
    if (triggerModes.size === 0) triggerModes.add('hold');
    saveModes();
    refreshTriggerUI();
  });
});

document.querySelectorAll('.lock-opt').forEach(row => {
  row.addEventListener('click', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.classList.contains('ci-save')) return;
    const mode = row.dataset.mode;
    if (lockModes.has(mode)) lockModes.delete(mode); else lockModes.add(mode);
    saveLockModes();
    refreshLockUI();
  });
});

document.querySelectorAll('.ci-save').forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const type = btn.dataset.save;
    if (type === 'hold') {
      let v = parseFloat(document.getElementById('inHold').value);
      if (isNaN(v) || v < 0.5 || v > 5) { alert('Введите от 0.5 до 5 секунд'); return; }
      HOLD_MS = v * 1000; safeStorageSet('holdDuration', HOLD_MS);
    } else if (type === 'double') {
      let v = parseInt(document.getElementById('inDouble').value);
      if (isNaN(v) || v < 2 || v > 5) { alert('Введите от 2 до 5'); return; }
      SCREEN_TAP_COUNT = v; safeStorageSet('screenTapCount', v);
    } else if (type === 'corner') {
      let v = parseInt(document.getElementById('inCorner').value);
      if (isNaN(v) || v < 2 || v > 5) { alert('Введите от 2 до 5'); return; }
      ICON_TAP_COUNT = v; safeStorageSet('iconTapCount', v);
    } else if (type === 'locktaps') {
      let v = parseInt(document.getElementById('inLockTaps').value);
      if (isNaN(v) || v < 2 || v > 6) { alert('Введите от 2 до 6'); return; }
      LOCK_TAP_COUNT = v; safeStorageSet('lockTapCount', v);
    } else if (type === 'lockicon') {
      let v = parseInt(document.getElementById('inLockIcon').value);
      if (isNaN(v) || v < 2 || v > 5) { alert('Введите от 2 до 5'); return; }
      LOCK_ICON_TAP_COUNT = v; safeStorageSet('lockIconTapCount', v);
    }
    refreshTriggerUI(); refreshLockUI();
    btn.textContent = '✓'; setTimeout(() => btn.textContent = 'OK', 800);
  });
});

document.getElementById('chooseIconBtn').addEventListener('click', () => {
  closeHsSettings(); phone.classList.add('choosing-trigger');
});
document.getElementById('chooseLockIconBtn').addEventListener('click', () => {
  closeHsSettings(); phone.classList.add('choosing-lock');
});

document.getElementById('rowEdit').addEventListener('click', () => {
  phone.classList.toggle('edit');
  document.getElementById('tgEdit').classList.toggle('on', phone.classList.contains('edit'));
  renderHome();
});
document.getElementById('rowBadges').addEventListener('click', () => {
  const tg = document.getElementById('tgBadges');
  tg.classList.toggle('on');
  phone.classList.toggle('no-badges', !tg.classList.contains('on'));
});
document.getElementById('rowBg').addEventListener('click', () => {
  document.getElementById('hsBgInput').click();
});
document.getElementById('hsBgInput').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file || !file.type || !file.type.startsWith('image/')) return;
  try {
    const imageData = await prepareImageDataURL(file, { maxSize: 1600, quality: 0.86 });
    if (!imageData) return;
    phone.style.background = `#000 url('${imageData}') center/cover no-repeat`;
    safeStorageSet(HOME_BG_KEY, imageData);
  } finally {
    e.target.value = '';
  }
});

document.getElementById('saveAttemptCount').addEventListener('click', () => {
  let v = parseInt(document.getElementById('inAttemptCount').value);
  if (isNaN(v) || v < 1 || v > 5) { alert('Введите от 1 до 5'); return; }
  ATTEMPT_COUNT = v; safeStorageSet('attemptCount', v);
  buildAttemptList(); showAttemptBadges();
  const b = document.getElementById('saveAttemptCount');
  b.textContent = '✓'; setTimeout(() => b.textContent = 'OK', 800);
});
document.getElementById('clearAttempts').addEventListener('click', () => {
  if (!confirm('Очистить историю попыток?')) return;
  passwordAttempts = []; safeStorageRemove('passwordAttempts');
  showAttemptBadges();
});

document.getElementById('closeSet').addEventListener('click', closeHsSettings);

/* ===== ИНИЦИАЛИЗАЦИЯ ===== */
loadSavedSettings();
