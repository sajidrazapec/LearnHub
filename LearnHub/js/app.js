/* LearnHub shared code */
const BASE = document.documentElement.dataset.base || '';
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
const TS = () => firebase.firestore.FieldValue.serverTimestamp();
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const list = async q => (await q.get()).docs.map(d => ({ id: d.id, ...d.data() }));
const byOrder = (a, b) => (a.order || 0) - (b.order || 0);
const isAdminUser = u => !!u && u.emailVerified && (u.email || '').toLowerCase() === ADMIN_EMAIL.toLowerCase();
const priceLabel = c => (c.price > 0 ? CURRENCY + c.price : 'Free');

function toast(msg, type) {
  let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.className = type === 'err' ? 'err' : ''; t.textContent = msg; t.style.display = 'block';
  clearTimeout(t._h); t._h = setTimeout(() => t.style.display = 'none', 3200);
}
function modal(html) {
  closeModal();
  const o = document.createElement('div'); o.className = 'ov'; o.id = 'ov';
  o.innerHTML = `<div class="modal" role="dialog" aria-modal="true">${html}</div>`;
  o.addEventListener('click', e => { if (e.target === o) closeModal(); });
  document.body.appendChild(o);
}
function closeModal() { const o = $('#ov'); if (o) o.remove(); }

function ytId(v) {
  v = (v || '').trim();
  if (/^[\w-]{11}$/.test(v)) return v;
  const m = v.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/);
  return m ? m[1] : '';
}

async function ensureUserDoc(u) {
  const ref = db.collection('users').doc(u.uid);
  try {
    const s = await ref.get();
    if (!s.exists) await ref.set({ name: u.displayName || (u.email || '').split('@')[0], email: u.email || '', createdAt: TS() });
  } catch (e) { console.warn(e); }
}

function renderChrome(user, active) {
  const admin = isAdminUser(user);
  const h = $('#hdr');
  if (h) h.innerHTML = `<header class="top"><div class="wrap bar">
    <a class="logo" href="${BASE}index.html"><span class="mark">L</span>LearnHub</a>
    <nav class="links" aria-label="Main">
      <a href="${BASE}index.html" class="${active === 'home' ? 'on' : ''}">Home</a>
      <a href="${BASE}courses.html" class="${active === 'courses' ? 'on' : ''}">All courses</a>
      ${user ? `<a href="${BASE}dashboard.html" class="${active === 'dash' ? 'on' : ''}">My learning</a>` : ''}
      ${admin ? `<a href="${BASE}Admin/index.html" class="${active === 'admin' ? 'on' : ''}">Admin</a>` : ''}
    </nav>
    ${user ? '<button class="btn ghost sm" id="logoutBtn">Log out</button>' : `<a class="btn sm" href="${BASE}login.html">Log in</a>`}
  </div></header>`;
  let b = $('#bottomnav'); if (b) b.remove();
  b = document.createElement('nav'); b.id = 'bottomnav'; b.className = 'bottom'; b.setAttribute('aria-label', 'Main');
  b.innerHTML = `<a href="${BASE}index.html" class="${active === 'home' ? 'on' : ''}"><b>🏠</b>Home</a>
    <a href="${BASE}courses.html" class="${active === 'courses' ? 'on' : ''}"><b>📚</b>Courses</a>
    <a href="${BASE}${user ? 'dashboard.html' : 'login.html'}" class="${active === 'dash' ? 'on' : ''}"><b>🎓</b>${user ? 'My learning' : 'Log in'}</a>
    ${admin ? `<a href="${BASE}Admin/index.html" class="${active === 'admin' ? 'on' : ''}"><b>⚙️</b>Admin</a>` : ''}`;
  document.body.appendChild(b);
  const lo = $('#logoutBtn'); if (lo) lo.onclick = () => auth.signOut();
}

/* opts: {active, auth: 'none'|'user'|'admin'} */
function initPage(opts, cb) {
  let started = false;
  auth.onAuthStateChanged(async user => {
    if (user) ensureUserDoc(user);
    renderChrome(user, opts.active);
    if (started && !user) { location.replace(BASE + 'index.html'); return; }
    if (opts.auth && opts.auth !== 'none' && !user) {
      location.replace(BASE + 'login.html?next=' + encodeURIComponent(location.pathname + location.search)); return;
    }
    if (opts.auth === 'admin' && !isAdminUser(user)) {
      $('#app').innerHTML = '<div class="empty"><h2>Admin only</h2><p>This area is for the LearnHub admin account. Log in with the admin Google account (email must be verified).</p></div>'; return;
    }
    if (started) return; started = true;
    try { await cb(user); } catch (e) { console.error(e); toast(e.message || 'Something went wrong', 'err'); }
  });
}

async function loginGoogle() {
  const p = new firebase.auth.GoogleAuthProvider();
  try { await auth.signInWithPopup(p); }
  catch (e) {
    if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') return auth.signInWithRedirect(p);
    if (e.code !== 'auth/popup-closed-by-user') throw e;
  }
}

function courseCard(c, progress) {
  const free = !(c.price > 0);
  const thumb = c.thumbnail ? `<img src="${esc(c.thumbnail)}" alt="" loading="lazy">` : `<div class="ph">${esc((c.title || '?').charAt(0).toUpperCase())}</div>`;
  return `<a class="card course" href="${BASE}course.html?id=${c.id}">
    <div class="thumb">${thumb}<span class="price ${free ? 'free' : ''}">${priceLabel(c)}</span></div>
    <div class="cbody"><span class="cat">${esc(c.category || 'Course')}</span><h3>${esc(c.title)}</h3><p>${esc(c.description || '')}</p>
    ${progress != null ? `<div class="bar-p" title="${progress}%"><i style="width:${progress}%"></i></div><span class="sm-t muted">${progress}% complete</span>` : ''}</div></a>`;
}

function downloadCertificate(name, title, date) {
  const c = document.createElement('canvas'); c.width = 1600; c.height = 1130;
  const x = c.getContext('2d');
  x.fillStyle = '#FFF4E3'; x.fillRect(0, 0, 1600, 1130);
  x.strokeStyle = '#F26B1D'; x.lineWidth = 16; x.strokeRect(50, 50, 1500, 1030);
  x.strokeStyle = '#FFC999'; x.lineWidth = 4; x.strokeRect(80, 80, 1440, 970);
  x.textAlign = 'center'; x.fillStyle = '#F26B1D'; x.font = '700 54px Poppins, Arial, sans-serif'; x.fillText('LearnHub', 800, 220);
  x.fillStyle = '#2A1B12'; x.font = '700 84px Poppins, Arial, sans-serif'; x.fillText('Certificate of Completion', 800, 380);
  x.fillStyle = '#7A6657'; x.font = '400 38px Poppins, Arial, sans-serif'; x.fillText('This certifies that', 800, 480);
  x.fillStyle = '#D9500B'; x.font = '700 100px Poppins, Arial, sans-serif'; x.fillText(name, 800, 620, 1300);
  x.fillStyle = '#7A6657'; x.font = '400 38px Poppins, Arial, sans-serif'; x.fillText('has successfully completed the course', 800, 720);
  x.fillStyle = '#2A1B12'; x.font = '600 58px Poppins, Arial, sans-serif'; x.fillText(title, 800, 820, 1300);
  x.fillStyle = '#7A6657'; x.font = '400 34px Poppins, Arial, sans-serif'; x.fillText('Completed on ' + date, 800, 940);
  const a = document.createElement('a'); a.download = 'LearnHub-certificate-' + title.replace(/[^\w]+/g, '-') + '.png';
  a.href = c.toDataURL('image/png'); a.click();
}
const fmtDate = ts => (ts && ts.toDate ? ts.toDate() : new Date()).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });

function adminNav(active) {
  const t = [['index', 'Overview'], ['courses', 'Courses'], ['sections', 'Sections'], ['lessons', 'Videos'], ['students', 'Students']];
  $('#anav').innerHTML = `<nav class="anav" aria-label="Admin">${t.map(([k, l]) => `<a href="${k}.html" class="${k === active ? 'on' : ''}">${l}</a>`).join('')}</nav>`;
}
const FOOT = '<footer class="footer"><div class="wrap">LearnHub · Learn at your own pace</div></footer>';
