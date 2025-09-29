import express from 'express';
import axios from 'axios';
import dotenv from 'dotenv';
import path from 'path';
import cors from 'cors';
import { fileURLToPath } from 'url';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Serve the frontend
app.use(express.static(path.join(__dirname, 'public')));

function normalizeItem(item) {
  // price parsing
  const priceStr = item.price ?? null;
  const extracted =
    typeof item.extracted_price === 'number' ? item.extracted_price : null;
  const priceNum =
    extracted !== null
      ? extracted
      : priceStr
      ? parseFloat(String(priceStr).replace(/[^\d.]/g, ''))
      : null;

  // reviews parsing
  const reviewsRaw = item.reviews ?? item.reviews_count ?? null;
  const reviewsNum =
    reviewsRaw == null ? null : parseInt(String(reviewsRaw).replace(/[^\d]/g, ''));

  // currency best-effort
  let currency = item.currency || null;
  if (!currency && typeof priceStr === 'string') {
    const t = priceStr.trim();
    if (t.startsWith('₹')) currency = 'INR';
    else if (t.startsWith('$')) currency = 'USD';
    else if (t.startsWith('£')) currency = 'GBP';
    else if (t.startsWith('€')) currency = 'EUR';
  }

  return {
    title: item.title,
    // <-- KEY FIX: prefer product_link when link is missing
    link: item.link || item.product_link || (item.product?.link ?? null),
    thumbnail: item.thumbnail || item.image || item.thumbnail_link || null,
    source: item.source || item.source_id || null,
    rating: typeof item.rating === 'number' ? item.rating : null,
    reviews: Number.isFinite(reviewsNum) ? reviewsNum : null,
    price_str: priceStr,
    price: Number.isFinite(priceNum) ? priceNum : null,
    currency
  };
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true, ts: new Date().toISOString() });
});

app.get('/api/search', async (req, res) => {
  try {
    const q = (req.query.q || '').toString().trim();
    const sort = (req.query.sort || '').toString().trim(); // '', price_asc, price_desc, rating_desc, reviews_desc
    const gl = (req.query.gl || 'in').toString().trim(); // country
    const hl = (req.query.hl || 'en').toString().trim(); // language

    const minRating = req.query.min_rating ? parseFloat(req.query.min_rating) : null;
    const maxPrice  = req.query.max_price ? parseFloat(req.query.max_price) : null;

    if (!q) {
      return res.status(400).json({ error: 'Missing required query param: q' });
    }
    if (!process.env.SERPAPI_KEY) {
      return res.status(500).json({ error: 'Missing SERPAPI_KEY in .env' });
    }

    // Call SerpAPI Google Shopping
    const serpUrl = 'https://serpapi.com/search.json';
    const serpParams = {
      engine: 'google_shopping',
      q,
      api_key: process.env.SERPAPI_KEY,
      gl,
      hl
      // num: 100, // optional; SerpAPI may limit results based on plan
    };

    const { data } = await axios.get(serpUrl, { params: serpParams, timeout: 30000 });
    const raw = Array.isArray(data?.shopping_results) ? data.shopping_results : [];

    // Normalize
    let items = raw
      .map(normalizeItem)
      .filter(i => i.title && i.link);

    // Filters
    if (Number.isFinite(minRating)) {
      items = items.filter(i => (i.rating ?? 0) >= minRating);
    }
    if (Number.isFinite(maxPrice)) {
      items = items.filter(i => i.price != null && i.price <= maxPrice);
    }

    // Sort
    if (sort === 'price_asc') {
      items.sort((a, b) => (a.price ?? Number.POSITIVE_INFINITY) - (b.price ?? Number.POSITIVE_INFINITY));
    } else if (sort === 'price_desc') {
      items.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    } else if (sort === 'rating_desc') {
      items.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1) || (b.reviews ?? 0) - (a.reviews ?? 0));
    } else if (sort === 'reviews_desc') {
      items.sort((a, b) => (b.reviews ?? -1) - (a.reviews ?? -1));
    }
    // else: leave the default SerpAPI ordering (relevance)

    res.json({
      query: q,
      gl,
      hl,
      sort: sort || 'relevance',
      filters: {
        min_rating: Number.isFinite(minRating) ? minRating : null,
        max_price: Number.isFinite(maxPrice) ? maxPrice : null
      },
      count: items.length,
      items
    });
  } catch (err) {
    console.error('Search error:', err?.response?.data || err.message);
    const status = err?.response?.status || 500;
    res.status(status).json({
      error: 'Failed to fetch results',
      details: err?.response?.data || err.message
    });
  }
});

// Fallback to SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`CostLens server listening on http://localhost:${PORT}`);
});