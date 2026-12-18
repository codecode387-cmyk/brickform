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
  const card = p => `<article class="card"><img src="${esc(p.image_url || 'images/house-1.jpg')}" alt="${esc(p.title)}, ${esc(p.location)}" loading="lazy"><div class="b"><span class="tag${p.status === 'For sale' ? ' on' : ''}">${esc(p.status)}</span><h3>${esc(p.title)}</h3><p class="mut">${esc(p.location)}${p.bedrooms ? ' · ' + esc(p.bedrooms) + ' bedrooms' : ''}</p><div class="price">${esc(p.price)}</div>${String(p.id).startsWith('s') ? '<span class="mut" style="font-size:.82rem">Sample listing</span>' : ''}<a class="btn" data-label="View Property: ${esc(p.title)}" data-item-type="property" data-item-id="${esc(p.id)}" href="property.html?id=${encodeURIComponent(p.id)}">View Property</a></div></article>`;
  const empty = t => `<p class="mut">${t}</p>`;

  async function props() {
    const feat = $('#featured'), list = $('#pl');
    if (feat) { const a = await getProperties({ limit: 3 }); feat.innerHTML = a.length ? a.map(card).join('') : empty('New properties are coming soon.'); }
    if (list) {
      const all = await getProperties(); let f = 'All';
      const go = () => {
        $('#ch').innerHTML = ['All', 'For sale', 'For lease'].map(x => `<button aria-pressed="${x === f}">${x}</button>`).join('');
        const s = all.filter(p => f === 'All' || p.status === f);
        list.innerHTML = s.length ? s.map(card).join('') : empty('No properties to show yet.');
        $('#ch').querySelectorAll('button').forEach(b => b.onclick = () => { f = b.textContent; go(); });
      };
      go();
    }
  }
  async function detail() {
    const box = $('#pd'); if (!box) return;
    const id = new URLSearchParams(location.search).get('id');
    const p = id && await getProperty(id);
    if (!p) { box.innerHTML = empty('This property could not be found. <a class="lnk" href="properties.html">See all properties</a>'); return; }
    document.title = p.title + ' | Brickform Nigeria Limited';
    track('item_view', p.title, { type: 'property', id: p.id });
    box.innerHTML = `<div class="two" style="align-items:start"><img src="${esc(p.image_url)}" alt="${esc(p.title)}"><div><span class="tag${p.status === 'For sale' ? ' on' : ''}">${esc(p.status)}</span><h1 style="font-size:clamp(1.6rem,4vw,3rem);margin:12px 0">${esc(p.title)}</h1><p class="mut">${esc(p.location)}</p><div class="price" style="font-size:1.9rem;margin:14px 0">${esc(p.price)}</div><p class="mut">${p.bedrooms ? esc(p.bedrooms) + ' bedrooms' : ''}${p.bathrooms ? ' · ' + esc(p.bathrooms) + ' bathrooms' : ''}</p><p style="margin-top:16px">${esc(p.description).replace(/\n/g, '<br>')}</p><div class="btns" style="margin-top:26px"><a class="btn" href="contact.html?subject=${encodeURIComponent('Enquiry: ' + p.title + ', ' + p.location)}">Enquire about this property</a><a class="btn line" href="properties.html">All properties</a></div></div></div>`;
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
    document.querySelectorAll('main h2, main .sec-h, .card, .vc, .wi, .wimg, .two > *, .list > div, a.row, .prj, .legal > *, .marq').forEach(el => {
      if (el.dataset.rv) return; el.dataset.rv = 1;
      const i = [...el.parentElement.children].indexOf(el); el.style.setProperty('--d', Math.min(i, 5) * 0.08 + 's');
      el.classList.add('rv'); io.observe(el);
    });
  }
  reveal();
  Promise.all([props(), detail(), blog(), post()]).then(reveal);
})();
