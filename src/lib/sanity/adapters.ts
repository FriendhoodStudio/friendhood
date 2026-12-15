import { createImageUrlBuilder, type SanityImageSource } from '@sanity/image-url';
import type { Category, ProjectCardData } from '../../types/project';
import type { Media } from '../../types/media';
import type { HeroData, HeroPopUpImage } from '../../types/hero';
import type { ServiceItem, ServicesData } from '../../types/services';
import type { LogoItem, LogoCarouselData } from '../../types/logoCarousel';
import type { LinkCardItem, LinkCardsData } from '../../types/linkCards';
import type { LatestItem } from '../../types/latest';
import type { CaseStudyBlock, CaseStudyData, CaseStudyMediaItem } from '../../types/caseStudy';
import type { ApproachCard, AboutData, StoryStep } from '../../types/about';
import type { CarouselImageItem } from '../../types/carousel';
import type { SiteSettingsData } from '../../types/siteSettings';
import type { SeoData } from '../../types/seo';

const projectId = import.meta.env.PUBLIC_SANITY_PROJECT_ID;
const dataset = import.meta.env.PUBLIC_SANITY_DATASET || 'production';

const builder = createImageUrlBuilder({ projectId, dataset });

function urlFor(source: SanityImageSource) {
  // .auto('format') lets Sanity's CDN serve WebP/AVIF to browsers that
  // support it (falling back to the original format otherwise) — applied
  // once here so every image call site gets it, including ones already
  // uploaded, with no re-encoding or re-upload needed.
  return builder.image(source).auto('format');
}

// A shared width scale rather than each call site picking its own ad-hoc
// number (previously: 900, 1100, 1200, 1670, 2200 — five near-arbitrary
// values across nine call sites, several of them within ~10% of each other
// for no real reason). Every image request below maps to the nearest of
// these four:
//   sm — small tiles/avatars (Services' 63px circle + its own bigger detail
//        card reuse the same source, sm covers both)
//   md — the common portrait card/thumbnail size (project cards, About's
//        approach cards, link cards, carousel narrow, hero preview media)
//   lg — case study body media (full-width and the 2-up side-by-side slot
//        share one code path, so this covers both; already 2x+ the 2-up
//        slot's real display width)
//   xl — slots with the most headroom to fill: carousel wide images, and
//        the case study hero specifically (unlike body media, its full-width
//        slot has no page max-width, so it's the one place a very wide
//        desktop monitor can render past what `lg` would deliver)
// Consolidating onto four shared values also means Sanity's CDN can reuse
// the same cached derivative across different images/components requesting
// the same bucket, instead of generating a distinct one per ad-hoc number.
const IMAGE_WIDTH = {
  sm: 900,
  md: 1200,
  lg: 1700,
  xl: 2400,
} as const;

export interface RawMedia {
  mediaType: 'image' | 'video';
  heroImage?: SanityImageSource;
  heroVideoUrl?: string;
  videoPoster?: SanityImageSource;
}

function toMedia(raw: RawMedia, alt: string): Media {
  if (raw.mediaType === 'video' && raw.heroVideoUrl) {
    return {
      type: 'video',
      url: raw.heroVideoUrl,
      posterUrl: raw.videoPoster ? urlFor(raw.videoPoster).width(IMAGE_WIDTH.md).fit('max').url() : undefined,
      alt,
    };
  }
  return {
    type: 'image',
    url: urlFor(raw.heroImage!).width(IMAGE_WIDTH.md).fit('max').url(),
    alt,
  };
}

export interface RawProject {
  _id: string;
  title: string;
  slug: string;
  detail: string;
  categories: Category[];
  comingSoon?: boolean;
  // Home/Work grid thumbnail media — distinct from the case study's own heroImage below.
  // Not required (and possibly unset) while comingSoon is true — see below.
  cardMediaType: 'image' | 'video';
  cardImage?: SanityImageSource;
  cardVideoUrl?: string;
  cardVideoPoster?: SanityImageSource;
}

export function toProjectCardData(raw: RawProject): ProjectCardData {
  return {
    id: raw._id,
    slug: raw.slug,
    title: raw.title,
    detail: raw.detail,
    categories: raw.categories,
    // "Coming soon" is an overlay on top of the card media, not a
    // replacement for it — the image/video still renders underneath.
    media: toMedia(
      {
        mediaType: raw.cardMediaType,
        heroImage: raw.cardImage,
        heroVideoUrl: raw.cardVideoUrl,
        videoPoster: raw.cardVideoPoster,
      },
      raw.title
    ),
    href: `/work/${raw.slug}`,
    comingSoon: raw.comingSoon ?? false,
  };
}

export function toProjectCardDataList(rawList: RawProject[]): ProjectCardData[] {
  return rawList.map(toProjectCardData);
}

export interface RawCaseStudyMediaItem {
  _type: 'image' | 'file';
  asset?: SanityImageSource;
  alt?: string;
  sound?: boolean;
  videoUrl?: string;
}

export interface RawCaseStudyMediaBlock {
  _type: 'mediaBlock';
  items: RawCaseStudyMediaItem[];
  singleLayout?: 'full' | 'left' | 'right';
}

export interface RawCaseStudyParagraphBlock {
  _type: 'paragraphBlock';
  label: string;
  text: string;
}

export interface RawCaseStudyCarouselBlock {
  _type: 'carouselBlock';
  images: RawCarouselImage[];
}

export type RawCaseStudyBlock = RawCaseStudyMediaBlock | RawCaseStudyParagraphBlock | RawCaseStudyCarouselBlock;

export interface RawCaseStudyFooter {
  showImpact?: boolean;
  impactStats?: { value: string; label: string }[];
  showCollaborators?: boolean;
  collaborators?: { role: string; name: string }[];
  showQuote?: boolean;
  quote?: { text: string; attributionName: string; attributionCompany?: string };
}

export interface RawSeo {
  title?: string;
  description?: string;
  image?: SanityImageSource & { asset?: unknown };
}

// Empty strings count as unset, so clearing a field in Studio falls back to
// the page's default rather than rendering a blank <title>.
function toSeoData(raw?: RawSeo | null): SeoData | undefined {
  if (!raw) return undefined;
  return {
    title: raw.title?.trim() || undefined,
    description: raw.description?.trim() || undefined,
    imageUrl: raw.image?.asset ? urlFor(raw.image).width(1200).height(630).fit('crop').url() : undefined,
  };
}

export interface RawCaseStudy {
  title: string;
  slug: string;
  openingStatement: string;
  heroImage: SanityImageSource & { alt?: string };
  heroVideoUrl?: string;
  heroVideoSound?: boolean;
  overview?: { label: string; text: string };
  categories: Category[];
  body?: RawCaseStudyBlock[];
  footer?: RawCaseStudyFooter;
  relatedProjects?: RawProject[];
  seo?: RawSeo;
}

export function toCaseStudyData(raw: RawCaseStudy): CaseStudyData {
  return {
    title: raw.title,
    slug: raw.slug,
    openingStatement: raw.openingStatement,
    // xl, not lg — unlike the body media below, this full-width slot has no
    // page max-width, so it's the one place a very wide desktop monitor can
    // render past what lg would deliver without the browser upscaling.
    heroImageUrl: urlFor(raw.heroImage).width(IMAGE_WIDTH.xl).fit('max').url(),
    // Falls back to a generic-but-non-empty description when an editor
    // hasn't filled in the Alt text field yet (e.g. every case study
    // created before that field existed) — never render an empty alt on
    // real content imagery, but let Studio-authored text take priority.
    heroImageAlt: raw.heroImage.alt || `${raw.title} case study hero image`,
    heroVideoUrl: raw.heroVideoUrl,
    heroVideoSound: !!raw.heroVideoSound,
    overview: raw.overview,
    categories: raw.categories,
    body: (raw.body ?? [])
      .map((block): CaseStudyBlock | null => {
        if (block._type === 'mediaBlock') {
          // In the dev-preview (drafts) perspective, a media item can be a
          // freshly-added array entry that doesn't have an image/video
          // uploaded into it yet — a completely normal mid-edit state in
          // Studio, not something to crash the page over. Incomplete items
          // are skipped; a block left with none is dropped entirely rather
          // than rendering an empty row.
          const items = block.items
            .filter((item) => (item._type === 'file' ? !!item.videoUrl : !!item.asset))
            .map(
              (item): CaseStudyMediaItem =>
                item._type === 'file'
                  ? { type: 'video', url: item.videoUrl!, alt: item.alt, sound: !!item.sound }
                  : {
                      type: 'image',
                      url: urlFor(item.asset!).width(IMAGE_WIDTH.lg).fit('max').url(),
                      alt: item.alt || `${raw.title} project image`,
                    }
            );
          if (items.length === 0) return null;
          const half = block.singleLayout;
          return items.length === 1 && (half === 'left' || half === 'right')
            ? { type: 'media', items, half }
            : { type: 'media', items };
        }
        if (block._type === 'carouselBlock') {
          // Same incomplete-mid-edit-draft tolerance as the media block
          // above — a freshly-added array entry with no image uploaded yet
          // is dropped rather than crashing the page.
          // A slide may be a looping video instead of (or on top of) an
          // image — the image then only serves as the loading poster.
          const images = (block.images ?? [])
            .filter((item) => !!item.image?.asset || !!item.videoUrl)
            .map(
              (item): CarouselImageItem => ({
                url: item.image?.asset
                  ? urlFor(item.image)
                      .width(item.wide ? 2200 : 1200)
                      .fit('max')
                      .url()
                  : '',
                alt: item.alt || item.image?.asset?.altText || `${raw.title} project image`,
                wide: item.wide,
                ...(item.videoUrl ? { videoUrl: item.videoUrl } : {}),
              })
            );
          return images.length > 0 ? { type: 'carousel', images } : null;
        }
        return { type: 'paragraph', label: block.label, text: block.text };
      })
      .filter((block): block is CaseStudyBlock => block !== null),
    footer: {
      showImpact: raw.footer?.showImpact ?? false,
      impactStats: raw.footer?.impactStats ?? [],
      showCollaborators: raw.footer?.showCollaborators ?? false,
      collaborators: raw.footer?.collaborators ?? [],
      showQuote: raw.footer?.showQuote ?? false,
      quote: raw.footer?.quote,
    },
    relatedProjects: toProjectCardDataList(raw.relatedProjects ?? []),
    seo: toSeoData(raw.seo),
  };
}

export interface RawHero extends RawMedia {
  headline: string;
  headlineSwapWord?: string;
  headlineHoverWords?: string[];
  tagline: string;
  heroVideoMobileUrl?: string;
  reelVideoUrl?: string;
  loopVideos?: {
    url: string;
    mobileUrl?: string | null;
    webmUrl?: string | null;
    mobileWebmUrl?: string | null;
    poster?: SanityImageSource | null;
    project?: { title?: string; slug?: string } | null;
  }[] | null;
  popUpImagesEnabled?: boolean;
  popUpImages?: RawPopUpImage[] | null;
  projectPopUpImages?: { title: string; detail?: string; slug?: string; images: RawPopUpImage[] | null }[];
}

interface RawPopUpImage {
  asset?: SanityImageSource;
  alt?: string;
  aspectRatio?: number;
}

// Pop-ups render small (a few hundred px tall at most), so a modest width
// keeps ~70 of them cheap to fetch one pair at a time.
function toPopUpImages(raw: RawHero): HeroPopUpImage[] {
  if (raw.popUpImagesEnabled === false) return [];
  const custom = (raw.popUpImages ?? []).map((image) => ({ image, fallbackAlt: '', project: undefined }));
  // Images picked from case studies remember which one they came from, so
  // they can link to it.
  const fromProjects = (raw.projectPopUpImages ?? []).flatMap((project) =>
    (project.images ?? []).map((image) => ({ image, fallbackAlt: project.title, project }))
  );
  return (custom.length > 0 ? custom : fromProjects)
    .filter(({ image }) => image?.asset)
    // Animated GIFs are left out: playing while blurred and drifting they
    // read as flicker, fighting the calm of the field.
    .filter(({ image }) => !String((image.asset as { _ref?: string })._ref ?? '').endsWith('-gif'))
    .map(({ image, fallbackAlt, project }) => ({
      url: urlFor(image.asset!).width(600).fit('max').url(),
      alt: image.alt || fallbackAlt,
      aspectRatio: image.aspectRatio || 4 / 3,
      ...(project?.slug ? { href: `/work/${project.slug}`, project: project.title, detail: project.detail } : {}),
    }));
}

export function toHeroData(raw: RawHero): HeroData {
  return {
    headline: raw.headline,
    headlineSwapWord: raw.headlineSwapWord,
    headlineHoverWords: raw.headlineHoverWords,
    tagline: raw.tagline,
    media: toMedia(raw, raw.headline),
    heroVideoMobileUrl: raw.heroVideoMobileUrl,
    reelVideoUrl: raw.reelVideoUrl,
    loopVideos: (raw.loopVideos ?? [])
      .filter((v) => v?.url)
      .map((v) => ({
        url: v.url,
        ...(v.mobileUrl ? { mobileUrl: v.mobileUrl } : {}),
        ...(v.webmUrl ? { webmUrl: v.webmUrl } : {}),
        ...(v.mobileWebmUrl ? { mobileWebmUrl: v.mobileWebmUrl } : {}),
        ...(v.poster ? { posterUrl: urlFor(v.poster).width(IMAGE_WIDTH.lg).fit('max').quality(60).url() } : {}),
        ...(v.project?.slug ? { href: `/work/${v.project.slug}`, project: v.project.title } : {}),
      })),
    popUpImages: toPopUpImages(raw),
  };
}

export interface RawServiceItem {
  name: string;
  cardTitle: string;
  image: SanityImageSource;
  hoverImages?: SanityImageSource[] | null;
  overview: string;
  modules: string[];
  caseStudy?: { title?: string; slug?: string; comingSoon?: boolean } | null;
}

export interface RawServices {
  descriptor: string;
  paragraph: string;
  services: RawServiceItem[];
  /** Case study pictures, to fill out a service's hover images. */
  projectImages?: SanityImageSource[] | null;
}

/** "Creative engagement" → "creative-engagement". */
export function serviceSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * A service's three hover pictures: its own hover images first (in their
 * Studio order), then its image, filled out with case study pictures (a
 * different pair for each service).
 */
function hoverImages(item: RawServiceItem, i: number, pool: SanityImageSource[]): string[] {
  const own = (item.hoverImages ?? []).filter(Boolean);
  const picks = own.length >= 3 ? own : [...own, item.image];
  for (let k = 0; picks.length < 3 && k < pool.length; k++) picks.push(pool[(i * 2 + k) % pool.length]);
  return picks.slice(0, 3).map((img) => urlFor(img).width(IMAGE_WIDTH.sm).height(Math.round(IMAGE_WIDTH.sm * 1.25)).fit('crop').url());
}

export function toServicesData(raw: RawServices): ServicesData {
  return {
    descriptor: raw.descriptor,
    paragraph: raw.paragraph,
    services: raw.services.map(
      (item, i): ServiceItem => ({
        name: item.name,
        slug: serviceSlug(item.name),
        cardTitle: item.cardTitle,
        imageUrl: urlFor(item.image).width(IMAGE_WIDTH.sm).fit('max').url(),
        largeImageUrl: urlFor(item.image).width(IMAGE_WIDTH.xl).fit('max').url(),
        hoverImageUrls: hoverImages(item, i, raw.projectImages ?? []),
        overview: item.overview,
        modules: item.modules,
        caseStudy:
          item.caseStudy?.title && item.caseStudy.slug && !item.caseStudy.comingSoon
            ? { title: item.caseStudy.title, href: `/work/${item.caseStudy.slug}` }
            : null,
      })
    ),
  };
}

export interface RawLogoItem {
  name: string;
  logo: SanityImageSource;
}

export interface RawLogoCarousel {
  logos: RawLogoItem[];
}

export function toLogoCarouselData(raw: RawLogoCarousel): LogoCarouselData {
  return {
    logos: raw.logos.map(
      (item): LogoItem => ({
        name: item.name,
        // Height-constrained, not width — logos sit in a fixed-height strip
        // at varying natural widths, the opposite of every other image here,
        // so it doesn't belong in the IMAGE_WIDTH scale above.
        logoUrl: urlFor(item.logo).height(220).fit('max').url(),
      })
    ),
  };
}

export interface RawLinkCardItem {
  label: string;
  image: SanityImageSource;
  href: string;
}

export interface RawLatestItem {
  category: string;
  title: string;
  description?: string;
  date: string;
  href: string;
  image?: SanityImageSource & { alt?: string };
}

export function toLatestItem(raw: RawLatestItem): LatestItem {
  const d = new Date(raw.date);
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    category: raw.category,
    date: `${pad(d.getUTCDate())}.${pad(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`,
    dateTime: d.toISOString().slice(0, 10),
    client: raw.title,
    description: raw.description ?? '',
    href: raw.href,
    external: /^https?:\/\//.test(raw.href),
    // Square thumbnail, at twice its largest shown size for sharp screens.
    imageUrl: raw.image ? urlFor(raw.image).width(320).height(320).fit('crop').auto('format').url() : undefined,
    imageAlt: raw.image?.alt ?? '',
  };
}

export interface RawLinkCards {
  cards: RawLinkCardItem[];
}

export function toLinkCardsData(raw: RawLinkCards): LinkCardsData {
  return {
    cards: raw.cards.map(
      (item): LinkCardItem => ({
        label: item.label,
        imageUrl: urlFor(item.image).width(IMAGE_WIDTH.md).fit('max').url(),
        href: item.href,
      })
    ),
  };
}

export interface RawApproachCard {
  title: string;
  text: string;
  image: SanityImageSource & { alt?: string };
}

export interface RawCarouselImage {
  _key: string;
  // The GROQ projection dereferences `asset` (`asset->`) so `altText` — set
  // once on the asset itself, e.g. in the Media Library, or wherever this
  // same image was first uploaded elsewhere on the site — comes along with
  // it, rather than needing its own per-usage alt field.
  image: SanityImageSource & { alt?: string; asset?: { altText?: string } };
  /** Per-slide override, mainly so a video slide can be described. */
  alt?: string;
  wide: boolean;
  videoUrl?: string | null;
}

export interface RawStoryStep {
  _key: string;
  subtitle?: string;
  text?: string;
  image?: SanityImageSource & { alt?: string; asset?: { altText?: string } | null; hotspot?: { x: number; y: number } | null };
  videoUrl?: string | null;
}

export interface RawAbout {
  introLabel: string;
  introHeading: string;
  introImages?: RawCarouselImage[] | null;
  story?: RawStoryStep[] | null;
  servicesLabel: string;
  servicesHeading: string;
  approachLabel: string;
  approachHeading: string;
  approachCards: RawApproachCard[];
  clientsLabel: string;
  clients: string[];
  seo?: RawSeo;
}

export function toAboutData(raw: RawAbout): AboutData {
  return {
    introLabel: raw.introLabel,
    introHeading: raw.introHeading,
    // Same incomplete-mid-edit-draft tolerance as the case-study carousel
    // block below — a freshly-added array entry with no image uploaded yet
    // is dropped rather than crashing the whole site build.
    introImages: (raw.introImages ?? [])
      .filter((item) => !!item.image?.asset)
      .map(
        (item): CarouselImageItem => ({
          url: urlFor(item.image)
            .width(item.wide ? IMAGE_WIDTH.xl : IMAGE_WIDTH.md)
            .fit('max')
            .url(),
          alt: item.alt || item.image.alt || item.image.asset?.altText || 'Friendhood',
          wide: item.wide,
        })
      ),
    // Steps still missing their paragraph or image (mid-edit drafts) are
    // dropped rather than rendering an empty slot.
    story: (raw.story ?? [])
      .filter((step) => !!step.text && !!step.image?.asset)
      .map(
        (step): StoryStep => ({
          key: step._key,
          subtitle: step.subtitle?.trim() || undefined,
          text: step.text!,
          imageUrl: urlFor(step.image!).width(IMAGE_WIDTH.lg).height(Math.round((IMAGE_WIDTH.lg * 3) / 4)).fit('crop').url(),
          // Uncropped, for desktop, where each step's frame has its own shape;
          // the frame crops it with object-fit, centred on the hotspot.
          fullImageUrl: urlFor(step.image!).width(IMAGE_WIDTH.lg).fit('max').url(),
          focus: step.image!.hotspot
            ? `${Math.round(step.image!.hotspot.x * 100)}% ${Math.round(step.image!.hotspot.y * 100)}%`
            : '50% 50%',
          imageAlt: step.image!.alt || step.image!.asset?.altText || 'Friendhood',
          videoUrl: step.videoUrl || undefined,
        })
      ),
    servicesLabel: raw.servicesLabel,
    servicesHeading: raw.servicesHeading,
    approachLabel: raw.approachLabel,
    approachHeading: raw.approachHeading,
    approachCards: raw.approachCards.map(
      (card): ApproachCard => ({
        title: card.title,
        text: card.text,
        imageUrl: urlFor(card.image).width(IMAGE_WIDTH.md).fit('max').url(),
        imageAlt: card.image.alt || card.title,
      })
    ),
    clientsLabel: raw.clientsLabel,
    clients: raw.clients,
    seo: toSeoData(raw.seo),
  };
}

export interface RawSiteSettings {
  favicon: SanityImageSource;
  title: string;
  description: string;
  ogImage?: SanityImageSource;
  homeSeo?: RawSeo;
  socialProfiles?: string[];
}

export function toSiteSettingsData(raw: RawSiteSettings): SiteSettingsData {
  return {
    // Square crop regardless of the source image's own aspect ratio — a
    // browser tab icon has no room to letterbox. 180px covers the highest-
    // density case any consumer actually requests (Apple's touch-icon size);
    // browsers needing a literal 16/32px favicon downscale it themselves.
    faviconUrl: urlFor(raw.favicon).width(180).height(180).fit('crop').url(),
    logoUrl: urlFor(raw.favicon).width(512).height(512).fit('crop').format('png').url(),
    title: raw.title,
    description: raw.description,
    ogImageUrl: raw.ogImage
      ? urlFor(raw.ogImage).width(IMAGE_WIDTH.md).fit('max').url()
      : undefined,
    homeSeo: toSeoData(raw.homeSeo),
    socialProfiles: raw.socialProfiles ?? [],
  };
}
