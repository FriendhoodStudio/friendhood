/** The hero's background videos (set in Studio under Hero → Background
 * videos): they fill the first screen one at a time, in order, each looping
 * until the headline's word changes (see Hero.astro), when the next pushes
 * it off sideways, the two sliding together with an ease in and out. After
 * the last it comes back round to the first.
 *
 * The <video> elements are rendered by Hero.astro, stacked in `root`; only
 * the first one loads up front, and each one after it is loaded while the
 * one before is playing (see warm), so it's ready by the time it's needed. */

// The push between videos.
const PUSH_MS = 1400;
const PUSH_EASE = 'cubic-bezier(0.65, 0, 0.35, 1)';

export function initHeroLoops(root: HTMLElement, reduceMotion: boolean) {
  const videos = Array.from(root.querySelectorAll<HTMLVideoElement>('video'));
  let index = 0;
  let pushing = false;
  // A change asked for while a push is still sliding, made once it lands.
  let queued = false;
  let paused = false;
  const listeners: ((index: number) => void)[] = [];

  // Phones can refuse to autoplay even muted video (an iPhone in Low Power
  // Mode always does). When a play is refused, the videos start instead on
  // the first touch, click, key or scroll, which counts as permission.
  let waitingForGesture = false;
  const showing = () => videos.filter((v) => v.style.visibility !== 'hidden');
  // Safari only counts the end of a tap (touchend / pointerup / click) or a
  // key as permission, not touchstart or a scroll, so those are listened
  // for too.
  const GESTURES = ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'click', 'keydown', 'scroll'] as const;
  // When a tap or click has just started a stalled video: that tap was for
  // the video, so the case study link under it doesn't follow it (see
  // Hero.astro).
  let kickedAt = -Infinity;
  const stalled = () => !paused && document.visibilityState === 'visible' && showing().some((v) => v.paused && !v.ended);
  function kick() {
    if (stalled()) kickedAt = performance.now();
    if (!paused) showing().forEach(play);
  }
  function onGesture() {
    GESTURES.forEach((type) => window.removeEventListener(type, onGesture));
    waitingForGesture = false;
    kick();
    // A phone that wanted a tap before playing wants one before loading the
    // next video too (see warm), and this is it.
    if (videos.length > 1) warm(nextVideo());
  }
  // A play can also fail for no lasting reason: Safari especially, on a
  // fresh load, can drop one while the video's still fetching. Those are
  // tried again (when it can play, and again shortly after) rather than
  // left waiting for a tap; only a real "not allowed" waits for one, and
  // even then it keeps trying, in case it was only Safari being early.
  const MAX_RETRIES = 6;
  const retries = new WeakMap<HTMLVideoElement, number>();
  const shouldPlay = (video: HTMLVideoElement) =>
    !paused && video.paused && video.style.visibility !== 'hidden' && document.visibilityState === 'visible';
  function retry(video: HTMLVideoElement) {
    const n = retries.get(video) ?? 0;
    if (n >= MAX_RETRIES) return;
    retries.set(video, n + 1);
    const again = () => {
      if (shouldPlay(video)) play(video);
    };
    video.addEventListener('canplay', again, { once: true });
    window.setTimeout(again, 400 + n * 400);
  }
  function play(video: HTMLVideoElement) {
    video.muted = true;
    video.play().catch(() => {
      // Any refusal: the next touch or click starts it, whatever the reason.
      if (!waitingForGesture) {
        waitingForGesture = true;
        GESTURES.forEach((type) => window.addEventListener(type, onGesture, { passive: true }));
      }
      retry(video);
    });
  }
  for (const video of videos) {
    // Playing at last: clear its retries (they start again if it's stopped
    // later and won't restart).
    video.addEventListener('playing', () => retries.delete(video));
  }
  // A watchdog: Safari can leave a video sitting on its first frame
  // without ever saying why (no refusal, no error), once its retries are
  // spent. Every couple of seconds, a video that should be playing and
  // isn't is asked again.
  window.setInterval(() => {
    for (const v of showing()) if (shouldPlay(v) && !v.ended) play(v);
  }, 2000);
  // Coming back to the tab (or the app), or to the page from the back
  // button, after the browser paused it.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && !paused) showing().forEach(play);
  });
  window.addEventListener('pageshow', () => {
    if (!paused) showing().forEach(play);
  });

  // Gets a video loaded and sitting on its first frame, ready to push in.
  // Phones (an iPhone especially) ignore a request to preload and only load
  // a video once it's played, so it's played for a moment and paused.
  const warming = new WeakSet<HTMLVideoElement>();
  function warm(video: HTMLVideoElement) {
    if (video.readyState >= 3 || warming.has(video)) return;
    warming.add(video);
    video.preload = 'auto';
    if (video.networkState === HTMLMediaElement.NETWORK_EMPTY) video.load();
    video.muted = true;
    video
      .play()
      .then(() => {
        if (video.style.visibility === 'hidden') {
          video.pause();
          video.currentTime = 0;
        }
      })
      .catch(() => {})
      .finally(() => warming.delete(video));
  }

  function start(video: HTMLVideoElement) {
    // Loops by itself, so each restart is seamless, until it's pushed on.
    video.loop = true;
    if (videos.length < 2) return;
    // The next one loads once this one is playing, so on a fresh load the
    // two aren't fetching at once and this one starts as soon as it can.
    if (!video.paused) warm(nextVideo());
    else video.addEventListener('playing', () => warm(nextVideo()), { once: true });
  }

  const nextVideo = () => videos[(index + 1) % videos.length];

  async function push() {
    if (videos.length < 2) return;
    if (pushing) {
      queued = true;
      return;
    }
    // Only ever push to a video that has a picture to show: one still loading
    // would slide in black. Its turn goes to the next one that's ready, or,
    // when none is, the one showing carries on looping until the next word.
    const upcoming = videos.map((_, i) => (index + 1 + i) % videos.length).slice(0, -1);
    const nextIndex = upcoming.find((i) => videos[i].readyState >= HTMLMediaElement.HAVE_CURRENT_DATA);
    if (nextIndex !== upcoming[0]) upcoming.slice(0, 2).forEach((i) => warm(videos[i]));
    if (nextIndex === undefined) return;
    pushing = true;
    const current = videos[index];
    const next = videos[nextIndex];
    listeners.forEach((fn) => fn(nextIndex));
    // The outgoing video plays out its last moments as it slides away and
    // holds its last frame, rather than jumping back to its start.
    current.loop = false;
    if (next.currentTime > 0.05) next.currentTime = 0;
    next.loop = true;
    next.style.visibility = 'visible';
    if (!paused) play(next);
    const options: KeyframeAnimationOptions = { duration: PUSH_MS, easing: PUSH_EASE, fill: 'forwards' };
    const outgoing = reduceMotion
      ? current.animate([{ opacity: 1 }, { opacity: 0 }], options)
      : current.animate([{ translate: '0 0' }, { translate: '-100% 0' }], options);
    const incoming = reduceMotion
      ? next.animate([{ opacity: 0 }, { opacity: 1 }], options)
      : next.animate([{ translate: '100% 0' }, { translate: '0 0' }], options);
    await Promise.all([outgoing.finished, incoming.finished]).catch(() => {});
    outgoing.cancel();
    incoming.cancel();
    current.pause();
    current.style.visibility = 'hidden';
    if (current.currentTime > 0.05) current.currentTime = 0;
    index = nextIndex;
    pushing = false;
    start(next);
    if (queued) {
      queued = false;
      push();
    }
  }

  videos.forEach((video, i) => {
    video.style.visibility = i === 0 ? 'visible' : 'hidden';
  });
  if (videos[0]) {
    start(videos[0]);
    play(videos[0]);
  }

  return {
    /** True when a tap or click should start the videos rather than follow
     * the link over them: the one showing is stuck, or that tap has only
     * just started it. */
    get wantsTap() {
      return stalled() || performance.now() - kickedAt < 1500;
    },
    /** Starts the videos (from a tap or click). */
    kick,
    /** Pushes on to the next video. */
    next: push,
    /** Which video is showing (or on its way in). */
    get index() {
      return index;
    },
    /** Called with the incoming video's index as each push sets off. */
    onChange(fn: (index: number) => void) {
      listeners.push(fn);
    },
    /** Stops the videos while they're scrolled out of sight, and picks
     * them back up where they were. */
    setPaused(value: boolean) {
      if (value === paused || !videos.length) return;
      paused = value;
      if (paused) showing().forEach((v) => v.pause());
      else showing().forEach(play);
    },
  };
}
