# Flower Parfum Web (Astro + Sanity CMS)

Setup dasar website katalog produk parfum menggunakan **Astro**, **Tailwind CSS v4**, dan **Sanity CMS**, siap deploy ke **Cloudflare Pages**.

## Struktur Utama

- `astro.config.mjs` — Konfigurasi Astro (`output: 'static'`), Tailwind CSS, React, dan `@sanity/astro` (embedded Studio di `/studio`).
- `sanity.config.ts` — Konfigurasi Sanity Studio.
- `src/sanity/schemaTypes/` — Skema CMS:
  - `product.ts` (Produk Parfum: kategori, konsentrasi, gender, harga, varian ukuran, foto, piramida aroma, ketahanan, link marketplace)
  - `category.ts` (Kategori Aroma)
  - `siteSettings.ts` (Pengaturan Website & WhatsApp)
- `src/lib/sanity.ts` — Client Sanity, helper gambar (`urlFor`), dan query GROQ (dengan fallback data demo sebelum `.env` diisi).
- `src/pages/index.astro` — Halaman katalog utama.
- `src/pages/produk/[slug].astro` — Halaman detail produk parfum.
- `public/_headers` — Header keamanan & cache untuk Cloudflare Pages.

## 1. Menjalankan Lokal

```bash
npm install
npm run dev
```

- Website katalog: `http://localhost:4321`
- Sanity Studio (CMS): `http://localhost:4321/studio`

## 2. Menghubungkan Sanity CMS

1. Buat project baru di [sanity.io/manage](https://www.sanity.io/manage) (dataset: `production`).
2. Salin **Project ID** ke file `.env`:
   ```env
   PUBLIC_SANITY_PROJECT_ID=xxxx1234
   PUBLIC_SANITY_DATASET=production
   PUBLIC_SANITY_API_VERSION=2026-01-01
   SITE_URL=https://domain-anda.pages.dev
   ```
3. Di Sanity Manage → **API → CORS origins**, tambahkan:
   - `http://localhost:4321` (centang **Allow credentials**)
   - URL Cloudflare Pages Anda, misalnya `https://flowerparfum-web.pages.dev` (centang **Allow credentials**)
4. Restart `npm run dev`, lalu buka `/studio` untuk login dan mulai mengisi produk.

## 3. Deploy ke Cloudflare Pages

1. Push repo ini ke GitHub / GitLab.
2. Di **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**:
   - **Framework preset**: `Astro`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
   - **Environment variables**:
     - `NODE_VERSION` = `22`
     - `PUBLIC_SANITY_PROJECT_ID` = `<project-id-anda>`
     - `PUBLIC_SANITY_DATASET` = `production`
     - `PUBLIC_SANITY_API_VERSION` = `2026-01-01`
     - `SITE_URL` = `https://<nama-project>.pages.dev`
3. *(Opsional — Auto Rebuild)*: Buat **Deploy Hook** di Cloudflare Pages (Settings → Builds & deployments → Deploy hooks), lalu pasang URL hook tersebut di Sanity Manage → **API → Webhooks** agar setiap kali produk diubah di Sanity, Cloudflare Pages otomatis build ulang.
