/** Which social network a URL points to, for showing it as an icon. */
export function socialOf(href?: string): 'instagram' | 'linkedin' | null {
  if (!href) return null;
  if (/instagram\.com/i.test(href)) return 'instagram';
  if (/linkedin\.com/i.test(href)) return 'linkedin';
  return null;
}

/** A clip-path outline for each social's round button: Instagram gets a
 * softly scalloped edge, LinkedIn a fine zigzag. Both stay within the
 * button's box and bite in about a sixth of the radius, so they read as circles
 * first and the edge as a detail. */
export function socialShape(name: 'instagram' | 'linkedin' | 'email'): string | undefined {
  const pt = (angle: number, r: number) =>
    `${(50 + 50 * r * Math.cos(angle)).toFixed(2)}% ${(50 + 50 * r * Math.sin(angle)).toFixed(2)}%`;
  if (name === 'instagram') {
    // Rounded bumps, sharp little notches between them.
    const bumps = 10;
    const steps = 280;
    const pts = Array.from({ length: steps }, (_, i) => {
      const a = (i / steps) * Math.PI * 2;
      return pt(a, 0.85 + 0.15 * Math.abs(Math.sin((bumps * a) / 2)));
    });
    return `polygon(${pts.join(', ')})`;
  }
  if (name === 'linkedin') {
    // Straight-sided teeth: alternate outer and inner points.
    const teeth = 14;
    const pts = Array.from({ length: teeth * 2 }, (_, i) =>
      pt((i / (teeth * 2)) * Math.PI * 2, i % 2 === 0 ? 1 : 0.84),
    );
    return `polygon(${pts.join(', ')})`;
  }
  return undefined;
}
