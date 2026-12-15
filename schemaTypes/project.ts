import { defineField, defineType } from 'sanity';
import { orderRankField, orderRankOrdering } from '@sanity/orderable-document-list';
import { DetailLengthInput } from './DetailLengthInput';

export default defineType({
  name: 'project',
  title: 'Project',
  type: 'document',
  orderings: [orderRankOrdering],
  fields: [
    orderRankField({ type: 'project' }),
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: { source: 'title' },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'detail',
      title: 'Detail',
      description:
        'Shown under the project title on its card. Aim for 55–75 characters: a line and a bit on desktop, so every card sits at about the same length. Say what we did and who for, e.g. "Brand identity and website for a climate charity growing across Scotland".',
      type: 'text',
      rows: 2,
      components: { input: DetailLengthInput },
      validation: (rule) => [
        rule.required(),
        rule.max(90).error('Over 90 characters can spill onto a third line. Trim it to 55–75.'),
        rule.custom((value?: string) => {
          const n = (value ?? '').trim().length;
          if (!n) return true;
          if (n < 50) return 'A little short: aim for 55–75 characters so the card matches the others.';
          if (n > 80) return 'A little long: aim for 55–75 characters so it doesn\'t fill both lines.';
          return true;
        }).warning(),
      ],
    }),
    defineField({
      name: 'publishedAt',
      title: 'Published',
      description: 'The date shown on the home page\'s Updates section, which lists the newest projects first. Left empty, the date the project was created here is used.',
      type: 'date',
      options: { dateFormat: 'DD.MM.YYYY' },
    }),
    defineField({
      name: 'comingSoon',
      title: 'Coming soon',
      description:
        'Shows a "Coming soon" placeholder over the card image instead of the real media, and the card is not clickable — for announcing a project before its case study is ready.',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'categories',
      title: 'Categories',
      description: 'Category tags shown on the card and case study.',
      type: 'array',
      of: [{ type: 'reference', to: [{ type: 'category' }] }],
      validation: (rule) => rule.required().min(1),
    }),
    defineField({
      name: 'openingStatement',
      title: 'Opening statement',
      description: 'Big intro line at the top of the case study page, under the project name.',
      type: 'text',
      rows: 3,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'heroImage',
      title: 'Case study hero image (images only — for a video, use "Case study hero video" below)',
      description:
        'Images only. Want a video hero? Upload it to "Case study hero video" directly below this field, and keep an image here: it shows while the video loads and is used for link previews. Always shown directly under the opening statement. (Distinct from the Card image below, which is the thumbnail shown on the Home/Work grids.)',
      type: 'image',
      options: { hotspot: true },
      fields: [
        defineField({
          name: 'alt',
          title: 'Alt text',
          description:
            'Describes the image for screen readers and search engines — this is real case study content, not decoration, so please fill it in.',
          type: 'string',
        }),
      ],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'heroVideo',
      title: 'Case study hero video (upload hero videos here)',
      description:
        'Optional. Upload a video file (MP4 is best, ideally 1080p and under ~10 MB). A short looping clip shown in place of the hero image (muted, autoplaying, no controls). The hero image above is still required: it shows while the video loads and is used for link previews.',
      type: 'file',
      options: { accept: 'video/*' },
    }),
    defineField({
      name: 'heroVideoSound',
      title: 'Hero video sound toggle',
      description:
        'Tick when the hero video has music or sound worth hearing. It still starts muted; a "Sound on" button lets visitors unmute it, restarting the clip from the top.',
      type: 'boolean',
      initialValue: false,
      hidden: ({ parent }) => !parent?.heroVideo,
    }),
    defineField({
      name: 'overview',
      title: 'Overview',
      description:
        'Large statement shown directly under the hero image, labelled "Overview" on every case study. Required on every project that has a page.',
      type: 'object',
      validation: (rule) =>
        rule.custom((value: { text?: string } | undefined, context) => {
          const doc = context.document as { comingSoon?: boolean } | undefined;
          if (doc?.comingSoon) return true;
          return value?.text?.trim() ? true : 'Every case study needs an Overview.';
        }),
      fields: [
        // The label is always "Overview" on the site now; kept (hidden) only
        // so older documents that still store it don't show an unknown field.
        defineField({
          name: 'label',
          title: 'Label',
          type: 'string',
          hidden: true,
        }),
        defineField({
          name: 'text',
          title: 'Text',
          type: 'text',
          rows: 4,
        }),
      ],
    }),
    defineField({
      name: 'body',
      title: 'Case study body',
      description:
        'The modular middle content of the case study — mix and reorder Media and Paragraph blocks freely. Length and image count vary per project.',
      type: 'array',
      of: [
        {
          type: 'object',
          name: 'mediaBlock',
          title: 'Media',
          fields: [
            defineField({
              name: 'items',
              title: 'Media',
              description:
                'One item renders full width; two render side by side. Mix images and video freely — video plays muted, autoplaying, looped, matching the Project card video treatment.',
              type: 'array',
              of: [
                {
                  type: 'image',
                  options: { hotspot: true },
                  fields: [
                    defineField({
                      name: 'alt',
                      title: 'Alt text',
                      description: 'Describes the image for screen readers and search engines.',
                      type: 'string',
                    }),
                  ],
                },
                {
                  type: 'file',
                  title: 'Video',
                  options: { accept: 'video/*' },
                  fields: [
                    defineField({
                      name: 'alt',
                      title: 'Alt text',
                      description: 'Describes what the video shows, for screen readers and search engines.',
                      type: 'string',
                    }),
                    defineField({
                      name: 'sound',
                      title: 'Sound toggle',
                      description:
                        'Adds a small sound on/off button. The clip still starts muted (browsers block autoplay with sound). Only turn on for clips with an audio track, e.g. music.',
                      type: 'boolean',
                      initialValue: false,
                    }),
                  ],
                },
              ],
              validation: (rule) => rule.required().min(1).max(2),
            }),
            defineField({
              name: 'singleLayout',
              title: 'Single item layout',
              description:
                'Only applies when the block has one item. Full width shows it at 16:9; half width shows it at 4:5, the same size as one of a side-by-side pair, on the left or right (full width on phones).',
              type: 'string',
              options: {
                list: [
                  { title: 'Full width (16:9)', value: 'full' },
                  { title: 'Half width (4:5), left', value: 'left' },
                  { title: 'Half width (4:5), right', value: 'right' },
                ],
                layout: 'radio',
              },
              initialValue: 'full',
              hidden: ({ parent }) => (parent?.items?.length ?? 0) !== 1,
            }),
          ],
          preview: {
            select: { media: 'items.0', count: 'items.length' },
            prepare({ media, count }) {
              return { title: 'Media', subtitle: count === 2 ? '2 images (side by side)' : '1 image', media };
            },
          },
        },
        {
          type: 'object',
          name: 'paragraphBlock',
          title: 'Paragraph',
          description:
            'Smaller body copy in a narrower column, label stacked above the text — for supporting/secondary text. Figma: "CaseStudy-Paragraph".',
          fields: [
            defineField({
              name: 'label',
              title: 'Label',
              type: 'string',
              initialValue: 'Overview',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'text',
              title: 'Text',
              type: 'text',
              rows: 4,
              validation: (rule) => rule.required(),
            }),
          ],
          preview: {
            select: { title: 'label', subtitle: 'text' },
            prepare({ title, subtitle }) {
              return { title: `${title} (Paragraph)`, subtitle };
            },
          },
        },
        {
          type: 'object',
          name: 'carouselBlock',
          title: 'Image carousel',
          description:
            'A scrollable row of images with prev/next controls, alternating narrow/wide sizes — same ImageCarousel module used on the About page. Drag to reorder, toggle "Wide" per image, any number of images.',
          fields: [
            defineField({
              name: 'images',
              title: 'Images',
              type: 'array',
              of: [{ type: 'carouselImage' }],
              validation: (rule) => rule.required().min(1),
            }),
          ],
          preview: {
            select: { media: 'images.0.image', count: 'images.length' },
            prepare({ media, count }) {
              return { title: 'Image carousel', subtitle: `${count} image${count === 1 ? '' : 's'}`, media };
            },
          },
        },
      ],
    }),
    defineField({
      name: 'featuredOnHome',
      title: 'Show on Home highlights',
      description: 'Featured in the curated project row on the homepage. The Work page always shows every project.',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'cardMediaType',
      title: 'Card media type',
      description: 'Media shown on the Home/Work grid card — distinct from the case study hero image above.',
      type: 'string',
      options: {
        list: [
          { title: 'Image', value: 'image' },
          { title: 'Video', value: 'video' },
        ],
        layout: 'radio',
      },
      initialValue: 'image',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'cardImage',
      title: 'Card image',
      description: 'Still shown while "Coming soon" is on — the placeholder overlays on top of it.',
      type: 'image',
      options: { hotspot: true },
      hidden: ({ parent }) => parent?.cardMediaType !== 'image',
      validation: (rule) =>
        rule.custom((value, context) => {
          const parent = context.parent as { cardMediaType?: string } | undefined;
          if (parent?.cardMediaType === 'image' && !value) return 'Required when media type is Image';
          return true;
        }),
    }),
    defineField({
      name: 'cardVideo',
      title: 'Card video',
      description: 'Short looping clip — played muted, autoplaying, no controls.',
      type: 'file',
      options: { accept: 'video/*' },
      hidden: ({ parent }) => parent?.cardMediaType !== 'video',
      validation: (rule) =>
        rule.custom((value, context) => {
          const parent = context.parent as { cardMediaType?: string } | undefined;
          if (parent?.cardMediaType === 'video' && !value) return 'Required when media type is Video';
          return true;
        }),
    }),
    defineField({
      name: 'cardVideoPoster',
      title: 'Card video poster image',
      description: 'Shown while the video loads and used as the still fallback on the card.',
      type: 'image',
      options: { hotspot: true },
      hidden: ({ parent }) => parent?.cardMediaType !== 'video',
      validation: (rule) =>
        rule.custom((value, context) => {
          const parent = context.parent as { cardMediaType?: string } | undefined;
          if (parent?.cardMediaType === 'video' && !value) return 'Required when media type is Video';
          return true;
        }),
    }),
    defineField({
      name: 'footer',
      title: 'Case study footer',
      description:
        'Always shown at the end of the case study page — each element below is optional and can be independently toggled on or off.',
      type: 'object',
      fields: [
        defineField({
          name: 'showImpact',
          title: 'Show Impact',
          type: 'boolean',
          initialValue: false,
        }),
        defineField({
          name: 'impactStats',
          title: 'Impact stats',
          description: 'e.g. value "110% ↑", label "Visitors since launch of site".',
          type: 'array',
          of: [
            {
              type: 'object',
              name: 'impactStat',
              fields: [
                defineField({
                  name: 'value',
                  title: 'Value',
                  type: 'string',
                  validation: (rule) => rule.required(),
                }),
                defineField({
                  name: 'label',
                  title: 'Label',
                  type: 'string',
                  validation: (rule) => rule.required(),
                }),
              ],
              preview: {
                select: { title: 'value', subtitle: 'label' },
              },
            },
          ],
          hidden: ({ parent }) => !parent?.showImpact,
        }),
        defineField({
          name: 'showCollaborators',
          title: 'Show Collaborators',
          type: 'boolean',
          initialValue: false,
        }),
        defineField({
          name: 'collaborators',
          title: 'Collaborators',
          description: 'e.g. role "Motion", name "Dave Morrow".',
          type: 'array',
          of: [
            {
              type: 'object',
              name: 'collaborator',
              fields: [
                defineField({
                  name: 'role',
                  title: 'Role',
                  type: 'string',
                  validation: (rule) => rule.required(),
                }),
                defineField({
                  name: 'name',
                  title: 'Name',
                  type: 'string',
                  validation: (rule) => rule.required(),
                }),
              ],
              preview: {
                select: { title: 'role', subtitle: 'name' },
              },
            },
          ],
          hidden: ({ parent }) => !parent?.showCollaborators,
        }),
        defineField({
          name: 'showQuote',
          title: 'Show Quote',
          type: 'boolean',
          initialValue: false,
        }),
        defineField({
          name: 'quote',
          title: 'Quote',
          type: 'object',
          fields: [
            defineField({
              name: 'text',
              title: 'Quote',
              type: 'text',
              rows: 3,
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'attributionName',
              title: 'Attribution name',
              type: 'string',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'attributionCompany',
              title: 'Attribution company',
              type: 'string',
            }),
          ],
          hidden: ({ parent }) => !parent?.showQuote,
        }),
      ],
    }),
    defineField({
      name: 'relatedProjects',
      title: 'Discover more',
      description: 'Optional. The end of every case study shows three other projects under "Discover more". Pick up to 3 here to choose them; any left empty are filled with the projects that come next on the Work page.',
      type: 'array',
      of: [
        {
          type: 'reference',
          to: [{ type: 'project' }],
          options: {
            // Excludes this project from its own "Discover more" picker —
            // checks both the draft and published id, since which one _id
            // actually is depends on whether THIS document currently has
            // unpublished edits.
            filter: ({ document }) => {
              const id = (document._id as string).replace(/^drafts\./, '');
              return { filter: '!(_id in $ids)', params: { ids: [id, `drafts.${id}`] } };
            },
          },
        },
      ],
      validation: (rule) => rule.max(3).unique(),
    }),
    defineField({
      name: 'seo',
      title: 'SEO',
      description:
        'Optional. Left blank, the search title is "<Title> | Friendhood" and the description is the opening statement. Naming the sector and the work helps, e.g. "Fintech brand identity for X".',
      type: 'seo',
    }),
  ],
  preview: {
    select: {
      title: 'title',
      subtitle: 'detail',
      cardMediaType: 'cardMediaType',
      cardImage: 'cardImage',
      cardVideoPoster: 'cardVideoPoster',
    },
    prepare({ title, subtitle, cardMediaType, cardImage, cardVideoPoster }) {
      return {
        title,
        subtitle,
        media: cardMediaType === 'video' ? cardVideoPoster : cardImage,
      };
    },
  },
});
