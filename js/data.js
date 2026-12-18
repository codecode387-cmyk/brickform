// ---- Brickform data layer (Supabase) ----
const SUPABASE_URL = 'https://aysbeobsgmaglrywozhs.supabase.co';
const SUPABASE_KEY = 'sb_publishable__rRAHuSEtqDTtBoqZR6oMg_f92O4Nup';
const ADMIN_EMAILS = ['dben61168@gmail.com', 'ikezuechi@gmail.com'];
window.sb = (window.supabase && window.supabase.createClient) ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

async function getProperties(o = {}) {
  if (!sb) return [];
  let q = sb.from('properties').select('*').eq('published', true).order('created_at', { ascending: false });
  if (o.limit) q = q.limit(o.limit);
  const { data, error } = await q;
  if (error) { console.warn(error.message); return []; }
  return data || [];
}
async function getProperty(id) {
  if (!sb) return null;
  const { data } = await sb.from('properties').select('*').eq('id', id).eq('published', true).maybeSingle();
  return data;
}
async function getPosts() {
  if (!sb) return [];
  const { data, error } = await sb.from('posts').select('id,title,slug,excerpt,cover_url,images,created_at').eq('published', true).order('created_at', { ascending: false });
  if (error) { console.warn(error.message); return []; }
  return data;
}
async function getPost(slug) {
  if (!sb) return null;
  const { data } = await sb.from('posts').select('*').eq('slug', slug).eq('published', true).maybeSingle();
  return data;
}
async function submitEnquiry(d) {
  if (!sb) throw new Error('offline');
  const { error } = await sb.from('enquiries').insert(d);
  if (error) throw error;
}

// ---- Photos: a property or post can have up to 5 ----
// imgsOf(item) returns the list of photo URLs (falls back to the old single photo).
function imgsOf(x) {
  if (!x) return [];
  if (Array.isArray(x.images) && x.images.length) return x.images;
  const u = x.image_url || x.cover_url;
  return u ? [u] : [];
}

// renderGallery(containerElement, imgsOf(item), 'Alt text')
// Big photo, arrows, swipe on phones, and thumbnails.
function renderGallery(el, urls, alt) {
  if (!el || !urls || !urls.length) return;
  const a = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const many = urls.length > 1;
  let cur = 0;
  el.classList.add('gal');
  el.innerHTML =
    '<div class="gal-main"><img src="' + a(urls[0]) + '" alt="' + a(alt || '') + '">' +
    (many ? '<button type="button" class="gal-nav gal-prev" aria-label="Previous photo">&#8249;</button><button type="button" class="gal-nav gal-next" aria-label="Next photo">&#8250;</button><span class="gal-count"></span>' : '') +
    '</div>' +
    (many ? '<div class="gal-thumbs">' + urls.map((u, i) => '<button type="button" data-i="' + i + '" aria-label="Show photo ' + (i + 1) + '"><img src="' + a(u) + '" alt="" loading="lazy"></button>').join('') + '</div>' : '');
  if (!many) return;
  const main = el.querySelector('.gal-main img'), count = el.querySelector('.gal-count'), thumbs = el.querySelectorAll('.gal-thumbs button');
  const go = i => {
    cur = (i + urls.length) % urls.length;
    main.src = urls[cur];
    count.textContent = (cur + 1) + ' / ' + urls.length;
    thumbs.forEach((t, k) => t.classList.toggle('on', k === cur));
  };
  el.querySelector('.gal-prev').onclick = () => go(cur - 1);
  el.querySelector('.gal-next').onclick = () => go(cur + 1);
  thumbs.forEach(t => t.onclick = () => go(+t.dataset.i));
  let x0 = null;
  main.parentNode.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  main.parentNode.addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1));
  }, { passive: true });
  go(0);
}

(function () {
  const st = document.createElement('style');
  st.textContent =
    '.gal-main{position:relative;border-radius:18px;overflow:hidden;background:#e9e5e0}' +
    '.gal-main img{width:100%;aspect-ratio:4/3;object-fit:cover;display:block}' +
    '.gal-nav{position:absolute;top:50%;transform:translateY(-50%);width:42px;height:42px;border:0;border-radius:50%;background:rgba(255,255,255,.92);color:#26262a;font:400 1.8rem/1 sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.2)}' +
    '.gal-prev{left:12px}.gal-next{right:12px}' +
    '.gal-count{position:absolute;right:12px;bottom:12px;background:rgba(20,20,22,.7);color:#fff;font:500 .78rem sans-serif;padding:4px 10px;border-radius:99px}' +
    '.gal-thumbs{display:flex;gap:10px;margin-top:10px;overflow-x:auto;padding-bottom:4px}' +
    '.gal-thumbs button{flex:none;width:84px;height:64px;padding:0;border:2px solid transparent;border-radius:10px;overflow:hidden;cursor:pointer;background:none;opacity:.7}' +
    '.gal-thumbs button.on{border-color:#dc4a14;opacity:1}' +
    '.gal-thumbs img{width:100%;height:100%;object-fit:cover;display:block}';
  document.head.appendChild(st);
})();

// ---- Hero video: make it play on iPhone ----
// iOS only autoplays a video that is muted AND inline, and sometimes ignores the HTML attributes,
// so they are set here in code as well. If iOS still blocks it (Low Power Mode), it starts on the first touch.
document.addEventListener('DOMContentLoaded', function () {
  const v = document.querySelector('video.hv');
  if (!v) return;
  v.muted = true; v.defaultMuted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
  v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
  v.setAttribute('disablepictureinpicture', '');
  v.removeAttribute('controls');

  const play = () => { const p = v.play(); if (p && p.catch) p.catch(() => {}); return p; };
  const first = () => { play(); };
  const p = v.play();
  if (p && p.catch) p.catch(() => {
    ['touchstart', 'click', 'scroll'].forEach(ev => window.addEventListener(ev, first, { once: true, passive: true }));
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) play(); });

  // If the file cannot be played at all (wrong format), hide the video so the poster photo shows cleanly
  const src = v.querySelector('source');
  if (src) src.addEventListener('error', () => { v.style.display = 'none'; });
  v.addEventListener('error', () => { v.style.display = 'none'; });
});
