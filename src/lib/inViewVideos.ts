// Every looping, muted video on the site except the home hero's stage
// (which has its own player in heroLoops.ts) is marked `data-autoplay`
// instead of `autoplay`, and this script plays it.
//
// Why not plain `autoplay`:
// - Efficiency: `autoplay` makes the browser start fetching every video on
//   the page at load, even ones a long scroll away. Here a video only
//   loads as it comes near the screen, and pauses once it's gone.
// - iPhone Safari: in Low Power Mode (and sometimes after a data-saver or
//   a backgrounded tab) iOS refuses to autoplay at all, and with plain
//   `autoplay` nothing ever asks again, so every video sits behind
//   Safari's play button. Here a refusal is retried, and the first tap or
//   key press anywhere on the page starts every video in view — iOS
//   counts that as permission. The play button itself is hidden in
//   global.css, so until then the poster (or first frame) shows instead.

// Safari counts the end of a tap (touchend / pointerup / click) or a key as
// permission to play.
const GESTURES = ['touchend', 'pointerup', 'click', 'keydown'] as const;
const NEAR = '300px 0px';
const MAX_RETRIES = 6;

export function initInViewVideos(root: ParentNode = document) {
  const videos = Array.from(root.querySelectorAll<HTMLVideoElement>('video[data-autoplay]')).filter(
    (v) => !v.dataset.autoplayInit
  );
  if (videos.length === 0) return;

  const inView = new Set<HTMLVideoElement>();
  const retries = new WeakMap<HTMLVideoElement, number>();
  let waitingForGesture = false;

  const onGesture = () => {
    waitingForGesture = false;
    GESTURES.forEach((t) => window.removeEventListener(t, onGesture, true));
    inView.forEach(play);
  };

  // A play can fail for no lasting reason: Safari especially drops one
  // while the video is still fetching, or when it's paused again straight
  // after (a quick scroll past). Those are simply tried again, once it can
  // play and again shortly after, rather than left waiting for a tap. Only
  // a real "not allowed" (Low Power Mode and the like) waits for one.
  function retry(video: HTMLVideoElement) {
    const n = retries.get(video) ?? 0;
    if (n >= MAX_RETRIES) return;
    retries.set(video, n + 1);
    video.addEventListener('canplay', () => play(video), { once: true });
    window.setTimeout(() => play(video), 300 * (n + 1));
  }

  function play(video: HTMLVideoElement) {
    if (!inView.has(video) || !video.paused || document.visibilityState !== 'visible') return;
    if (video.preload === 'none') video.preload = 'auto';
    video.play().then(
      () => retries.delete(video),
      (err: unknown) => {
        if (err instanceof DOMException && err.name === 'NotAllowedError') {
          if (waitingForGesture) return;
          waitingForGesture = true;
          GESTURES.forEach((t) => window.addEventListener(t, onGesture, { capture: true, passive: true }));
        } else {
          retry(video);
        }
      },
    );
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement;
        if (entry.isIntersecting) {
          inView.add(video);
          play(video);
        } else {
          inView.delete(video);
          retries.delete(video);
          if (!video.paused) video.pause();
        }
      }
    },
    { rootMargin: NEAR }
  );

  for (const video of videos) {
    video.dataset.autoplayInit = '';
    // Set as properties too: iOS checks these, not just the attributes.
    // Only here at the start, so a sound toggle that unmutes later is left
    // alone.
    video.muted = true;
    video.playsInline = true;
    io.observe(video);
  }

  // Coming back to the tab/app, or to the page via the back button.
  const resume = () => {
    if (document.visibilityState === 'visible') inView.forEach(play);
  };
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('pageshow', resume);
}
