(function () {
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fd = d => new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const isAdm = e => ADMIN_EMAILS.includes((e || '').toLowerCase());
  const login = $('#login'), dash = $('#dash'), pane = $('#pane');
  let tab = 'overview';

  // Make the [hidden] attribute always win over display:grid / flex in the stylesheet
  const fix = document.createElement('style');
  fix.textContent = '[hidden]{display:none!important}.ad-thumbs{display:flex;gap:12px;flex-wrap:wrap}.ad-th{position:relative;width:108px}.ad-th img{width:108px;height:80px;object-fit:cover;border-radius:8px;border:1px solid var(--line)}.ad-cv{position:absolute;top:5px;left:5px;background:var(--or);color:#fff;font:600 .68rem sans-serif;padding:2px 8px;border-radius:99px}.ad-th div{display:flex;flex-wrap:wrap;margin-top:2px}';
  document.head.appendChild(fix);

  /* ---------- Error explanations ---------- */
  const EXPLAIN = {
    invalid_credentials: 'Wrong email or password. Supabase gives the same message for both, on purpose. Reset the password in Supabase: Authentication > Users > the user > Send password recovery, or set a new password.',
    email_not_confirmed: 'This user exists but is not confirmed. In Supabase go to Authentication > Users and confirm the user.',
    user_not_found: 'No user with this email exists in Supabase. Create it in Authentication > Users > Add user, with Auto Confirm ticked.',
    user_banned: 'This user is banned in Supabase. Unban it in Authentication > Users.',
    over_request_rate_limit: 'Too many attempts. Wait a few minutes and try again.',
    over_email_send_rate_limit: 'Too many emails sent. Wait a few minutes and try again.',
    unexpected_failure: 'Supabase auth crashed (500). This usually means the user was created with SQL and has NULL token columns. Run the repair SQL, or delete the user and recreate it from Authentication > Users > Add user.',
    invalid_api_key: 'The Supabase key in js/data.js is not accepted. Copy the publishable key again from Project Settings > API.',
    signup_disabled: 'Signups are disabled and this user does not exist.'
  };

  const hint = er => {
    const msg = (er && er.message) || String(er);
    const status = er && er.status;
    const code = er && er.code;
    let why = EXPLAIN[code];
    if (!why) {
      if (/failed to fetch|networkerror|load failed/i.test(msg) || status === 0)
        why = 'The browser could not reach Supabase. Check your internet, check that the project is not paused (supabase.com/dashboard), and check that SUPABASE_URL in data.js is correct.';
      else if (/invalid login/i.test(msg)) why = EXPLAIN.invalid_credentials;
      else if (/confirm/i.test(msg)) why = EXPLAIN.email_not_confirmed;
      else if (/querying schema|500/i.test(msg) || status === 500) why = EXPLAIN.unexpected_failure;
      else if (/api key|jwt/i.test(msg)) why = EXPLAIN.invalid_api_key;
      else why = 'Unrecognised error. See the technical details below.';
    }
    return why + '\n\nTechnical details: ' + msg + (status ? ' | status ' + status : '') + (code ? ' | code ' + code : '');
  };

  const showErr = t => { const el = $('#le'); el.style.whiteSpace = 'pre-wrap'; el.textContent = t; };

  /* ---------- Login ---------- */
  async function gate(s) {
    const ok = s && s.user && isAdm(s.user.email);
    if (s && !ok) await sb.auth.signOut();
    login.hidden = !!ok; dash.hidden = !ok;
    if (ok) show(tab);
  }

  async function check() {
    const el = document.createElement('p'); el.className = 'note'; login.appendChild(el);
    const probs = [];
    if (!SUPABASE_URL || !/^https:\/\/.+\.supabase\.co$/.test(SUPABASE_URL)) probs.push('SUPABASE_URL in data.js looks wrong.');
    if (!SUPABASE_KEY) probs.push('SUPABASE_KEY in data.js is empty.');
    if (!window.supabase) probs.push('The Supabase library did not load (check internet or ad blocker).');
    try {
      const r = await fetch(SUPABASE_URL + '/auth/v1/settings', { headers: { apikey: SUPABASE_KEY } });
      if (r.ok) el.textContent = 'Connection to Supabase: OK' + (probs.length ? ' | ' + probs.join(' ') : '');
      else {
        const body = (await r.text()).slice(0, 200);
        el.textContent = 'Supabase answered with ' + r.status + ': ' + body + (r.status === 401 || r.status === 403 ? ' The key is not accepted.' : '') + ' ' + probs.join(' ');
      }
    } catch (er) {
      el.textContent = 'Cannot reach Supabase: ' + er.message + '. The project may be paused, the URL may be wrong, or you are offline. ' + probs.join(' ');
    }
  }

  async function init() {
    check();
    if (!sb) { showErr('Supabase library did not load. Check your internet connection or disable ad blockers.'); return; }
    try {
      const { data, error } = await sb.auth.getSession();
      if (error) { showErr(hint(error)); return; }
      gate(data.session);
    } catch (er) { showErr('Could not read the saved session.\n\n' + hint(er)); }
  }

  login.onsubmit = async e => {
    e.preventDefault();
    const email = $('#e').value.trim().toLowerCase(), password = $('#p').value;
    if (!sb) return showErr('Supabase library did not load. Check your internet connection or disable ad blockers.');
    if (!isAdm(email)) return showErr('This email is not in ADMIN_EMAILS in js/data.js, so it cannot sign in here.\nAllowed: ' + ADMIN_EMAILS.join(', '));
    showErr('Signing in…');
    try {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) return showErr(hint(error));
      if (!isAdm(data.user.email)) { await sb.auth.signOut(); return showErr('Signed in, but this account is not an admin.'); }
      showErr(''); gate(data.session);
    } catch (er) { showErr('Sign in failed.\n\n' + hint(er)); }
  };

  $('#lo').onclick = async () => { await sb.auth.signOut(); location.reload(); };
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => show(b.dataset.tab));

  /* ---------- Tabs ---------- */
  function show(t) {
    tab = t;
    document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === t));
    pane.innerHTML = '<p class="mut">Loading…</p>';
    ({ overview, props, blog, enq })[t]().catch(e => {
      const c = e.code || '', m = e.message || String(e);
      const why = c === '42P01' || /does not exist|schema cache/i.test(m) ? 'A table is missing. Run supabase.sql in the Supabase SQL Editor.'
        : c === '42501' || /permission denied|row-level security/i.test(m) ? 'Row Level Security is blocking this admin. Check that the policies allow your admin emails.'
        : /jwt/i.test(m) ? 'Your session expired. Log out and sign in again.'
        : 'Unrecognised error.';
      pane.innerHTML = `<p class="err" style="white-space:pre-wrap">${esc(why + '\n\nTechnical details: ' + m + (c ? ' | code ' + c : ''))}</p>`;
    });
  }

  const tally = (a, f) => { const m = {}; a.forEach(x => { const k = f(x); if (k) m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const tbl = (t, rows, h) => `<section class="ad-card"><h3>${t}</h3>${rows.length ? `<div class="ad-scroll"><table><thead><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="mut">No data yet.</p>'}</section>`;

  /* ---------- Overview ---------- */
  async function overview() {
    const since = new Date(Date.now() - 30 * 864e5).toISOString();
    const [{ data: ev, error }, { data: pr }, { data: po }, { count: ec }] = await Promise.all([
      sb.from('events').select('type,path,label,item_type,item_id,session_id,referrer,device,created_at').gte('created_at', since).order('created_at', { ascending: false }).limit(20000),
      sb.from('properties').select('id,title'), sb.from('posts').select('id,title'),
      sb.from('enquiries').select('*', { count: 'exact', head: true })]);
    if (error) throw error;
    const pv = ev.filter(e => e.type === 'pageview'), ck = ev.filter(e => e.type === 'click');
    const vis = new Set(pv.map(e => e.session_id)).size;
    const today = new Date().toDateString(), tv = new Set(pv.filter(e => new Date(e.created_at).toDateString() === today).map(e => e.session_id)).size;
    const days = [...Array(14)].map((_, i) => { const d = new Date(Date.now() - (13 - i) * 864e5); return [d.toDateString(), d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), 0]; });
    pv.forEach(e => { const d = days.find(x => x[0] === new Date(e.created_at).toDateString()); if (d) d[2]++; });
    const mx = Math.max(1, ...days.map(d => d[2]));
    const name = (list, id) => (list.find(x => x.id === id) || {}).title || id;
    const rank = (type, list) => {
      const m = {};
      ev.filter(e => e.item_type === type).forEach(e => { const r = m[e.item_id] = m[e.item_id] || [0, 0]; if (e.type === 'item_view') r[0]++; else if (e.type === 'click') r[1]++; });
      return Object.entries(m).sort((a, b) => (b[1][0] + b[1][1]) - (a[1][0] + a[1][1])).slice(0, 10).map(([id, r], i) => [i + 1, name(list || [], id), r[0], r[1]]);
    };
    pane.innerHTML = `<div class="ad-stats"><div><b>${pv.length}</b><span>Page views, 30 days</span></div><div><b>${vis}</b><span>Visitors, 30 days</span></div><div><b>${tv}</b><span>Visitors today</span></div><div><b>${ck.length}</b><span>Clicks, 30 days</span></div><div><b>${ec || 0}</b><span>Enquiries, all time</span></div></div>
    <section class="ad-card"><h3>Page views, last 14 days</h3><div class="ad-bars">${days.map(d => `<div title="${d[1]}: ${d[2]} views"><i style="height:${Math.round(d[2] / mx * 100)}%"></i><span>${d[1].split(' ')[0]}</span></div>`).join('')}</div></section>
    <div class="ad-two">${tbl('Page ranking', tally(pv, e => e.path).slice(0, 10).map(([k, v], i) => [i + 1, k, v]), ['#', 'Page', 'Views'])}${tbl('Property ranking', rank('property', pr), ['#', 'Property', 'Views', 'Clicks'])}
    ${tbl('Blog ranking', rank('post', po), ['#', 'Article', 'Views', 'Clicks'])}${tbl('Most clicked', tally(ck, e => e.label).slice(0, 10), ['Button or link', 'Clicks'])}
    ${tbl('Devices', tally(pv, e => e.device), ['Device', 'Views'])}${tbl('Traffic sources', tally(pv, e => e.referrer), ['Source', 'Views'])}</div>`;
  }

  /* ---------- Helpers ---------- */
  async function up(file, folder) {
    const n = folder + '/' + Date.now() + '-' + file.name.replace(/[^a-z0-9.]+/gi, '-');
    const { error } = await sb.storage.from('media').upload(n, file); if (error) throw error;
    return sb.storage.from('media').getPublicUrl(n).data.publicUrl;
  }
  const btn = (a, id, t) => `<button class="ad-b" data-a="${a}" data-id="${id}">${t}</button>`;
  const wire = (fn) => pane.querySelectorAll('[data-a]').forEach(b => b.onclick = () => fn(b.dataset.a, b.dataset.id, b));

  const TYPES = ['House', 'Duplex', 'Town house', 'Apartment', 'Bungalow', 'Land', 'Commercial'];
  const top = id => document.getElementById(id).scrollIntoView({ behavior: 'smooth', block: 'start' });

  /* ---------- Photo helpers (up to 5 photos) ---------- */
  const MAXIMG = 5;
  const nimg = p => (Array.isArray(p.images) && p.images.length) ? p.images.length : ((p.image_url || p.cover_url) ? 1 : 0);
  const startImgs = p => (Array.isArray(p.images) && p.images.length) ? p.images : ((p.image_url || p.cover_url) ? [p.image_url || p.cover_url] : []);
  const dbHint = m => (/images/.test(m) && /column|schema cache/i.test(m)) ? m + '\n\nRun multi-images.sql in the Supabase SQL Editor first, then try again.' : m;

  // Shrinks big phone photos (max 1600px) so uploads are fast and pages load quickly
  async function shrink(file) {
    try {
      if (!/^image\/(jpe?g|png|webp)$/i.test(file.type)) return file;
      const url = URL.createObjectURL(file);
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
      URL.revokeObjectURL(url);
      const sc = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      if (sc === 1 && file.size < 800000) return file;
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * sc); c.height = Math.round(img.naturalHeight * sc);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.82));
      return blob && blob.size < file.size ? blob : file;
    } catch (e) { return file; }
  }

  async function upOne(file, folder) {
    const f = await shrink(file);
    const resized = f !== file;
    const base = file.name.replace(/\.[^.]+$/, '').replace(/[^a-z0-9]+/gi, '-').slice(0, 40) || 'photo';
    const ext = resized ? 'jpg' : ((file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg');
    const n = folder + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 6) + '-' + base + '.' + ext;
    const { error } = await sb.storage.from('media').upload(n, f, { contentType: resized ? 'image/jpeg' : (file.type || 'image/jpeg'), cacheControl: '31536000' });
    if (error) throw error;
    return sb.storage.from('media').getPublicUrl(n).data.publicUrl;
  }

  // Ordered photo list with previews, "Make cover" and "Remove". The first photo is the cover.
  function imgPicker(box, input) {
    let items = [];
    const draw = () => {
      box.innerHTML = items.map((it, i) => `<div class="ad-th"><img src="${esc(it.url || it.prev)}" alt="">${i === 0 ? '<span class="ad-cv">Cover</span>' : ''}<div>${i > 0 ? `<button type="button" class="ad-b" data-t="first" data-i="${i}">Make cover</button>` : ''}<button type="button" class="ad-b" data-t="rm" data-i="${i}">Remove</button></div></div>`).join('') + (items.length ? `<p class="mut" style="width:100%;font-size:.88rem">${items.length} of ${MAXIMG} photos</p>` : '');
      box.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
        const i = +b.dataset.i;
        if (b.dataset.t === 'rm') { const r = items.splice(i, 1)[0]; if (r.prev) URL.revokeObjectURL(r.prev); }
        else items.unshift(items.splice(i, 1)[0]);
        draw();
      });
    };
    input.onchange = () => {
      const files = [...input.files]; input.value = '';
      const room = Math.max(0, MAXIMG - items.length);
      files.slice(0, room).forEach(f => items.push({ file: f, prev: URL.createObjectURL(f) }));
      if (files.length > room) alert('You can add up to ' + MAXIMG + ' photos. The extra photos were skipped.');
      draw();
    };
    return {
      set(urls) { items = (urls || []).map(u => ({ url: u })); draw(); },
      clear() { items.forEach(i => i.prev && URL.revokeObjectURL(i.prev)); items = []; draw(); },
      count: () => items.length,
      async save(folder, onStep) {
        const out = [], total = items.filter(i => i.file).length; let n = 0;
        for (const it of items) { if (it.url) out.push(it.url); else { onStep && onStep(++n, total); out.push(await upOne(it.file, folder)); } }
        return out;
      }
    };
  }

  /* ---------- Properties ---------- */
  async function props() {
    const { data, error } = await sb.from('properties').select('*').order('created_at', { ascending: false }); if (error) throw error;
    pane.innerHTML = `<section class="ad-card" id="pc1"><h3 id="ph">Add a property</h3><form id="pf" class="ad-form"><input type="hidden" name="rid"><label>Title<input name="title" required></label><label>Location<input name="location" required></label><label>Price (as shown, e.g. ₦120,000,000)<input name="price" required></label><label>Category<select name="status"><option>For sale</option><option>For lease</option></select></label><label>Property type<select name="property_type">${TYPES.map(t => `<option>${t}</option>`).join('')}</select></label><label>Bedrooms<input name="bedrooms" type="number" min="0"></label><label>Bathrooms<input name="bathrooms" type="number" min="0"></label><label class="w">Description<textarea name="description" rows="4"></textarea></label><label class="w">Photos <span class="mut">(up to 5, the first one is the cover. You can pick several at once.)</span><input name="image" type="file" accept="image/*" multiple></label><div class="w ad-thumbs" id="pth"></div><label class="chk"><input name="published" type="checkbox" checked> Published</label><button class="btn" type="submit" id="sb">Save property</button><button class="btn line" type="button" id="cx" hidden>Cancel edit</button><p class="fs" role="status" style="white-space:pre-wrap"></p></form></section>
    <section class="ad-card"><h3>All properties (${data.length})</h3><div class="ad-scroll"><table><thead><tr><th>Property</th><th>Price</th><th>Category</th><th>Status</th><th>Actions</th></tr></thead><tbody>${data.map(p => `<tr><td>${esc(p.title)}<br><span class="mut">${esc(p.location)}</span><br><span class="mut">${nimg(p)} photo(s)</span></td><td>${esc(p.price)}</td><td>${esc(p.status)}<br><span class="mut">${esc(p.property_type || '')}</span></td><td>${p.published ? 'Published' : 'Hidden'}</td><td>${btn('edit', p.id, 'Edit')} ${btn('pub', p.id, p.published ? 'Hide' : 'Publish')} ${btn('del', p.id, 'Delete')}</td></tr>`).join('')}</tbody></table></div></section>`;
    const f = $('#pf'), F = f.elements, pk = imgPicker($('#pth'), F.image);
    const reset = () => { f.reset(); pk.clear(); F.rid.value = ''; $('#ph').textContent = 'Add a property'; $('#sb').textContent = 'Save property'; $('#cx').hidden = true; };
    $('#cx').onclick = reset;
    f.onsubmit = async e => {
      e.preventDefault(); const s = f.querySelector('.fs'), sbtn = $('#sb'); s.className = 'fs'; s.textContent = 'Saving…'; sbtn.disabled = true;
      try {
        if (!pk.count()) throw new Error('Add at least one photo.');
        const images = await pk.save('properties', (n, t) => { s.textContent = 'Uploading photo ' + n + ' of ' + t + '…'; });
        s.textContent = 'Saving…';
        const row = { title: F.title.value, location: F.location.value, price: F.price.value, status: F.status.value, property_type: F.property_type.value, bedrooms: F.bedrooms.value || null, bathrooms: F.bathrooms.value || null, description: F.description.value, published: F.published.checked, images, image_url: images[0] };
        const r = F.rid.value ? await sb.from('properties').update(row).eq('id', F.rid.value) : await sb.from('properties').insert(row);
        if (r.error) throw r.error; show('props');
      } catch (er) { s.textContent = dbHint(er.message || String(er)); s.className = 'fs err'; sbtn.disabled = false; }
    };
    wire(async (a, id) => {
      const p = data.find(x => x.id === id);
      if (a === 'edit') {
        F.rid.value = id; F.title.value = p.title; F.location.value = p.location; F.price.value = p.price; F.status.value = p.status; F.property_type.value = p.property_type || TYPES[0];
        F.bedrooms.value = p.bedrooms ?? ''; F.bathrooms.value = p.bathrooms ?? ''; F.description.value = p.description || ''; F.published.checked = p.published;
        pk.set(startImgs(p));
        $('#ph').textContent = 'Edit property'; $('#sb').textContent = 'Update property'; $('#cx').hidden = false; top('pc1'); return;
      }
      if (a === 'del') { if (!confirm('Delete this property? It will also disappear from the website.')) return; await sb.from('properties').delete().eq('id', id); }
      else await sb.from('properties').update({ published: !p.published }).eq('id', id);
      show('props');
    });
  }

  /* ---------- Blog ---------- */
  async function blog() {
    const { data, error } = await sb.from('posts').select('*').order('created_at', { ascending: false }); if (error) throw error;
    pane.innerHTML = `<section class="ad-card" id="bc1"><h3 id="bh">Write an article</h3><form id="bf" class="ad-form"><input type="hidden" name="rid"><label class="w">Title<input name="title" required></label><label class="w">Short summary (shown on the blog page)<textarea name="excerpt" rows="2" required></textarea></label><label class="w">Article (leave a blank line between paragraphs)<textarea name="content" rows="10" required></textarea></label><label class="w">Photos <span class="mut">(optional, up to 5, the first one is the cover. You can pick several at once.)</span><input name="cover" type="file" accept="image/*" multiple></label><div class="w ad-thumbs" id="bth"></div><label class="chk"><input name="published" type="checkbox" checked> Published</label><button class="btn" type="submit" id="bs">Save article</button><button class="btn line" type="button" id="bx" hidden>Cancel edit</button><p class="fs" role="status" style="white-space:pre-wrap"></p></form></section>
    <section class="ad-card"><h3>All articles (${data.length})</h3><div class="ad-scroll"><table><thead><tr><th>Title</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead><tbody>${data.map(p => `<tr><td>${esc(p.title)}<br><span class="mut">${nimg(p)} photo(s)</span></td><td>${fd(p.created_at)}</td><td>${p.published ? 'Published' : 'Draft'}</td><td>${btn('edit', p.id, 'Edit')} ${btn('pub', p.id, p.published ? 'Unpublish' : 'Publish')} ${btn('del', p.id, 'Delete')}</td></tr>`).join('')}</tbody></table></div></section>`;
    const f = $('#bf'), F = f.elements, pk = imgPicker($('#bth'), F.cover);
    const reset = () => { f.reset(); pk.clear(); F.rid.value = ''; $('#bh').textContent = 'Write an article'; $('#bs').textContent = 'Save article'; $('#bx').hidden = true; };
    $('#bx').onclick = reset;
    f.onsubmit = async e => {
      e.preventDefault(); const s = f.querySelector('.fs'), sbtn = $('#bs'); s.className = 'fs'; s.textContent = 'Saving…'; sbtn.disabled = true;
      try {
        const images = await pk.save('blog', (n, t) => { s.textContent = 'Uploading photo ' + n + ' of ' + t + '…'; });
        s.textContent = 'Saving…';
        const row = { title: F.title.value, excerpt: F.excerpt.value, content: F.content.value, published: F.published.checked, images, cover_url: images[0] || null };
        let r;
        if (F.rid.value) r = await sb.from('posts').update(row).eq('id', F.rid.value);
        else { row.slug = F.title.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) + '-' + Math.random().toString(36).slice(2, 6); r = await sb.from('posts').insert(row); }
        if (r.error) throw r.error; show('blog');
      } catch (er) { s.textContent = dbHint(er.message || String(er)); s.className = 'fs err'; sbtn.disabled = false; }
    };
    wire(async (a, id) => {
      const p = data.find(x => x.id === id);
      if (a === 'edit') {
        F.rid.value = id; F.title.value = p.title; F.excerpt.value = p.excerpt || ''; F.content.value = p.content; F.published.checked = p.published;
        pk.set(startImgs(p));
        $('#bh').textContent = 'Edit article'; $('#bs').textContent = 'Update article'; $('#bx').hidden = false; top('bc1'); return;
      }
      if (a === 'del') { if (!confirm('Delete this article?')) return; await sb.from('posts').delete().eq('id', id); }
      else await sb.from('posts').update({ published: !p.published }).eq('id', id);
      show('blog');
    });
  }

  /* ---------- Enquiries ---------- */
  async function enq() {
    const { data, error } = await sb.from('enquiries').select('*').order('created_at', { ascending: false }).limit(200); if (error) throw error;
    pane.innerHTML = `<section class="ad-card"><h3>Enquiries (${data.length})</h3>${data.length ? data.map(q => `<div class="ad-enq"><div><b>${esc(q.name)}</b> <span class="mut">${fd(q.created_at)}</span><br>${esc(q.interest || '')}<br><a href="tel:${esc(q.phone)}">${esc(q.phone)}</a> · <a href="mailto:${esc(q.email)}">${esc(q.email)}</a><p>${esc(q.message).replace(/\n/g, '<br>')}</p></div>${btn('done', q.id, q.handled ? 'Mark as new' : 'Mark as handled')}</div>`).join('') : '<p class="mut">No enquiries yet.</p>'}</section>`;
    wire(async (a, id) => { const q = data.find(x => x.id === id); await sb.from('enquiries').update({ handled: !q.handled }).eq('id', id); show('enq'); });
  }

  init();
})();
