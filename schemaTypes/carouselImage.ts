import { defineField, defineType } from 'sanity';

// A single item in an ImageCarousel (see src/components/ImageCarousel.astro)
// — reusable across any document/array field that wants an editor-orderable,
// unlimited-length row of images alternating narrow/wide sizes. Not scoped
// to About specifically, even though that's the only current consumer.
export default defineType({
  name: 'carouselImage',
  title: 'Carousel image',
  type: 'object',
  fields: [
    defineField({
      name: 'image',
      title: 'Image',
      description:
        'Alt text comes from the asset itself (set once in the Media Library, or wherever this same image was first uploaded) — reusing an image already used elsewhere on the site carries its alt text automatically, no re-typing needed here.',
      type: 'image',
      options: { hotspot: true },
      validation: (rule) =>
        rule.custom((value, context) => {
          const parent = context.parent as { video?: { asset?: unknown } } | undefined;
          return value?.asset || parent?.video?.asset ? true : 'Add an image or a video';
        }),
    }),
    defineField({
      name: 'video',
      title: 'Video (optional)',
      description:
        'A short looping clip that plays in this slide instead of the image, muted and autoplaying. The image, if added, shows while the video loads. Match the slide shape: 4:5 for regular, wider for wide.',
      type: 'file',
      options: { accept: 'video/*' },
    }),
    defineField({
      name: 'alt',
      title: 'Alt text (optional)',
      description:
        "Describes this slide for screen readers. Leave empty to use the image's own alt text; fill it in for a video slide, or to describe this slide differently here.",
      type: 'string',
    }),
    defineField({
      name: 'wide',
      title: 'Wide',
      description: 'On, this image takes the wider of the carousel\'s two sizes; off, the narrow (regular) size.',
      type: 'boolean',
      initialValue: false,
    }),
  ],
  preview: {
    select: { media: 'image', alt: 'image.asset.altText', wide: 'wide', video: 'video.asset.originalFilename' },
    prepare({ media, alt, wide, video }) {
      return {
        title: alt || video || 'Untitled image',
        subtitle: `${wide ? 'Wide' : 'Regular'}${video ? ' · video' : ''}`,
        media,
      };
    },
  },
});
