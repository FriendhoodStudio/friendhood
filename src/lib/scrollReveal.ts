// Scroll-scrubbed entrance (same technique as the hero's media/tagline
// parallax): opacity and translateY are a direct function of each item's
// position in the viewport, recomputed every scroll frame — so unlike a
// one-shot IntersectionObserver trigger, it's always in sync with the
// current scroll position and naturally replays every time you scroll past
// it, in either direction.
export interface ScrollRevealOptions {
  /** Stagger between items, as a slice of viewport height (scales with viewport). */
  staggerVh?: number;
  /** Progress 0 point, as a fraction of viewport height from the top. */
  startVh?: number;
  /** Progress 1 point, as a fraction of viewport height from the top. */
  endVh?: number;
  /** Reveal items that sit on the same line together, staggering line by
   * line instead of item by item. For wrapping rows whose contents move
   * between lines at different widths (the footer buttons), so nothing on
   * a line lags behind its neighbours. */
  byRow?: boolean;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function initScrollReveal(items: HTMLElement[], options: ScrollRevealOptions = {}) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!items.length || reduceMotion) return;

  const { staggerVh = 0.04, startVh = 0.92, endVh = 0.6, byRow = false } = options;

  // Phones report the scroll position in uneven steps during a flick, so
  // following it exactly makes the fades and slides stutter. On touch
  // screens each item instead eases toward where it should be, a little
  // each frame, which smooths those steps out while staying in sync.
  const smooth = window.matchMedia('(pointer: coarse)').matches;
  const current = new Map<HTMLElement, number>();

  // Where every item should be for the current scroll position. All the
  // measuring happens here, before anything moves, so the browser lays the
  // page out once per frame rather than once per item.
  function targets() {
    const vh = window.innerHeight;
    // Items near the end of the page can run out of room to scroll through
    // before reaching their "end" threshold — there's simply no more page
    // left below them to keep scrolling. Rather than snapping to fully
    // shown at the very last pixel (which made the final row jump up at
    // once), ease everything the rest of the way in over the last stretch
    // of scroll.
    const maxScroll = document.documentElement.scrollHeight - vh;
    const toBottom = Math.max(0, maxScroll - window.scrollY);
    const bottomEase = clamp(1 - toBottom / (vh * 0.3), 0, 1);

    // Stagger rank is each item's position among only the CURRENTLY VISIBLE
    // items, recomputed every call — not the fixed array index captured
    // once at init. An item can be hidden/reflowed after init (e.g. the
    // Work page's category filter hiding non-matching cards), and a stagger
    // based on stale DOM order would leave a card that moved up into row 1
    // still waiting for "its turn". Hidden items don't take a slot either.
    let visibleIndex = 0;
    // byRow: one rank per line, keyed on where the item sits in the layout
    // (its on-screen top minus the shift this script last gave it).
    const rowRanks = new Map<number, number>();
    const result = new Map<HTMLElement, number>();
    const tops = items.map((el) => (el.style.display === 'none' ? null : el.getBoundingClientRect().top));
    items.forEach((el, n) => {
      const rectTop = tops[n];
      if (rectTop === null) return;
      // Measured tops include the shift this script gave the item, so take
      // it back out: progress follows where the item really sits.
      const top = rectTop - Number(el.dataset.revealShift ?? 0);
      let i: number;
      if (byRow) {
        const row = Math.round(top);
        if (!rowRanks.has(row)) rowRanks.set(row, rowRanks.size);
        i = rowRanks.get(row)!;
      } else {
        i = visibleIndex++;
      }
      const offset = i * vh * staggerVh;
      const start = vh * startVh - offset;
      const end = vh * endVh - offset;
      result.set(el, Math.max(bottomEase, clamp((start - top) / (start - end), 0, 1)));
    });
    return result;
  }

  function apply(el: HTMLElement, progress: number) {
    el.style.opacity = String(progress);
    const shift = (1 - progress) * 24;
    el.style.translate = `0 ${shift}px`;
    el.dataset.revealShift = String(shift);
  }

  let rafId = 0;
  function frame() {
    rafId = 0;
    let moving = false;
    targets().forEach((target, el) => {
      const from = current.get(el);
      let next = target;
      if (smooth && from !== undefined) {
        next = from + (target - from) * 0.22;
        if (Math.abs(target - next) < 0.002) next = target;
        else moving = true;
      }
      if (next !== from) {
        current.set(el, next);
        apply(el, next);
      }
    });
    if (moving) rafId = requestAnimationFrame(frame);
  }
  const onScroll = () => {
    if (!rafId) rafId = requestAnimationFrame(frame);
  };
  frame();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
}

/**
 * Finds a `[data-reveal-group="name"]` section and reveals its `.reveal-item`
 * children — the query-then-initScrollReveal pairing every section on the
 * site repeats verbatim, pulled into one place so it only has to be right once.
 */
export function initScrollRevealGroup(name: string, options?: ScrollRevealOptions) {
  const group = document.querySelector<HTMLElement>(`[data-reveal-group="${name}"]`);
  const items = group ? Array.from(group.querySelectorAll<HTMLElement>('.reveal-item')) : [];
  initScrollReveal(items, options);
}
