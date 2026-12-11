export interface LatestItem {
  /** What kind of item it is, shown beside the dot, e.g. "Projects". */
  category: string;
  /** DD.MM.YYYY, as shown. */
  date: string;
  /** YYYY-MM-DD, for the <time> element. */
  dateTime: string;
  client: string;
  description: string;
  href: string;
  /** A full URL elsewhere: opens in a new tab. */
  external: boolean;
  imageUrl?: string;
  imageAlt: string;
}
