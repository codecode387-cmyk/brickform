(function () {
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const date = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const page = location.pathname.split('/').pop() || 'index.html';

  // Menu: open on phones, hide while scrolling down, show while scrolling up
  const hd = $('header'), mb = $('#mb'), nv = $('#nv');
  mb.onclick = () => { const o = nv.classList.toggle('open'); mb.setAttribute('aria-expanded', o); };
  let ly = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    if (y > ly && y > 120 && !nv.classList.contains('open')) hd.classList.add('hide');
    else if (y < ly) hd.classList.remove('hide');
    ly = y;
  }, { passive: true });

  // Visitor tracking
  const sid = (() => { try { let s = localStorage.getItem('bf_sid'); if (!s) { s = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)); localStorage.setItem('bf_sid', s); } return s; } catch (e) { return 'anon'; } })();
  let ref = 'direct'; try { if (document.referrer) ref = new URL(document.referrer).hostname || 'direct'; } catch (e) {}
  function track(type, label, x) {
    if (!window.sb) return;
    sb.from('events').insert({ type, path: page, label: String(label || '').slice(0, 120), item_type: x && x.type || null, item_id: x && x.id ? String(x.id) : null, href: x && x.href || null, session_id: sid, referrer: ref, device: innerWidth < 768 ? 'mobile' : 'desktop' }).then(() => {}, () => {});
  }
  track('pageview', document.title);
  document.addEventListener('click', e => {
    const a = e.target.closest('a,button'); if (!a || a.id === 'mb') return;
    track('click', a.dataset.label || a.textContent.trim(), { type: a.dataset.itemType, id: a.dataset.itemId, href: a.getAttribute('href') });
  });

  // Property cards
  const I = {
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
    bed: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18V6M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.6"/></svg>',
    bath: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM6 12V6a2 2 0 0 1 3.5-1.3M7 19l-1 2M17 19l1 2"/></svg>',
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21V9l8-5 8 5v12zM10 21v-6h4v6"/></svg>'
  };
  const card = p => `<a class="pc" href="property.html?id=${encodeURIComponent(p.id)}" data-label="Property: ${esc(p.title)}" data-item-type="property" data-item-id="${esc(p.id)}"><div class="pimg"><img src="${esc(p.image_url || 'images/house-1.jpg')}" alt="${esc(p.title)}, ${esc(p.location)}" loading="lazy"><span class="pb${p.status === 'For sale' ? ' sale' : ''}">${esc(p.status)}</span>${p.property_type ? `<span class="pt">${esc(p.property_type)}</span>` : ''}<span class="pp">${esc(p.price)}</span></div><div class="pbd"><h3>${esc(p.title)}</h3><p class="pl">${I.pin}<span>${esc(p.location)}</span></p><div class="pm">${p.bedrooms != null ? `<span>${I.bed}${esc(p.bedrooms)}<i> bed</i></span>` : ''}${p.bathrooms != null ? `<span>${I.bath}${esc(p.bathrooms)}<i> bath</i></span>` : ''}<em>View →</em></div></div></a>`;
  const empty = t => `<p class="mut" style="grid-column:1/-1">${t}</p>`;

  async function props() {
    const feat = $('#featured'), list = $('#pl');
    if (feat) { const a = await getProperties({ limit: 6 }); feat.innerHTML = a.length ? a.map(card).join('') : empty('New properties are coming soon.'); }
    if (list) {
      const all = await getProperties(); let st = 'All', ty = '', q = '';
      const types = [...new Set(all.map(p => p.property_type).filter(Boolean))];
      $('#ty').innerHTML = '<option value="">All types</option>' + types.map(t => `<option>${esc(t)}</option>`).join('');
      const go = () => {
        $('#ch').innerHTML = ['All', 'For sale', 'For lease'].map(x => `<button aria-pressed="${x === st}">${x}</button>`).join('');
        const s = all.filter(p => (st === 'All' || p.status === st) && (!ty || p.property_type === ty) && (!q || (p.title + ' ' + p.location).toLowerCase().includes(q)));
        $('#cnt').textContent = s.length + (s.length === 1 ? ' property' : ' properties');
        list.innerHTML = s.length ? s.map(card).join('') : empty(all.length ? 'No properties match your search.' : 'No properties are listed yet. Please check back soon.');
        $('#ch').querySelectorAll('button').forEach(b => b.onclick = () => { st = b.textContent; go(); });
      };
      $('#ty').onchange = e => { ty = e.target.value; go(); };
      $('#q').oninput = e => { q = e.target.value.trim().toLowerCase(); go(); };
      go();
    }
  }
  async function detail() {
    const box = $('#pd'); if (!box) return;
    const id = new URLSearchParams(location.search).get('id');
    const p = id && await getProperty(id);
    if (!p) { box.innerHTML = '<p class="mut">This property could not be found. <a class="lnk" href="properties.html">See all properties</a></p>'; return; }
    document.title = p.title + ' | Brickform Nigeria Limited';
    track('item_view', p.title, { type: 'property', id: p.id });
    const sp = (ic, v, l) => v != null && v !== '' ? `<div>${ic}<b>${esc(v)}</b>${l}</div>` : '';
    box.innerHTML = `<a class="lnk" style="margin:0 0 18px" href="properties.html">← All properties</a><div class="pdx"><div class="pdi"><img src="${esc(p.image_url)}" alt="${esc(p.title)}"><span class="pb${p.status === 'For sale' ? ' sale' : ''}">${esc(p.status)}</span></div><aside class="pdp"><span class="eyebrow">${esc(p.property_type || 'Property')}</span><h1>${esc(p.title)}</h1><p class="pl">${I.pin}<span>${esc(p.location)}</span></p><div class="pdprice">${esc(p.price)}</div><div class="specs">${sp(I.bed, p.bedrooms, 'Bedrooms')}${sp(I.bath, p.bathrooms, 'Bathrooms')}${sp(I.home, p.property_type, 'Type')}</div>${p.description ? `<p class="pdesc">${esc(p.description).replace(/\n/g, '<br>')}</p>` : ''}<div class="btns" style="margin-top:22px"><a class="btn" href="contact.html?subject=${encodeURIComponent('Enquiry: ' + p.title + ', ' + p.location)}">Enquire about this property</a><a class="btn line" href="tel:+2347069622570">Call us</a></div></aside></div>`;
  }
  async function blog() {
    const l = $('#bl'); if (!l) return;
    const a = await getPosts();
    l.innerHTML = a.length ? a.map(p => `<article class="card">${p.cover_url ? `<img src="${esc(p.cover_url)}" alt="" loading="lazy">` : ''}<div class="b"><span class="mut" style="font-size:.88rem">${date(p.created_at)}</span><h3>${esc(p.title)}</h3><p class="mut">${esc(p.excerpt)}</p><a class="btn line" data-item-type="post" data-item-id="${esc(p.id)}" data-label="Read: ${esc(p.title)}" href="post.html?slug=${encodeURIComponent(p.slug)}">Read article</a></div></article>`).join('') : empty('No articles yet. Please check back soon.');
  }
  async function post() {
    const box = $('#post'); if (!box) return;
    const p = await getPost(new URLSearchParams(location.search).get('slug'));
    if (!p) { box.innerHTML = empty('This article could not be found. <a class="lnk" href="blog.html">Back to the blog</a>'); return; }
    document.title = p.title + ' | Brickform Nigeria Limited';
    track('item_view', p.title, { type: 'post', id: p.id });
    box.innerHTML = `<p class="mut">${date(p.created_at)}</p><h1 style="font-size:clamp(1.6rem,4.5vw,3.2rem);margin:10px 0 24px">${esc(p.title)}</h1>${p.cover_url ? `<img src="${esc(p.cover_url)}" alt="" style="border-radius:10px;margin-bottom:28px;width:100%">` : ''}<div class="prose">${esc(p.content).split(/\n\n+/).map(x => '<p>' + x.replace(/\n/g, '<br>') + '</p>').join('')}</div><a class="lnk" href="blog.html">Back to the blog</a>`;
  }

  // Enquiry forms
  document.querySelectorAll('.enq').forEach(fm => {
    const s = new URLSearchParams(location.search).get('subject');
    if (s && fm.message) fm.message.value = s + '\n\n';
    fm.onsubmit = async e => {
      e.preventDefault();
      const st = fm.querySelector('.fs'), b = fm.querySelector('button'); b.disabled = true; st.textContent = 'Sending…';
      try {
        await submitEnquiry({ name: fm.name.value.trim(), phone: fm.phone.value.trim(), email: fm.email.value.trim(), interest: fm.interest.value, message: fm.message.value.trim() });
        fm.reset(); st.textContent = 'Thank you. We have received your enquiry and will get back to you soon.';
        track('enquiry', 'Enquiry sent');
      } catch (err) { console.warn(err); st.innerHTML = 'Sorry, we could not send that. Please call 07069622570 or email <a href="mailto:brickformng@gmail.com">brickformng@gmail.com</a>.'; }
      b.disabled = false;
    };
  });

  // Project search
  const ps = $('#ps');
  if (ps) ps.oninput = () => { const q = ps.value.toLowerCase(); document.querySelectorAll('.prj').forEach(r => r.hidden = !r.textContent.toLowerCase().includes(q)); };

  // Scroll animations and hero video
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const hv = $('.hv'); if (hv) { if (still) hv.pause(); else hv.play().catch(() => {}); }
  const io = !still && 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return; const el = en.target; io.unobserve(el); el.classList.add('in');
    setTimeout(() => { el.classList.remove('rv', 'in'); el.style.removeProperty('--d'); }, 1300);
  }), { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }) : null;
  function reveal() {
    if (!io) return;
    document.querySelectorAll('main h2, main .sec-h, .card, .pc, .vc, .wi, .wimg, .two > *, .list > div, a.row, .prj, .legal > *, .marq').forEach(el => {
      if (el.dataset.rv) return; el.dataset.rv = 1;
      const i = [...el.parentElement.children].indexOf(el); el.style.setProperty('--d', Math.min(i, 5) * 0.08 + 's');
      el.classList.add('rv'); io.observe(el);
    });
  }
  reveal();
  Promise.all([props(), detail(), blog(), post()]).then(reveal);
})();
