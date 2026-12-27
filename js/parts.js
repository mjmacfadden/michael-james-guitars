// Amazon Affiliate Parts Storefront (Shopazon integration for Michael James Guitars)
// Powers parts.html (catalog + search/category filters) and part.html?id=... (dedicated product pages).
(function () {
  function affiliateUrl(product, tag) {
    const asin = String(product.asin || '').trim();
    const base = asin ? `https://www.amazon.com/dp/${encodeURIComponent(asin)}` : product.amazonUrl;
    if (!base) return '#';
    const sep = base.includes('?') ? '&' : '?';
    return `${base}${sep}tag=${encodeURIComponent(tag || AMAZON_ASSOCIATE_TAG)}`;
  }

  function renderPartCard(p, tag) {
    const detailHref = `part.html?id=${encodeURIComponent(p.id)}`;
    const amzHref = affiliateUrl(p, tag);
    return `
      <article class="card">
        <a href="${detailHref}">
          <img src="${MJG.esc(p.image || 'assets/img/og-image.jpg')}" alt="${MJG.esc(p.name)}" loading="lazy">
        </a>
        <div class="body">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <span class="badge-pill badge-amazon"><i class="bi bi-box-seam" aria-hidden="true"></i>Fulfilled by Amazon</span>
            ${p.category ? `<span class="badge-pill badge-mjg">${MJG.esc(p.category)}</span>` : ''}
          </div>
          <h3><a href="${detailHref}">${MJG.esc(p.name)}</a></h3>
          <p>${MJG.esc(p.shortDescription || p.description || '')}</p>
          <div class="card-actions">
            <button type="button" class="btn btn-amazon" data-add-amz="${MJG.esc(p.id)}"><i class="bi bi-cart-plus" aria-hidden="true"></i>Add to Cart</button>
            <a class="btn btn-outline" href="${detailHref}">Details</a>
          </div>
          <a href="${MJG.esc(amzHref)}" target="_blank" rel="noopener noreferrer sponsored" style="font-size:0.82rem;text-align:center;margin-top:2px">Check price on Amazon <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i></a>
        </div>
      </article>`;
  }

  async function initPartsCatalog() {
    const grid = document.getElementById('parts-grid');
    if (!grid) return;

    const searchInput = document.getElementById('parts-search');
    const pillsWrap = document.getElementById('parts-filters');
    const disclosureEl = document.getElementById('parts-disclosure');

    const data = await MJG.loadParts();
    const tag = data.associateTag || AMAZON_ASSOCIATE_TAG;
    const products = data.products || [];
    if (disclosureEl && data.disclosure) disclosureEl.textContent = data.disclosure;

    const categories = ['All', ...new Set(products.map((p) => p.category).filter(Boolean))];
    let activeCategory = 'All';
    let query = '';

    function renderFilters() {
      if (!pillsWrap) return;
      pillsWrap.innerHTML = categories
        .map((cat) => `<button type="button" class="filter-pill${cat === activeCategory ? ' active' : ''}" data-cat="${MJG.esc(cat)}">${MJG.esc(cat)}</button>`)
        .join('');
      pillsWrap.querySelectorAll('.filter-pill').forEach((btn) => {
        btn.onclick = () => {
          activeCategory = btn.dataset.cat;
          renderFilters();
          renderGrid();
        };
      });
    }

    function renderGrid() {
      const q = query.trim().toLowerCase();
      const filtered = products.filter((p) => {
        if (activeCategory !== 'All' && p.category !== activeCategory) return false;
        if (!q) return true;
        const hay = [p.name, p.category, p.shortDescription, p.description, ...(p.tags || [])].join(' ').toLowerCase();
        return hay.includes(q);
      });
      if (!filtered.length) {
        grid.innerHTML = '<p class="text-muted">No matching parts found. Try another search or category.</p>';
        return;
      }
      grid.innerHTML = filtered.map((p) => renderPartCard(p, tag)).join('');
      grid.querySelectorAll('[data-add-amz]').forEach((btn) => {
        btn.onclick = () => {
          const prod = products.find((x) => x.id === btn.dataset.addAmz);
          if (!prod) return;
          AmazonCart.add({
            id: prod.id,
            asin: prod.asin,
            name: prod.name,
            image: prod.image,
            url: affiliateUrl(prod, tag),
            qty: 1
          });
        };
      });
    }

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        query = e.target.value || '';
        renderGrid();
      });
    }

    renderFilters();
    renderGrid();
  }

  async function initPartDetail() {
    const detail = document.getElementById('part-detail');
    if (!detail) return;

    const data = await MJG.loadParts();
    const tag = data.associateTag || AMAZON_ASSOCIATE_TAG;
    const products = data.products || [];
    const id = new URLSearchParams(location.search).get('id');
    const p = products.find((x) => x.id === id) || products[0];

    if (!p) {
      detail.innerHTML = '<p>Part not found. <a href="parts.html">Back to CBG Parts</a></p>';
      return;
    }

    document.title = `${p.name} | Michael James Guitars`;
    const amzHref = affiliateUrl(p, tag);
    const specs = Object.entries(p.specs || {})
      .map(([k, v]) => `<tr><td><strong>${MJG.esc(k)}</strong></td><td>${MJG.esc(v)}</td></tr>`)
      .join('');

    detail.innerHTML = `
      <div class="product">
        <div>
          <div id="main-img" style="aspect-ratio:4/3">
            <img src="${MJG.esc(p.image || 'assets/img/og-image.jpg')}" alt="${MJG.esc(p.name)}" style="object-fit:contain;background:var(--cbg-surface)">
          </div>
        </div>
        <div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">
            <span class="badge-pill badge-amazon"><i class="bi bi-box-seam" aria-hidden="true"></i>Fulfilled by Amazon</span>
            ${p.category ? `<span class="badge-pill badge-mjg">${MJG.esc(p.category)}</span>` : ''}
          </div>
          <h1>${MJG.esc(p.name)}</h1>
          <p>${MJG.esc(p.description || p.shortDescription || '')}</p>

          <form class="buy-form" id="part-buy-form">
            <label class="qty-label" for="part-qty">Quantity</label>
            <div class="qty-stepper" role="group" aria-label="Quantity">
              <input id="part-qty" type="number" name="qty" min="1" max="10" value="1" required inputmode="numeric" aria-valuemin="1" aria-valuemax="10" aria-valuenow="1">
              <div class="qty-stepper-btns">
                <button type="button" class="qty-btn qty-up" data-qty-step="1" aria-label="Increase quantity">▲</button>
                <button type="button" class="qty-btn qty-down" data-qty-step="-1" aria-label="Decrease quantity">▼</button>
              </div>
            </div>
            <button type="submit" class="btn btn-amazon"><i class="bi bi-cart-plus" aria-hidden="true"></i>Add to Cart (Amazon Parts)</button>
            <a class="btn btn-outline" href="${MJG.esc(amzHref)}" target="_blank" rel="noopener noreferrer sponsored">View &amp; Check Price on Amazon <i class="bi bi-box-arrow-up-right" aria-hidden="true"></i></a>
          </form>

          ${p.builderNotes ? `<div class="builder-notes-box"><h3><i class="bi bi-tools" aria-hidden="true"></i> Builder Notes</h3><p>${MJG.esc(p.builderNotes)}</p></div>` : ''}

          ${specs ? `<h2>Specs</h2><table>${specs}</table>` : ''}
        </div>
      </div>
      <div class="disclosure-box">${MJG.esc(data.disclosure || 'As an Amazon Associate, Michael James Guitars earns from qualifying purchases.')}</div>
    `;

    const formEl = document.getElementById('part-buy-form');
    if (formEl) {
      if (typeof wireBuyQtyStepper === 'function') wireBuyQtyStepper(formEl);
      formEl.onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(formEl);
        AmazonCart.add({
          id: p.id,
          asin: p.asin,
          name: p.name,
          image: p.image,
          url: amzHref,
          qty: Math.max(1, Math.min(10, +fd.get('qty') || 1))
        });
      };
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initPartsCatalog();
    initPartDetail();
  });
})();
