import { createClient } from '@sanity/client';
import { createImageUrlBuilder } from '@sanity/image-url';

export const DEFAULT_WHATSAPP_NUMBER = '6289625908851';

export interface SanityImage {
  _type: 'image';
  asset: {
    _ref: string;
    _type: 'reference';
  };
  alt?: string;
}

export interface ProductVariant {
  _key?: string;
  size: string;
  price: number;
  inStock?: boolean;
}

export interface FragranceNotes {
  topNotes?: string[];
  middleNotes?: string[];
  baseNotes?: string[];
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description?: string;
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  category?: {
    name: string;
    slug: string;
  };
  concentration?: string;
  gender?: string;
  price: number;
  variants?: ProductVariant[];
  mainImage?: SanityImage;
  gallery?: SanityImage[];
  shortDescription?: string;
  description?: string;
  notes?: FragranceNotes;
  longevity?: string;
  featured?: boolean;
  isAvailable?: boolean;
  marketplaceLinks?: {
    shopee?: string;
    tokopedia?: string;
    tiktok?: string;
  };
}

export interface SiteSettings {
  siteName: string;
  tagline?: string;
  whatsappNumber?: string;
  instagramUrl?: string;
  address?: string;
}

const projectId = import.meta.env.PUBLIC_SANITY_PROJECT_ID || 'placeholder';
const dataset = import.meta.env.PUBLIC_SANITY_DATASET || 'production';
const apiVersion = import.meta.env.PUBLIC_SANITY_API_VERSION || '2026-01-01';

export const isSanityConfigured = Boolean(
  projectId && projectId !== 'placeholder' && projectId !== 'yourprojectid'
);

export const sanityClient = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: true,
});

const builder = createImageUrlBuilder(sanityClient);

export function urlFor(source: SanityImage) {
  return builder.image(source);
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function normalizeWhatsAppNumber(phone?: string): string {
  const cleaned = String(phone || DEFAULT_WHATSAPP_NUMBER).replace(/[^\d]/g, '');
  return cleaned || DEFAULT_WHATSAPP_NUMBER;
}

export function buildWhatsAppUrl(phone: string | undefined, message: string): string {
  const num = normalizeWhatsAppNumber(phone);
  return `https://wa.me/${num}?text=${encodeURIComponent(message)}`;
}

// Data fallback sementara sebelum siteSettings diisi di Sanity
const DEFAULT_SETTINGS: SiteSettings = {
  siteName: 'Flower Parfum',
  tagline: 'Koleksi Extrait de Parfum Eksklusif — Wangi Berkarakter & Tahan Lama',
  whatsappNumber: DEFAULT_WHATSAPP_NUMBER,
};

const DEMO_CATEGORIES: Category[] = [
  { _id: 'cat-floral', name: 'Floral', slug: 'floral', description: 'Aroma bunga lembut dan feminin' },
  { _id: 'cat-woody', name: 'Woody', slug: 'woody', description: 'Hangat, elegan, dan berkarakter' },
  { _id: 'cat-fresh', name: 'Fresh', slug: 'fresh', description: 'Segar untuk aktivitas harian' },
];

const DEMO_PRODUCTS: Product[] = [
  {
    _id: 'demo-1',
    name: 'Velvet Rose Bloom',
    slug: 'velvet-rose-bloom',
    category: { name: 'Floral', slug: 'floral' },
    concentration: 'Extrait de Parfum',
    gender: 'Wanita',
    price: 50000,
    variants: [
      { size: '30ml', price: 50000, inStock: true },
      { size: '50ml', price: 75000, inStock: true },
      { size: '100ml', price: 110000, inStock: true },
    ],
    shortDescription: 'Perpaduan mawar Damaskus lembut dengan sentuhan vanilla hangat.',
    description:
      'Velvet Rose Bloom menghadirkan keharuman bunga mawar segar yang dipadukan dengan bergamot dan sentuhan musk lembut.',
    notes: {
      topNotes: ['Bergamot', 'Pink Pepper'],
      middleNotes: ['Damask Rose', 'Peony'],
      baseNotes: ['White Musk', 'Vanilla'],
    },
    longevity: '8 - 10 jam',
    featured: true,
    isAvailable: true,
  },
];

export async function getSiteSettings(): Promise<SiteSettings> {
  if (!isSanityConfigured) return DEFAULT_SETTINGS;

  try {
    const query = `*[_type == "siteSettings"][0]{
      siteName,
      tagline,
      whatsappNumber,
      instagramUrl,
      address
    }`;
    const data = await sanityClient.fetch<SiteSettings | null>(query);
    if (!data) return DEFAULT_SETTINGS;
    return {
      ...DEFAULT_SETTINGS,
      ...data,
      whatsappNumber: data.whatsappNumber || DEFAULT_WHATSAPP_NUMBER,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function getCategories(): Promise<Category[]> {
  if (!isSanityConfigured) return DEMO_CATEGORIES;

  try {
    const query = `*[_type == "category"] | order(order asc, name asc){
      _id,
      name,
      "slug": slug.current,
      description
    }`;
    const data = await sanityClient.fetch<Category[]>(query);
    return data ?? [];
  } catch {
    return [];
  }
}

export async function getProducts(): Promise<Product[]> {
  if (!isSanityConfigured) return DEMO_PRODUCTS;

  try {
    const query = `*[_type == "product" && isAvailable != false && defined(slug.current)] | order(featured desc, name asc){
      _id,
      name,
      "slug": slug.current,
      "category": category->{name, "slug": slug.current},
      concentration,
      gender,
      price,
      variants,
      mainImage,
      gallery,
      shortDescription,
      description,
      notes,
      longevity,
      featured,
      isAvailable,
      marketplaceLinks
    }`;
    const data = await sanityClient.fetch<Product[]>(query);
    if (!data) return [];

    // Deduplikasi slug jika ada dokumen duplikat di Sanity (prioritaskan ID hasil import product-*)
    const bySlug = new Map<string, Product>();
    for (const item of data) {
      const existing = bySlug.get(item.slug);
      if (!existing || (item._id.startsWith('product-') && !existing._id.startsWith('product-'))) {
        bySlug.set(item.slug, item);
      }
    }
    return Array.from(bySlug.values());
  } catch {
    return [];
  }
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  if (!isSanityConfigured) {
    return DEMO_PRODUCTS.find((item) => item.slug === slug) ?? null;
  }

  try {
    const query = `*[_type == "product" && slug.current == $slug][0]{
      _id,
      name,
      "slug": slug.current,
      "category": category->{name, "slug": slug.current},
      concentration,
      gender,
      price,
      variants,
      mainImage,
      gallery,
      shortDescription,
      description,
      notes,
      longevity,
      featured,
      isAvailable,
      marketplaceLinks
    }`;
    return await sanityClient.fetch<Product | null>(query, { slug });
  } catch {
    return null;
  }
}
