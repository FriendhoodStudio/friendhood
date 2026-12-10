import type { CarouselImageItem } from './carousel';
import type { SeoData } from './seo';

export interface ApproachCard {
  title: string;
  text: string;
  imageUrl: string;
  imageAlt: string;
}

export interface StoryStep {
  key: string;
  subtitle?: string;
  text: string;
  /** 4:3 crop, for phones. */
  imageUrl: string;
  /** Uncropped, for desktop's mixed frame shapes. */
  fullImageUrl: string;
  /** CSS object-position from the hotspot, e.g. "50% 30%". */
  focus: string;
  imageAlt: string;
  videoUrl?: string;
}

export interface AboutData {
  introLabel: string;
  introHeading: string;
  introImages: CarouselImageItem[];
  story: StoryStep[];
  servicesLabel: string;
  servicesHeading: string;
  approachLabel: string;
  approachHeading: string;
  approachCards: ApproachCard[];
  clientsLabel: string;
  clients: string[];
  seo?: SeoData;
}
