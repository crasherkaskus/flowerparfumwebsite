import { defineField, defineType } from 'sanity';

export const productType = defineType({
  name: 'product',
  title: 'Produk Parfum',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Nama Parfum',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Slug URL',
      type: 'slug',
      options: { source: 'name', maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'category',
      title: 'Kategori Aroma',
      type: 'reference',
      to: [{ type: 'category' }],
    }),
    defineField({
      name: 'concentration',
      title: 'Konsentrasi',
      type: 'string',
      options: {
        list: [
          { title: 'Extrait de Parfum', value: 'Extrait de Parfum' },
          { title: 'Eau de Parfum (EDP)', value: 'Eau de Parfum' },
          { title: 'Eau de Toilette (EDT)', value: 'Eau de Toilette' },
          { title: 'Body Mist', value: 'Body Mist' },
        ],
      },
      initialValue: 'Eau de Parfum',
    }),
    defineField({
      name: 'gender',
      title: 'Target Pengguna',
      type: 'string',
      options: {
        list: [
          { title: 'Unisex', value: 'Unisex' },
          { title: 'Wanita', value: 'Wanita' },
          { title: 'Pria', value: 'Pria' },
          { title: 'Wanita / Unisex', value: 'Wanita / Unisex' },
          { title: 'Pria / Unisex', value: 'Pria / Unisex' },
        ],
      },
      initialValue: 'Unisex',
    }),
    defineField({
      name: 'price',
      title: 'Harga Mulai (Rp)',
      type: 'number',
      description: 'Harga dasar untuk ditampilkan di kartu katalog',
      validation: (rule) => rule.required().min(0),
    }),
    defineField({
      name: 'variants',
      title: 'Varian Ukuran & Harga',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            defineField({
              name: 'size',
              title: 'Ukuran',
              type: 'string',
              description: 'Contoh: 30ml, 50ml, 100ml',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'price',
              title: 'Harga (Rp)',
              type: 'number',
              validation: (rule) => rule.required().min(0),
            }),
            defineField({
              name: 'inStock',
              title: 'Stok Tersedia',
              type: 'boolean',
              initialValue: true,
            }),
          ],
          preview: {
            select: {
              title: 'size',
              subtitle: 'price',
            },
            prepare({ title, subtitle }) {
              return {
                title: title || 'Ukuran',
                subtitle: subtitle ? `Rp ${Number(subtitle).toLocaleString('id-ID')}` : '',
              };
            },
          },
        },
      ],
    }),
    defineField({
      name: 'mainImage',
      title: 'Foto Utama Produk',
      type: 'image',
      options: { hotspot: true },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alt Text',
          type: 'string',
        }),
      ],
    }),
    defineField({
      name: 'gallery',
      title: 'Galeri Foto Tambahan',
      type: 'array',
      of: [
        {
          type: 'image',
          options: { hotspot: true },
          fields: [
            defineField({
              name: 'alt',
              title: 'Alt Text',
              type: 'string',
            }),
          ],
        },
      ],
    }),
    defineField({
      name: 'shortDescription',
      title: 'Deskripsi Singkat',
      type: 'text',
      rows: 2,
    }),
    defineField({
      name: 'description',
      title: 'Deskripsi Lengkap',
      type: 'text',
      rows: 5,
    }),
    defineField({
      name: 'notes',
      title: 'Piramida Aroma (Fragrance Notes)',
      type: 'object',
      fields: [
        defineField({
          name: 'topNotes',
          title: 'Top Notes',
          type: 'array',
          of: [{ type: 'string' }],
          options: { layout: 'tags' },
        }),
        defineField({
          name: 'middleNotes',
          title: 'Middle / Heart Notes',
          type: 'array',
          of: [{ type: 'string' }],
          options: { layout: 'tags' },
        }),
        defineField({
          name: 'baseNotes',
          title: 'Base Notes',
          type: 'array',
          of: [{ type: 'string' }],
          options: { layout: 'tags' },
        }),
      ],
    }),
    defineField({
      name: 'longevity',
      title: 'Ketahanan Aroma',
      type: 'string',
      description: 'Contoh: 8 - 12 jam',
    }),
    defineField({
      name: 'featured',
      title: 'Tampilkan di Unggulan',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'isAvailable',
      title: 'Produk Aktif / Tersedia',
      type: 'boolean',
      initialValue: true,
    }),
    defineField({
      name: 'marketplaceLinks',
      title: 'Link Pembelian (Opsional)',
      type: 'object',
      fields: [
        defineField({ name: 'shopee', title: 'URL Shopee', type: 'url' }),
        defineField({ name: 'tokopedia', title: 'URL Tokopedia', type: 'url' }),
        defineField({ name: 'tiktok', title: 'URL TikTok Shop', type: 'url' }),
      ],
    }),
  ],
  preview: {
    select: {
      title: 'name',
      subtitle: 'concentration',
      media: 'mainImage',
    },
  },
});
