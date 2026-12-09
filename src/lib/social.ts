/** Which social network a URL points to, for showing it as an icon. */
export function socialOf(href?: string): 'instagram' | 'linkedin' | null {
  if (!href) return null;
  if (/instagram\.com/i.test(href)) return 'instagram';
  if (/linkedin\.com/i.test(href)) return 'linkedin';
  return null;
}
