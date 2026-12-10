export interface CarouselImageItem {
  url: string;
  alt: string;
  wide: boolean;
  /** When set, the slide plays this muted looping clip; `url` (if any) is its poster. */
  videoUrl?: string;
}
