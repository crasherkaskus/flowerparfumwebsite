import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@sanity/client';

const ROOT_DIR = process.cwd();
const TEMPLATES_DIR = path.join(ROOT_DIR, 'templates');
const CATEGORIES_CSV = path.join(TEMPLATES_DIR, 'template-kategori-aroma.csv');
const PRODUCTS_CSV = path.join(TEMPLATES_DIR, 'template-produk-parfum.csv');
const OUTPUT_NDJSON = path.join(TEMPLATES_DIR, 'sanity-import.ndjson');

// Mapping Windows-1252 bytes (0x80-0x9F) agar karakter seperti em-dash (—) tidak rusak
const CP1252_MAP = {
  0x80: '€',
  0x82: '‚',
  0x83: 'ƒ',
  0x84: '„',
  0x85: '…',
  0x86: '†',
  0x87: '‡',
  0x88: 'ˆ',
  0x89: '‰',
  0x8a: 'Š',
  0x8b: '‹',
  0x8c: 'Œ',
  0x8e: 'Ž',
  0x91: '‘',
  0x92: '’',
  0x93: '“',
  0x94: '”',
  0x95: '•',
  0x96: '–',
  0x97: '—',
  0x98: '˜',
  0x99: '™',
  0x9a: 'š',
  0x9b: '›',
  0x9c: 'œ',
  0x9e: 'ž',
  0x9f: 'Ÿ',
};

function readTextSmart(filePath) {
  const buf = fs.readFileSync(filePath);
  try {
    const utf8 = new TextDecoder('utf-8', { fatal: true }).decode(buf);
    return utf8.replace(/^\uFEFF/, '');
  } catch {
    // Fallback Windows-1252 (ekspor Excel Windows)
    let out = '';
    for (let i = 0; i < buf.length; i++) {
      const b = buf[i];
      if (b >= 0x80 && b <= 0x9f && CP1252_MAP[b]) {
        out += CP1252_MAP[b];
      } else {
        out += String.fromCharCode(b);
      }
    }
    return out;
  }
}

function detectDelimiter(headerLine) {
  const semicolons = (headerLine.match(/;/g) || []).length;
  const commas = (headerLine.match(/,/g) || []).length;
  return semicolons > commas ? ';' : ',';
}

function parseCsv(text) {
  const firstNewline = text.indexOf('\n');
  const firstLine = firstNewline === -1 ? text : text.slice(0, firstNewline);
  const delimiter = detectDelimiter(firstLine);

  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell !== '')) rows.push(row);
  }

  const [headers, ...dataRows] = rows;
  return dataRows.map((cols) => {
    const record = {};
    headers.forEach((h, idx) => {
      record[h.trim()] = (cols[idx] ?? '').trim();
    });
    return record;
  });
}

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseBool(val, defaultValue = false) {
  if (!val) return defaultValue;
  const v = String(val).trim().toLowerCase();
  if (v === 'true' || v === '1' || v === 'yes' || v === 'ya') return true;
  if (v === 'false' || v === '0' || v === 'no' || v === 'tidak') return false;
  return defaultValue;
}

function parseNotes(val) {
  if (!val) return [];
  return String(val)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseVariants(val) {
  if (!val) return [];
  return String(val)
    .split('|')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item, idx) => {
      const [sizeRaw, priceRaw] = item.split(':');
      const size = (sizeRaw || '').trim();
      const price = Number(String(priceRaw || '').replace(/[^\d]/g, ''));
      if (!size || Number.isNaN(price)) return null;
      return {
        _key: `v-${idx}-${slugify(size) || idx}`,
        size,
        price,
        inStock: true,
      };
    })
    .filter(Boolean);
}

function loadEnvFile() {
  const envPath = path.join(ROOT_DIR, '.env');
  const env = { ...process.env };
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
      if (!env[key]) env[key] = val;
    }
  }
  return env;
}

function buildDocuments() {
  const categoryRows = parseCsv(readTextSmart(CATEGORIES_CSV));
  const productRows = parseCsv(readTextSmart(PRODUCTS_CSV));

  const categoryByName = new Map();
  const categoryDocs = categoryRows.map((row, idx) => {
    const name = row.name;
    const slug = row.slug || slugify(name);
    const _id = `category-${slug}`;
    categoryByName.set(name.toLowerCase(), _id);
    return {
      _id,
      _type: 'category',
      name,
      slug: { _type: 'slug', current: slug },
      ...(row.description ? { description: row.description } : {}),
      order: row.order ? Number(row.order) : idx + 1,
    };
  });

  const productDocs = productRows.map((row) => {
    const name = row.name || row['Nama Etalase'];
    const slug = row.slug || slugify(name);
    const _id = `product-${slug}`;
    const categoryName = (row.category || '').trim();
    const categoryId = categoryByName.get(categoryName.toLowerCase());

    const price = Number(String(row.price || '0').replace(/[^\d]/g, '')) || 0;
    const variants = parseVariants(row.variants);
    const topNotes = parseNotes(row.topNotes);
    const middleNotes = parseNotes(row.middleNotes);
    const baseNotes = parseNotes(row.baseNotes);

    const marketplaceLinks = {};
    if (row.shopeeUrl) marketplaceLinks.shopee = row.shopeeUrl;
    if (row.tokopediaUrl) marketplaceLinks.tokopedia = row.tokopediaUrl;
    if (row.tiktokUrl) marketplaceLinks.tiktok = row.tiktokUrl;

    const doc = {
      _id,
      _type: 'product',
      name,
      slug: { _type: 'slug', current: slug },
      ...(categoryId
        ? { category: { _type: 'reference', _ref: categoryId } }
        : {}),
      concentration: row.concentration || 'Extrait de Parfum',
      gender: (row.gender || 'Unisex').trim(),
      price,
      ...(variants.length > 0 ? { variants } : {}),
      ...(row.shortDescription ? { shortDescription: row.shortDescription } : {}),
      ...(row.description ? { description: row.description } : {}),
      ...(topNotes.length || middleNotes.length || baseNotes.length
        ? {
            notes: {
              ...(topNotes.length ? { topNotes } : {}),
              ...(middleNotes.length ? { middleNotes } : {}),
              ...(baseNotes.length ? { baseNotes } : {}),
            },
          }
        : {}),
      ...(row.longevity ? { longevity: row.longevity } : {}),
      featured: parseBool(row.featured ?? row.feature, false),
      isAvailable: parseBool(row.isAvailable, true),
      ...(Object.keys(marketplaceLinks).length > 0 ? { marketplaceLinks } : {}),
    };

    return doc;
  });

  return { categoryDocs, productDocs };
}

async function main() {
  const mode = process.argv.includes('--push') ? 'push' : 'prepare';
  const { categoryDocs, productDocs } = buildDocuments();
  const allDocs = [...categoryDocs, ...productDocs];

  const ndjson = allDocs.map((doc) => JSON.stringify(doc)).join('\n') + '\n';
  fs.writeFileSync(OUTPUT_NDJSON, ndjson, 'utf8');

  console.log(`✓ Berhasil menyiapkan ${categoryDocs.length} kategori dan ${productDocs.length} produk.`);
  console.log(`✓ File NDJSON tersimpan di: ${path.relative(ROOT_DIR, OUTPUT_NDJSON)}`);

  if (mode === 'prepare') {
    return;
  }

  const env = loadEnvFile();
  const projectId = env.PUBLIC_SANITY_PROJECT_ID || 'kndnj78z';
  const dataset = env.PUBLIC_SANITY_DATASET || 'production';
  const apiVersion = env.PUBLIC_SANITY_API_VERSION || '2026-01-01';
  const token = env.SANITY_API_WRITE_TOKEN;

  if (!token) {
    console.error('\n✗ SANITY_API_WRITE_TOKEN belum diatur di .env.');
    console.error('  Opsi 1: Jalankan via Sanity CLI (pakai login browser):');
    console.error('          npx sanity login');
    console.error('          npx sanity dataset import templates/sanity-import.ndjson --dataset production --replace');
    console.error('  Opsi 2: Buat API Token (Editor) di https://www.sanity.io/manage lalu simpan ke .env sebagai SANITY_API_WRITE_TOKEN=...');
    process.exit(1);
  }

  const client = createClient({
    projectId,
    dataset,
    apiVersion,
    token,
    useCdn: false,
  });

  console.log(`\nMengunggah ${allDocs.length} dokumen ke Sanity (${projectId}/${dataset})...`);

  // Kirim kategori dulu agar semua reference valid
  const catTx = client.transaction();
  for (const doc of categoryDocs) {
    catTx.createOrReplace(doc);
  }
  await catTx.commit();
  console.log(`✓ ${categoryDocs.length} kategori berhasil diunggah.`);

  // Kirim produk per batch 50 dokumen
  const batchSize = 50;
  for (let i = 0; i < productDocs.length; i += batchSize) {
    const batch = productDocs.slice(i, i + batchSize);
    const tx = client.transaction();
    for (const doc of batch) {
      tx.createOrReplace(doc);
    }
    await tx.commit();
    console.log(`✓ Produk ${i + 1}-${Math.min(i + batchSize, productDocs.length)} berhasil diunggah.`);
  }

  console.log('\nSelesai! Semua kategori dan produk parfum sudah masuk ke Sanity CMS.');
}

main().catch((err) => {
  console.error('Gagal memproses import Sanity:', err.message);
  process.exit(1);
});
