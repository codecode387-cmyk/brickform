(function () {
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Mobile menu
  const mb = $('#mb'), nv = $('#nv');
  mb.onclick = () => { const o = nv.classList.toggle('open'); mb.setAttribute('aria-expanded', o); };

  // Property cards
  const card = p => `<article class="card"><img src="${esc(p.image)}" alt="${esc(p.title)}, ${esc(p.location)}" loading="lazy"><div class="b"><span class="tag${p.status === 'For sale' ? ' on' : ''}">${esc(p.status)}</span><h3>${esc(p.title)}</h3><p class="mut">${esc(p.location)} · ${esc(p.bedrooms)} bedrooms</p><div class="price">${esc(p.price)}</div><span class="mut" style="font-size:.82rem">Sample listing</span><a class="btn" href="mailto:brickformng@gmail.com?subject=${encodeURIComponent('Enquiry: ' + p.title + ', ' + p.location)}">View Property</a></div></article>`;

  async function showProperties() {
    const feat = $('#featured'), list = $('#pl');
    if (!feat && !list) return;
    let all = [];
    try { all = await getProperties(); } catch (e) { console.error(e); }
    if (feat) feat.innerHTML = all.slice(0, 3).map(card).join('');
    if (list) {
      let f = 'All';
      const go = () => {
        $('#ch').innerHTML = ['All', 'For sale', 'For lease'].map(x => `<button aria-pressed="${x === f}">${x}</button>`).join('');
        const shown = all.filter(p => f === 'All' || p.status === f);
        list.innerHTML = shown.length ? shown.map(card).join('') : '<p class="mut">No properties to show yet.</p>';
        $('#ch').querySelectorAll('button').forEach(b => b.onclick = () => { f = b.textContent; go(); });
      };
      go();
    }
  }
  showProperties();

  // Enquiry form
  const fm = $('#fm');
  if (fm) fm.onsubmit = async e => {
    e.preventDefault();
    try {
      await submitEnquiry({ name: $('#n').value, phone: $('#ph').value, email: $('#em').value, interest: $('#in').value, message: $('#ms').value });
    } catch (err) { console.error(err); alert('Sorry, your enquiry could not be sent. Please call 07069622570.'); }
  };
})();
