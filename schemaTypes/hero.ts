import { defineField, defineType } from 'sanity';

export default defineType({
  name: 'hero',
  title: 'Hero',
  type: 'document',
  fields: [
    defineField({
      name: 'headline',
      title: 'Headline',
      type: 'text',
      rows: 2,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'headlineSwapWord',
      title: 'Headline hover word',
      description:
        'The exact word in the headline above that swaps out each time it\'s hovered, e.g. "people". Leave blank to disable the effect.',
      type: 'string',
    }),
    defineField({
      name: 'headlineHoverWords',
      title: 'Headline hover word alternates',
      description: 'Words to cycle through in place of the hover word above, one per hover.',
      type: 'array',
      of: [{ type: 'string' }],
      hidden: ({ parent }) => !parent?.headlineSwapWord,
    }),
    defineField({
      name: 'tagline',
      title: 'Footer line',
      description:
        'The small line at the bottom of the hero, e.g. "Find your possibility". The down arrow after it is added automatically.',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'statement',
      title: 'Secondary headline',
      description:
        'The large line the showreel zooms into as you scroll down, e.g. "Get your brand in the hands and hearts of the people that matter most".',
      type: 'text',
      rows: 2,
      // Not shown on the site any more (the headline plays over the
      // showreel instead); hidden so editors don't change it to no effect.
      hidden: true,
    }),
    defineField({
      name: 'loopVideos',
      title: 'Background videos',
      description:
        'Fill the first screen behind the headline, one at a time, in this order (drag to reorder): each loops until the headline changes word, then the next pushes it sideways. Muted 16:9 clips work best — under 2MB each (a heavy one may not load in time, and is then skipped). Leave empty to show the floating project images instead.',
      type: 'array',
      of: [
        {
          type: 'object',
          name: 'loopVideo',
          title: 'Background video',
          fields: [
            defineField({
              name: 'video',
              title: 'Video',
              type: 'file',
              options: { accept: 'video/*' },
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'mobileVideo',
              title: 'Mobile video (portrait)',
              description:
                'Optional. A portrait cut for phones. Without one, phones show the middle of the video above.',
              type: 'file',
              options: { accept: 'video/*' },
            }),
            defineField({
              name: 'webm',
              title: 'Video (WebM)',
              description:
                'Optional. A smaller AV1 WebM copy of the video above, played by browsers that support it; the others (Safari, mostly) play the MP4.',
              type: 'file',
              options: { accept: 'video/webm' },
            }),
            defineField({
              name: 'mobileWebm',
              title: 'Mobile video (WebM)',
              description: 'Optional. The same for the mobile video.',
              type: 'file',
              options: { accept: 'video/webm' },
            }),
            defineField({
              name: 'poster',
              title: 'Still image',
              description:
                'Shown while the video loads, when this is the first video in the list. Use its opening frame.',
              type: 'image',
            }),
            defineField({
              name: 'project',
              title: 'Case study',
              description:
                'The case study this clip is from. A tooltip over the hero links to it while the clip is showing. Leave empty for no link.',
              type: 'reference',
              to: [{ type: 'project' }],
            }),
          ],
          preview: {
            select: { project: 'project.title', file: 'video.asset.originalFilename' },
            prepare: ({ project, file }) => ({ title: project || file || 'Video', subtitle: project ? file : undefined }),
          },
        },
      ],
    }),
    defineField({
      name: 'mediaType',
      title: 'Hero media type',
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
      name: 'heroImage',
      title: 'Hero image',
      type: 'image',
      options: { hotspot: true },
      hidden: ({ parent }) => parent?.mediaType !== 'image',
      validation: (rule) =>
        rule.custom((value, context) => {
          const parent = context.parent as { mediaType?: string } | undefined;
          if (parent?.mediaType === 'image' && !value) return 'Required when media type is Image';
          return true;
        }),
    }),
    defineField({
      name: 'heroVideo',
      title: 'Hero video',
      description: 'Short looping clip — played muted, autoplaying, no controls.',
      type: 'file',
      options: { accept: 'video/*' },
      hidden: ({ parent }) => parent?.mediaType !== 'video',
      validation: (rule) =>
        rule.custom((value, context) => {
          const parent = context.parent as { mediaType?: string } | undefined;
          if (parent?.mediaType === 'video' && !value) return 'Required when media type is Video';
          return true;
        }),
    }),
    defineField({
      name: 'videoPoster',
      title: 'Video poster image',
      description: 'Shown while the video loads and used as the still fallback.',
      type: 'image',
      options: { hotspot: true },
      hidden: ({ parent }) => parent?.mediaType !== 'video',
      validation: (rule) =>
        rule.custom((value, context) => {
          const parent = context.parent as { mediaType?: string } | undefined;
          if (parent?.mediaType === 'video' && !value) return 'Required when media type is Video';
          return true;
        }),
    }),
    defineField({
      name: 'heroVideoMobile',
      title: 'Hero video (mobile 4:5 crop)',
      description:
        'Optional. A separate, purpose-shot 4:5 portrait clip swapped in on mobile in place of the video above, which otherwise just gets centre-cropped by CSS from its native 16:9 frame — fine on tablet/desktop where there\'s room either side, too tight a crop on a narrow phone screen to reliably keep the subject in frame. Leave blank to keep the automatic crop.',
      type: 'file',
      options: { accept: 'video/*' },
      hidden: ({ parent }) => parent?.mediaType !== 'video',
    }),
    defineField({
      name: 'reelVideo',
      title: 'Showreel video (full)',
      description:
        'The full showreel, played with sound when someone clicks "Watch our showreel". A separate file from the Hero video above on purpose — that one is a short, heavily-compressed loop optimised to autoplay muted on every page load; this one can be full length and full quality since it only loads when someone explicitly asks to watch it. The "Watch our showreel" button only appears once this is set.',
      type: 'file',
      options: { accept: 'video/*' },
      hidden: ({ parent }) => parent?.mediaType !== 'video',
    }),
    defineField({
      name: 'popUpImagesEnabled',
      title: 'Show pop-up images',
      description:
        'Project images that rise behind the headline as soft bubbles, coming into focus (and linking to their case study) on hover. Turn off to show just the headline.',
      type: 'boolean',
      initialValue: true,
    }),
    defineField({
      name: 'popUpImages',
      title: 'Pop-up images',
      description:
        'Leave empty to pick automatically from published case studies (each one\'s hero image plus up to four from its body). Add images here to use only these instead, in any order — they\'re shuffled on the page. Animated GIFs are skipped.',
      type: 'array',
      of: [
        {
          type: 'image',
          fields: [
            defineField({
              name: 'alt',
              title: 'Alt text',
              type: 'string',
            }),
          ],
        },
      ],
      hidden: ({ parent }) => parent?.popUpImagesEnabled === false,
    }),
  ],
  preview: {
    select: {
      title: 'headline',
      mediaType: 'mediaType',
      heroImage: 'heroImage',
      videoPoster: 'videoPoster',
    },
    prepare({ title, mediaType, heroImage, videoPoster }) {
      return {
        title: 'Hero',
        subtitle: title,
        media: mediaType === 'video' ? videoPoster : heroImage,
      };
    },
  },
});
