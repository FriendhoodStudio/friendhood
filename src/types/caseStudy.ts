import type { Category, ProjectCardData } from './project';
import type { CarouselImageItem } from './carousel';
import type { SeoData } from './seo';

export type CaseStudyMediaItem = { type: 'image'; url: string; alt: string } | { type: 'video'; url: string; alt?: string; sound?: boolean };

export interface CaseStudyMediaBlock {
  type: 'media';
  items: CaseStudyMediaItem[];
  /** A single item shown at 4:5, half width, on this side (full width on phones). */
  half?: 'left' | 'right';
}

export interface CaseStudyParagraphBlock {
  type: 'paragraph';
  label: string;
  text: string;
}

export interface CaseStudyCarouselBlock {
  type: 'carousel';
  images: CarouselImageItem[];
}

export type CaseStudyBlock = CaseStudyMediaBlock | CaseStudyParagraphBlock | CaseStudyCarouselBlock;

export interface CaseStudyOverview {
  label: string;
  text: string;
}

export interface ImpactStat {
  value: string;
  label: string;
}

export interface Collaborator {
  role: string;
  name: string;
}

export interface CaseStudyQuote {
  text: string;
  attributionName: string;
  attributionCompany?: string;
}

export interface CaseStudyFooter {
  showImpact: boolean;
  impactStats: ImpactStat[];
  showCollaborators: boolean;
  collaborators: Collaborator[];
  showQuote: boolean;
  quote?: CaseStudyQuote;
}

export interface CaseStudyData {
  title: string;
  slug: string;
  openingStatement: string;
  heroImageUrl: string;
  heroImageAlt: string;
  heroVideoUrl?: string;
  heroVideoSound?: boolean;
  overview?: CaseStudyOverview;
  categories: Category[];
  body: CaseStudyBlock[];
  footer: CaseStudyFooter;
  relatedProjects: ProjectCardData[];
  seo?: SeoData;
}
