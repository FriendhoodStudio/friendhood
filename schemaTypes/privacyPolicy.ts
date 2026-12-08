import { defineField, defineType } from 'sanity';

export default defineType({
  name: 'privacyPolicy',
  title: 'Privacy Policy',
  type: 'document',
  fields: [
    defineField({
      name: 'updated',
      title: 'Last updated',
      description: 'Shown under the title.',
      type: 'date',
    }),
    defineField({
      name: 'intro',
      title: 'Intro',
      type: 'text',
      rows: 4,
    }),
    defineField({
      name: 'sections',
      title: 'Sections',
      description: 'Each with a heading and its text. Leave a blank line between paragraphs.',
      type: 'array',
      of: [
        {
          type: 'object',
          name: 'privacySection',
          fields: [
            defineField({ name: 'heading', title: 'Heading', type: 'string', validation: (rule) => rule.required() }),
            defineField({ name: 'text', title: 'Text', type: 'text', rows: 8, validation: (rule) => rule.required() }),
          ],
          preview: { select: { title: 'heading' } },
        },
      ],
    }),
  ],
  preview: { prepare: () => ({ title: 'Privacy Policy' }) },
});
