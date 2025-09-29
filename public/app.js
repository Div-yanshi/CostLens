const el = (id) => document.getElementById(id);
const $results = el('results');
const $empty = el('empty');
const $loading = el('loading');
const $meta = el('meta');

const $q = el('searchInput');
const $btn = el('searchBtn');
const $apply = el('applyBtn');
const $sort = el('sortSelect');
const $minRating = el('minRating');
const $maxPrice  = el('maxPrice');

async function search() {
  const q = $q.value.trim();
  if (!q) {
    $results.innerHTML = '';
    $empty.classList.remove('hidden');
    $meta.textContent = '';
    return;
  }
  const params = new URLSearchParams();
  params.set('q', q);
  const s = $sort.value.trim();
  if (s) params.set('sort', s);
  const mr = parseFloat($minRating.value);
  const mp = parseFloat($maxPrice.value);
  if (!isNaN(mr)) params.set('min_rating', mr);
  if (!isNaN(mp)) params.set('max_price', mp);

  $loading.classList.remove('hidden');
  $empty.classList.add('hidden');
  $results.innerHTML = '';
  $meta.textContent = '';

  try {
    const res = await fetch(`/api/search?${params.toString()}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || 'Failed');
    renderMeta(data);
    renderResults(data.items || []);
  } catch (e) {
    console.error(e);
    $empty.textContent = 'Something went wrong. Try again.';
    $empty.classList.remove('hidden');
  } finally {
    $loading.classList.add('hidden');
  }
}

function renderMeta(data) {
  const bits = [];
  bits.push(`Showing ${data.count} results for “${data.query}”`);
  if (data.sort && data.sort !== 'relevance') bits.push(`Sorted by ${data.sort.replace('_', ' ')}`);
  if (data.filters?.min_rating) bits.push(`Min rating: ${data.filters.min_rating}`);
  if (data.filters?.max_price) bits.push(`Max price: ${data.filters.max_price}`);
  $meta.textContent = bits.join(' · ');
}

function formatPrice(item) {
  if (item.price_str) return item.price_str;
  if (item.price != null) {
    const currency = item.currency || '₹';
    return `${currency} ${item.price.toLocaleString()}`;
  }
  return '—';
}

function renderResults(items) {
  if (!items.length) {
    $empty.textContent = 'No results. Try tweaking filters or a different keyword.';
    $empty.classList.remove('hidden');
    return;
  }
  const html = items.map(it => `
    <article class="card">
      <img class="thumb" src="${it.thumbnail || ''}" alt="" loading="lazy" />
      <div class="content">
        <a class="title" href="${it.link}" target="_blank" rel="noreferrer">${escapeHtml(it.title)}</a>
        <div class="row">
          <div class="price">${formatPrice(it)}</div>
          <div class="badges">
            ${it.rating != null ? `<span class="badge">⭐ ${it.rating.toFixed(1)}</span>` : ''}
            ${it.reviews != null ? `<span class="badge">💬 ${it.reviews}</span>` : ''}
            ${it.source ? `<span class="badge">🏬 ${escapeHtml(it.source)}</span>` : ''}
          </div>
        </div>
      </div>
    </article>
  `).join('');
  $results.innerHTML = html;
}

function escapeHtml(str) {
  return String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
}

$btn.addEventListener('click', search);
$apply.addEventListener('click', search);
$q.addEventListener('keydown', (e) => { if (e.key === 'Enter') search(); });

// Try a default example
$q.value = 'smartphone';
search();