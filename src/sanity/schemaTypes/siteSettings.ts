import { defineField, defineType } from 'sanity';

export const siteSettingsType = defineType({
  name: 'siteSettings',
  title: 'Pengaturan Website',
  type: 'document',
  fields: [
    defineField({
      name: 'siteName',
      title: 'Nama Brand',
      type: 'string',
      initialValue: 'Flower Parfum',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'tagline',
      title: 'Tagline',
      type: 'string',
      initialValue: 'Katalog Parfum Pilihan dengan Aroma Tahan Lama',
    }),
    defineField({
      name: 'whatsappNumber',
      title: 'Nomor WhatsApp (Format 628xxx)',
      type: 'string',
      description: 'Tanpa tanda + atau spasi, contoh: 6281234567890',
    }),
    defineField({
      name: 'instagramUrl',
      title: 'URL Instagram',
      type: 'url',
    }),
    defineField({
      name: 'address',
      title: 'Alamat Toko',
      type: 'text',
      rows: 2,
    }),
  ],
  preview: {
    select: {
      title: 'siteName',
      subtitle: 'tagline',
    },
  },
});
