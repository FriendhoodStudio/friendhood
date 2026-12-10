import { defineField, defineType } from 'sanity';

export default defineType({
  name: 'about',
  title: 'About',
  type: 'document',
  fields: [
    defineField({
      name: 'introLabel',
      title: 'Intro label',
      description: 'Bold lead-in, e.g. "Who we are."',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'introHeading',
      title: 'Intro heading',
      type: 'text',
      rows: 3,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'introImages',
      title: 'Share image',
      description:
        'Not shown on the page (the intro carousel was removed). Only used as the image when the About page is shared on social media, if the SEO section below has none: the first image marked "Wide", otherwise the first image.',
      type: 'array',
      of: [{ type: 'carouselImage' }],
    }),
    defineField({
      name: 'story',
      title: 'Story (scrolls under the intro)',
      description:
        'Optional. A run of short paragraphs, each with its own image, shown under the intro carousel. On desktop the text sits on the left and changes as each image scrolls past on the right; on phones each paragraph sits above its image. Use it to move copy out of the intro heading so the heading stays short. Leave empty to hide the section.',
      type: 'array',
      of: [
        {
          type: 'object',
          name: 'storyStep',
          title: 'Story step',
          fields: [
            defineField({
              name: 'subtitle',
              title: 'Subtitle',
              description: 'Optional. A short label shown small above the paragraph, e.g. "Since 2020".',
              type: 'string',
            }),
            defineField({
              name: 'text',
              title: 'Paragraph',
              type: 'text',
              rows: 4,
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'image',
              title: 'Image',
              description: 'The first and last steps show at 4:3 landscape, the ones between at 4:5 portrait — set the hotspot to keep the subject in frame. Alt text comes from the asset.',
              type: 'image',
              options: { hotspot: true },
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'video',
              title: 'Video (optional)',
              description: 'A short muted loop that plays instead of the image (the image shows while it loads). Match the step shape: 4:3 for the first and last steps, 4:5 for the ones between.',
              type: 'file',
              options: { accept: 'video/*' },
            }),
          ],
          preview: {
            select: { title: 'subtitle', subtitle: 'text', media: 'image' },
            prepare: ({ title, subtitle, media }) => ({ title: title || subtitle, subtitle: title ? subtitle : undefined, media }),
          },
        },
      ],
    }),
    defineField({
      name: 'servicesLabel',
      title: 'Services section label',
      type: 'string',
      initialValue: 'Our services',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'servicesHeading',
      title: 'Services section heading',
      type: 'text',
      rows: 2,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'approachLabel',
      title: 'Approach section label',
      type: 'string',
      initialValue: 'Our approach',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'approachHeading',
      title: 'Approach section heading',
      type: 'text',
      rows: 2,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'approachCards',
      title: 'Approach cards',
      description: 'e.g. "On purpose.", "By design.", "With love."',
      type: 'array',
      of: [
        {
          type: 'object',
          name: 'approachCard',
          fields: [
            defineField({
              name: 'title',
              title: 'Title',
              type: 'string',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'text',
              title: 'Text',
              type: 'text',
              rows: 3,
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'image',
              title: 'Image',
              type: 'image',
              options: { hotspot: true },
              fields: [defineField({ name: 'alt', title: 'Alt text', type: 'string' })],
              validation: (rule) => rule.required(),
            }),
          ],
          preview: {
            select: { title: 'title', subtitle: 'text', media: 'image' },
          },
        },
      ],
      validation: (rule) => rule.required().min(1),
    }),
    defineField({
      name: 'clientsLabel',
      title: 'Clients section label',
      type: 'string',
      initialValue: 'Client experience',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'clients',
      title: 'Clients',
      description: 'Client names, shown as a single line separated by "•".',
      type: 'array',
      of: [{ type: 'string' }],
      validation: (rule) => rule.required().min(1),
    }),
    defineField({
      name: 'seo',
      title: 'SEO',
      type: 'seo',
    }),
  ],
  preview: {
    prepare() {
      return { title: 'About' };
    },
  },
});
