import { sanityClient } from 'sanity:client';
import type { ContactCopy } from '../contactCopy';
import {
  toProjectCardDataList,
  toHeroData,
  toServicesData,
  toLogoCarouselData,
  toLinkCardsData,
  toLatestItem,
  type RawLatestItem,
  toCaseStudyData,
  toAboutData,
  type RawProject,
  type RawHero,
  type RawServices,
  type RawLogoCarousel,
  type RawLinkCards,
  type RawCaseStudy,
  type RawAbout,
  toSiteSettingsData,
  type RawSiteSettings,
} from './adapters';
import type { ProjectCardData } from '../../types/project';
import type { FooterData } from '../../types/footer';
import type { NavMenuData } from '../../types/navMenu';
import type { HeroData } from '../../types/hero';
import type { ServicesData } from '../../types/services';
import type { FeaturedWorkData } from '../../types/featuredWork';
import type { LogoCarouselData } from '../../types/logoCarousel';
import type { LinkCardsData } from '../../types/linkCards';
import type { LatestItem } from '../../types/latest';
import type { CaseStudyData } from '../../types/caseStudy';
import type { AboutData } from '../../types/about';
import type { SiteSettingsData } from '../../types/siteSettings';

// Dev-only: reads drafts-over-published (Sanity's `drafts` perspective
// resolves to the draft when one exists, falling back to published
// otherwise) so unpublished case-study content can be reviewed on the real
// page/layout instead of just Studio's raw field view — content only has to
// be re-verified once it's actually published, not twice. Needs a token
// since drafts aren't publicly readable; SANITY_API_TOKEN is server-only
// (no PUBLIC_ prefix), so it never reaches the client bundle, and this
// branch is dead code entirely in a production build (import.meta.env.DEV
// is statically false there, so the whole branch is tree-shaken out).
const previewClient =
  import.meta.env.DEV && import.meta.env.SANITY_API_TOKEN
    ? sanityClient.withConfig({
        perspective: 'drafts',
        token: import.meta.env.SANITY_API_TOKEN,
        useCdn: false,
      })
    : sanityClient;

const PROJECTS_QUERY = `*[_type == "project"] | order(orderRank asc) {
  _id,
  title,
  "slug": slug.current,
  detail,
  "categories": categories[]->{ title, "slug": slug.current },
  comingSoon,
  cardMediaType,
  cardImage,
  "cardVideoUrl": cardVideo.asset->url,
  cardVideoPoster
}`;

export async function fetchProjects(): Promise<ProjectCardData[]> {
  const raw = await previewClient.fetch<RawProject[]>(PROJECTS_QUERY);
  return toProjectCardDataList(raw);
}

// Coming-soon projects get no page of their own (their cards aren't links),
// so they also stay out of the sitemap and search results.
const PROJECT_SLUGS_QUERY = `*[_type == "project" && comingSoon != true]{ "slug": slug.current }`;

export async function fetchProjectSlugs(): Promise<string[]> {
  // previewClient here too — a case study that only exists as a draft (not
  // yet published at all) still needs a route generated for it, or dev
  // preview could never reach its page regardless of what fetchCaseStudy does.
  const raw = await previewClient.fetch<{ slug: string }[]>(PROJECT_SLUGS_QUERY);
  return raw.map((item) => item.slug);
}

const CASE_STUDY_QUERY = `*[_type == "project" && slug.current == $slug][0]{
  title,
  "slug": slug.current,
  openingStatement,
  heroImage,
  "heroVideoUrl": heroVideo.asset->url,
  heroVideoSound,
  overview,
  "categories": categories[]->{ title, "slug": slug.current },
  body[]{
    _type,
    singleLayout,
    items[]{
      _type,
      asset,
      alt,
      sound,
      "videoUrl": asset->url
    },
    label,
    text,
    images[]{
      _key,
      "image": image{ ..., "asset": asset-> },
      alt,
      wide,
      "videoUrl": video.asset->url
    }
  },
  footer,
  relatedProjects[]->{
    _id,
    title,
    "slug": slug.current,
    detail,
    "categories": categories[]->{ title, "slug": slug.current },
    comingSoon,
    cardMediaType,
    cardImage,
    "cardVideoUrl": cardVideo.asset->url,
    cardVideoPoster
  },
  seo
}`;

export async function fetchCaseStudy(slug: string): Promise<CaseStudyData | null> {
  const raw = await previewClient.fetch<RawCaseStudy | null>(CASE_STUDY_QUERY, { slug });
  return raw ? toCaseStudyData(raw) : null;
}

const FEATURED_PROJECTS_QUERY = `*[_type == "project" && featuredOnHome == true] | order(orderRank asc) {
  _id,
  title,
  "slug": slug.current,
  detail,
  "categories": categories[]->{ title, "slug": slug.current },
  comingSoon,
  cardMediaType,
  cardImage,
  "cardVideoUrl": cardVideo.asset->url,
  cardVideoPoster
}`;

export async function fetchFeaturedProjects(): Promise<ProjectCardData[]> {
  const raw = await previewClient.fetch<RawProject[]>(FEATURED_PROJECTS_QUERY);
  return toProjectCardDataList(raw);
}

const FOOTER_QUERY = `*[_type == "footer"][0]{ headline, links, descriptor }`;

export async function fetchFooter(): Promise<FooterData | null> {
  return sanityClient.fetch<FooterData | null>(FOOTER_QUERY);
}

const NAV_MENU_QUERY = `*[_type == "navMenu"][0]{ pageLinks, contactLinks }`;

export async function fetchNavMenu(): Promise<NavMenuData | null> {
  return sanityClient.fetch<NavMenuData | null>(NAV_MENU_QUERY);
}

const HERO_QUERY = `*[_type == "hero"][0]{
  headline,
  headlineSwapWord,
  headlineHoverWords,
  tagline,
  mediaType,
  heroImage,
  "heroVideoUrl": heroVideo.asset->url,
  videoPoster,
  "heroVideoMobileUrl": heroVideoMobile.asset->url,
  "reelVideoUrl": reelVideo.asset->url,
  "loopVideos": loopVideos[defined(video.asset)]{ "url": video.asset->url, "mobileUrl": mobileVideo.asset->url, "webmUrl": webm.asset->url, "mobileWebmUrl": mobileWebm.asset->url, poster, "project": project->{ title, "slug": select(comingSoon != true => slug.current) } },
  popUpImagesEnabled,
  "popUpImages": popUpImages[]{ asset, alt, "aspectRatio": asset->metadata.dimensions.aspectRatio },
  "projectPopUpImages": *[_type == "project" && comingSoon != true && defined(slug.current)]{
    title,
    detail,
    "slug": slug.current,
    "images": [heroImage, ...body[_type == "mediaBlock"].items[_type == "image"]][0...5]{
      asset,
      alt,
      "aspectRatio": asset->metadata.dimensions.aspectRatio
    }
  }
}`;

export async function fetchHero(): Promise<HeroData | null> {
  const raw = await sanityClient.fetch<RawHero | null>(HERO_QUERY);
  return raw ? toHeroData(raw) : null;
}

const SERVICES_QUERY = `*[_type == "services"][0]{
  descriptor,
  paragraph,
  services[]{ name, cardTitle, image, hoverImages, overview, "modules": modules[]->title, "caseStudy": caseStudy->{ title, "slug": slug.current, comingSoon } },
  "projectImages": *[_type == "project" && defined(heroImage.asset) && comingSoon != true] | order(orderRank) [0...18].heroImage
}`;

export async function fetchServices(): Promise<ServicesData | null> {
  const raw = await sanityClient.fetch<RawServices | null>(SERVICES_QUERY);
  return raw ? toServicesData(raw) : null;
}

const PRIVACY_QUERY = `*[_type == "privacyPolicy"][0]{ updated, intro, sections[]{ heading, text } }`;

export interface PrivacyPolicyData {
  updated?: string | null;
  intro?: string | null;
  sections?: { heading: string; text: string }[] | null;
}

export async function fetchPrivacyPolicy(): Promise<PrivacyPolicyData | null> {
  return sanityClient.fetch<PrivacyPolicyData | null>(PRIVACY_QUERY);
}

const CONTACT_PAGE_QUERY = `*[_type == "contactPage"][0]`;

export async function fetchContactPage(): Promise<Partial<ContactCopy> | null> {
  return sanityClient.fetch<Partial<ContactCopy> | null>(CONTACT_PAGE_QUERY);
}

const FEATURED_WORK_QUERY = `*[_type == "featuredWork"][0]{ descriptor, heading, buttonLabel, buttonHref }`;

export async function fetchFeaturedWork(): Promise<FeaturedWorkData | null> {
  return sanityClient.fetch<FeaturedWorkData | null>(FEATURED_WORK_QUERY);
}

const LOGO_CAROUSEL_QUERY = `*[_type == "logoCarousel"][0]{ logos[]{ name, logo } }`;

export async function fetchLogoCarousel(): Promise<LogoCarouselData | null> {
  const raw = await sanityClient.fetch<RawLogoCarousel | null>(LOGO_CAROUSEL_QUERY);
  return raw ? toLogoCarouselData(raw) : null;
}

// The cards chosen in Studio's Latest first, then the newest finished
// projects (by their Published date or, until one's set, when they were
// created in Sanity) to fill the rest — so there are always LATEST_COUNT,
// with no project shown twice.
const LATEST_COUNT = 4;
const LATEST_QUERY = `{
  "chosen": *[_type == "latest"][0].items[]{
    _type == "latestProject" && project->comingSoon != true => {
      "category": "Projects",
      "title": project->title,
      "description": coalesce(description, project->detail),
      "date": coalesce(date, project->publishedAt, project->_createdAt),
      "image": coalesce(project->cardImage, project->heroImage),
      "href": "/work/" + project->slug.current
    },
    _type == "latestLink" => { category, title, description, date, image, href }
  }[defined(href)],
  "newest": *[_type == "project" && comingSoon != true && defined(slug.current)]{
    "category": "Projects",
    title,
    "description": detail,
    "date": coalesce(publishedAt, _createdAt),
    "image": coalesce(cardImage, heroImage),
    "href": "/work/" + slug.current
  } | order(date desc) [0...${LATEST_COUNT * 2}]
}`;

export async function fetchLatest(): Promise<LatestItem[]> {
  const raw = await previewClient.fetch<{ chosen: RawLatestItem[] | null; newest: RawLatestItem[] }>(LATEST_QUERY);
  const chosen = raw.chosen ?? [];
  const taken = new Set(chosen.map((item) => item.href));
  const fill = raw.newest.filter((item) => !taken.has(item.href));
  // Six chosen are shown as six; otherwise topped up to four.
  return [...chosen, ...fill].slice(0, Math.max(LATEST_COUNT, chosen.length)).map(toLatestItem);
}

const LINK_CARDS_QUERY = `*[_type == "linkCards"][0]{ cards[]{ label, image, href } }`;

export async function fetchLinkCards(): Promise<LinkCardsData | null> {
  const raw = await sanityClient.fetch<RawLinkCards | null>(LINK_CARDS_QUERY);
  return raw ? toLinkCardsData(raw) : null;
}

const ABOUT_QUERY = `*[_type == "about"][0]{
  introLabel,
  introHeading,
  introImages[]{
    _key,
    "image": image{ ..., "asset": asset-> },
    wide
  },
  story[]{
    _key,
    subtitle,
    text,
    "image": image{ ..., "asset": asset-> },
    "videoUrl": video.asset->url
  },
  servicesLabel,
  servicesHeading,
  approachLabel,
  approachHeading,
  approachCards[]{ title, text, image },
  clientsLabel,
  clients,
  seo
}`;

export async function fetchAbout(): Promise<AboutData | null> {
  const raw = await sanityClient.fetch<RawAbout | null>(ABOUT_QUERY);
  return raw ? toAboutData(raw) : null;
}

const SITE_SETTINGS_QUERY = `*[_type == "siteSettings"][0]{
  favicon,
  title,
  description,
  ogImage,
  homeSeo,
  socialProfiles
}`;

export async function fetchSiteSettings(): Promise<SiteSettingsData | null> {
  const raw = await sanityClient.fetch<RawSiteSettings | null>(SITE_SETTINGS_QUERY);
  return raw ? toSiteSettingsData(raw) : null;
}
