export interface ServiceItem {
  name: string;
  /** For its own page, /services/<slug>, made from the name. */
  slug: string;
  cardTitle: string;
  imageUrl: string;
  /** The same picture, big enough for the top of its own page. */
  largeImageUrl: string;
  /** Three pictures that fan out beside the name on hover. */
  hoverImageUrls: string[];
  overview: string;
  modules: string[];
  /** The case study the image links to, through a ticker on it. */
  caseStudy: { title: string; href: string } | null;
}

export interface ServicesData {
  descriptor: string;
  paragraph: string;
  services: ServiceItem[];
}
