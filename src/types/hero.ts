import type { Media } from './media';

export interface HeroData {
  headline: string;
  headlineSwapWord?: string;
  headlineHoverWords?: string[];
  tagline: string;
  /** The large line the showreel zooms into on scroll. */
  media: Media;
  /** Optional 4:5 portrait crop of `media`'s video, swapped in on mobile in
   * place of the automatic CSS crop of the 16:9 source. Only meaningful
   * when `media.type === 'video'`; undefined falls back to the CSS crop. */
  heroVideoMobileUrl?: string;
  /** Full showreel, played with sound in the "Watch our showreel" modal — a
   * separate file from `media`'s short muted loop. Undefined until one is
   * uploaded in Studio, which is also what gates the trigger button. */
  reelVideoUrl?: string;
  /** Video loops filling the first screen behind the headline, in order:
   * each plays twice, then pushes sideways to the next. */
  loopVideos: HeroLoopVideo[];
  /** Project images that roll up around the headline as the hover word
   * cycles. Empty when the effect is switched off in Studio. */
  popUpImages: HeroPopUpImage[];
}

export interface HeroPopUpImage {
  url: string;
  alt: string;
  aspectRatio: number;
  /** The case study the image came from, when it was picked from one. */
  href?: string;
  project?: string;
  /** The project's short card copy. */
  detail?: string;
}

export interface HeroLoopVideo {
  url: string;
  /** Optional portrait cut for phones. */
  mobileUrl?: string;
  /** Optional smaller AV1 WebM copies, for browsers that can play them. */
  webmUrl?: string;
  mobileWebmUrl?: string;
  /** Optional still shown while it loads, when it's the first video. */
  posterUrl?: string;
  /** The case study the clip links to, shown in a tooltip over the hero. */
  href?: string;
  project?: string;
}
