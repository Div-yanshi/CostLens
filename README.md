# CostLens

A super‑simple one‑page app that searches real‑time product results (Google Shopping via SerpAPI), then lets you **sort by price / rating / reviews** and filter by **min rating / max price**.

- Frontend: **HTML + CSS + Vanilla JS** (single page)
- Backend: **Node.js + Express**
- Data: **SerpAPI Google Shopping** (real‑time)

---

## 1) Quick Start (Very Simple Words)

1. **Install Node.js** if you don't have it yet: https://nodejs.org/
2. **Unzip** this folder somewhere on your computer.
3. In the unzipped folder, create a file named **`.env`** with this line (use your real key):
   ```env
   SERPAPI_KEY=YOUR_SERPAPI_KEY_HERE
   ```
4. Open a **terminal** in this folder and run:
   ```bash
   npm install
   npm start
   ```
5. Open your browser at **http://localhost:3000**  
   Type **smartphone** (or anything) and press **Search**.

That’s it. 🎉

---

## 2) How It Works

- The browser calls **`/api/search?q=your words`** on the Node server.
- The server calls **SerpAPI** (`engine=google_shopping`) with your query.
- It normalizes results (title, link, source, price, rating, reviews).
- It applies **filters** and **sorting** (price/rating/reviews).
- The page shows cards with price, rating, reviews, and where it’s sold.

---

## 3) Tips

- You can change country/language by adding `gl` and `hl` to the URL, e.g.
  - `?gl=in&hl=en` (default India/English)
  - `?gl=us&hl=en` (United States)
- If you open `index.html` directly from file system it won’t work. Use the Node server so it can call the API safely without exposing your key.
- Edit styles in `public/styles.css`.

---

## 4) Project Structure

```
costlens/
├─ public/
│  ├─ index.html
│  ├─ styles.css
│  └─ app.js
├─ server.js
├─ package.json
└─ .env            (you create this with your SerpAPI key)
```

---

## 5) Environment File Example

Create `.env` (next to `server.js`) and paste your key:

```env
SERPAPI_KEY=YOUR_SERPAPI_KEY_HERE
```

> Keep this file **private**. Do not push it to GitHub.

---

## 6) Common Issues

- **Missing SERPAPI_KEY**: make sure `.env` exists and has the key.
- **No results**: try a broader keyword, or try a different `gl` (country).
- **CORS / Mixed content**: always run via `npm start` and use `http://localhost:3000`.