import { defineArrayMember, defineField, defineType } from 'sanity';

// The longest description that still fits the card's two lines at every
// screen size. Longer text is cut off with "…" on the site.
const DESCRIPTION_MAX = 70;

const description = defineField({
  name: 'description',
  title: 'Description',
  description: `One line about it, up to ${DESCRIPTION_MAX} characters.`,
  type: 'string',
  validation: (rule) => rule.max(DESCRIPTION_MAX).warning(`Over ${DESCRIPTION_MAX} characters gets cut off on the card.`),
});

const date = defineField({
  name: 'date',
  title: 'Date',
  type: 'date',
  options: { dateFormat: 'DD.MM.YYYY' },
});

export default defineType({
  name: 'latest',
  title: 'Updates',
  type: 'document',
  fields: [
    defineField({
      name: 'items',
      title: 'Items',
      description:
        'The cards in the home page\'s Updates section, in this order. Fewer than four are topped up with the newest projects; leave empty to show just those.',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'latestProject',
          title: 'Project',
          fields: [
            defineField({
              name: 'project',
              title: 'Project',
              type: 'reference',
              to: [{ type: 'project' }],
              options: { filter: 'comingSoon != true' },
              validation: (rule) => rule.required(),
            }),
            { ...description, description: `Optional — the project's Detail is used if empty. Up to ${DESCRIPTION_MAX} characters.` },
            { ...date, description: "Optional — the project's Published date is used if empty." },
          ],
          preview: {
            select: { title: 'project.title', subtitle: 'project.detail', media: 'project.cardImage' },
            prepare: ({ title, subtitle, media }) => ({ title: title ?? 'Project', subtitle: `Project · ${subtitle ?? ''}`, media }),
          },
        }),
        defineArrayMember({
          type: 'object',
          name: 'latestLink',
          title: 'Page or link',
          fields: [
            defineField({
              name: 'category',
              title: 'Category',
              description: 'Shown beside the dot, e.g. "News", "Talk", "Studio".',
              type: 'string',
              validation: (rule) => rule.required().max(20),
            }),
            { ...date, validation: (rule) => rule.required() },
            defineField({
              name: 'title',
              title: 'Title',
              description: 'The grey line, e.g. a client or publication.',
              type: 'string',
              validation: (rule) => rule.required().max(40).warning('Over 40 characters gets cut off on the card.'),
            }),
            { ...description, validation: (rule) => rule.required().max(DESCRIPTION_MAX).warning(`Over ${DESCRIPTION_MAX} characters gets cut off on the card.`) },
            defineField({
              name: 'image',
              title: 'Image',
              description: 'Shown as a small square.',
              type: 'image',
              options: { hotspot: true },
              fields: [defineField({ name: 'alt', title: 'Alt text', type: 'string' })],
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'href',
              title: 'Link',
              description: 'An internal path like /about, or a full URL (which opens in a new tab).',
              type: 'string',
              validation: (rule) =>
                rule.required().custom((v) => (!v || v.startsWith('/') || /^https?:\/\//.test(v) ? true : 'Start with / or https://')),
            }),
          ],
          preview: {
            select: { title: 'title', category: 'category', subtitle: 'description', media: 'image' },
            prepare: ({ title, category, subtitle, media }) => ({ title, subtitle: `${category ?? ''} · ${subtitle ?? ''}`, media }),
          },
        }),
      ],
      validation: (rule) => rule.max(6),
    }),
  ],
  preview: {
    prepare: () => ({ title: 'Updates' }),
  },
});
