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
  /** 4:5 crop, for the steps between the first and last. */
  imageUrl: string;
  /** 4:3 crop, for the first and last steps. */
  landscapeImageUrl: string;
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
