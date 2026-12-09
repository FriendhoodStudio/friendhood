// Pinches images inwards as they slide up into a horizontal line (the
// slit) — as if being drawn in through a gap. Desktop only, and best paired
// with smooth scrolling (manual mode) so it's drawn in step with the page. Each image gets a WebGL
// canvas laid exactly over it, inside its own card, so it scrolls with the
// page natively (no lag on phones) and only the pinch itself is redrawn.
// The <img> stays for layout and accessibility, hidden once its canvas has
// drawn. Falls back to the plain image if WebGL or the image can't be used
// (e.g. the image host hasn't allowed this site's address).
export interface SlitBendOptions {
  /** Returns the slit's y position in viewport px, or null when there isn't one. */
  slit: () => number | null;
  /** Distance below the slit over which the pinch builds up, in CSS px. */
  zone?: () => number;
  /** How far the edges draw in at the slit, as a fraction of the half-width. */
  pinch?: number;
  /** Don't run its own frame loop: the caller calls the returned update()
   * every frame instead, straight after moving the page (smooth scroll),
   * so the bend is drawn in the same frame as the scroll. */
  manual?: boolean;
}

const VERT = `
attribute vec2 aPos;
uniform vec2 uSize;
uniform float uCx;
uniform float uSlit;
uniform float uZone;
uniform float uPinch;
varying vec2 vLocal;
void main() {
  vec2 p = aPos * uSize;
  vLocal = p;
  float t = clamp(1.0 - (p.y - uSlit) / uZone, 0.0, 1.0);
  p.x = uCx + (p.x - uCx) * (1.0 - uPinch * t * t * t);
  gl_Position = vec4(p.x / uSize.x * 2.0 - 1.0, 1.0 - p.y / uSize.y * 2.0, 0.0, 1.0);
}`;

const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uTex;
uniform vec2 uSize;
uniform vec4 uUV;
uniform float uRadius;
uniform float uCx;
uniform float uSlit;
uniform float uZone;
uniform float uPinch;
uniform float uDpr;
varying vec2 vLocal;
void main() {
  vec4 c = texture2D(uTex, uUV.xy + (vLocal / uSize) * uUV.zw);
  float a = 1.0;
  // Where the pinched sides meet the slit, round the corner off rather
  // than leaving a sharp point.
  vec2 frag = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  float below = frag.y - uSlit;
  if (uSlit > 0.0 && below >= 0.0 && below < uRadius) {
    float t = clamp(1.0 - below / uZone, 0.0, 1.0);
    float k = 1.0 - uPinch * t * t * t;
    float left = uCx + (0.0 - uCx) * k;
    float right = uCx + (uSize.x - uCx) * k;
    float side = min(frag.x - left, right - frag.x);
    if (side < uRadius) {
      float rd = uRadius - length(vec2(uRadius - side, uRadius - below));
      a = clamp(rd + 0.5, 0.0, 1.0);
    }
  }
  gl_FragColor = vec4(c.rgb, 1.0) * a;
}`;

const COLS = 4;
const ROWS = 120;
const GRID = (() => {
  const v: number[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x0 = c / COLS, x1 = (c + 1) / COLS, y0 = r / ROWS, y1 = (r + 1) / ROWS;
      v.push(x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1);
    }
  }
  return new Float32Array(v);
})();

interface Bend {
  draw: (slit: number | null, zone: number, pinch: number, force: boolean) => void;
}

function createBend(img: HTMLImageElement, onReady: () => void): void {
  const box = img.parentElement as HTMLElement;
  const src = new Image();
  src.crossOrigin = 'anonymous';
  src.decoding = 'async';
  src.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.className = 'slit-bend-canvas';
    Object.assign(canvas.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
    });
    const gl = (canvas.getContext('webgl2', { premultipliedAlpha: true }) ??
      canvas.getContext('webgl', { premultipliedAlpha: true })) as WebGLRenderingContext | null;
    if (!gl) return;
    const isGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;

    const compile = (type: number, code: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, code);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    } catch {
      return; // blocked cross-origin: keep the plain image
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (isGL2) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    } else {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, GRID, gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const uSize = u('uSize'), uUV = u('uUV'), uRadius = u('uRadius'), uCx = u('uCx');
    const uSlit = u('uSlit'), uZone = u('uZone'), uPinch = u('uPinch'), uDpr = u('uDpr');

    let last = '';
    const bend: Bend = {
      draw(slit, zone, pinch, force) {
        const r = box.getBoundingClientRect();
        if (r.width === 0 || r.bottom < -50 || r.top > window.innerHeight + 50) return;
        const local = slit === null ? -1e6 : slit - r.top;
        // Nothing to bend unless the slit is over (or just above) the image.
        const active = local > -zone && local < r.height;
        const key = active ? `${Math.round(local * 2)}|${r.width}|${r.height}` : `flat|${r.width}|${r.height}`;
        if (key === last && !force) return;
        last = key;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cw = Math.round(r.width * dpr);
        const ch = Math.round(r.height * dpr);
        if (canvas.width !== cw || canvas.height !== ch) {
          canvas.width = cw;
          canvas.height = ch;
        }
        gl.viewport(0, 0, cw, ch);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        const scale = Math.max(r.width / src.naturalWidth, r.height / src.naturalHeight);
        const sx = r.width / (src.naturalWidth * scale);
        const sy = r.height / (src.naturalHeight * scale);
        gl.uniform2f(uSize, r.width, r.height);
        gl.uniform4f(uUV, (1 - sx) / 2, (1 - sy) / 2, sx, sy);
        gl.uniform1f(uRadius, parseFloat(getComputedStyle(box).borderTopLeftRadius) || 0);
        gl.uniform1f(uCx, window.innerWidth / 2 - r.left);
        gl.uniform1f(uSlit, active ? local : -1e6);
        gl.uniform1f(uZone, zone);
        gl.uniform1f(uPinch, pinch);
        gl.uniform1f(uDpr, cw / r.width);
        gl.drawArrays(gl.TRIANGLES, 0, GRID.length / 2);
      },
    };
    img.after(canvas);
    bends.push(bend);
    onReady();
    // Hide the real image only once the canvas has its first frame.
    requestAnimationFrame(() => (img.style.opacity = '0'));
  };
  src.src = img.currentSrc || img.src;
}

const bends: Bend[] = [];

export function initSlitBend(images: HTMLImageElement[], options: SlitBendOptions): (() => void) | null {
  if (!images.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  // Touch screens scroll on their own fast track, ahead of anything script
  // can redraw, so the bend can't stay locked to the slit there and reads
  // as a glitch. Phones and tablets keep the plain images and hard edge.
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return null;

  let force = true;
  const update = () => {
    const slit = options.slit();
    const zone = options.zone?.() ?? 160;
    const pinch = options.pinch ?? 0.04;
    bends.forEach((b) => b.draw(slit, zone, pinch, force));
    force = false;
  };
  const frame = () => {
    update();
    requestAnimationFrame(frame);
  };
  const redrawAll = () => (force = true);

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        createBend(e.target as HTMLImageElement, redrawAll);
      });
    },
    { rootMargin: '100% 0px' },
  );
  images.forEach((img) => io.observe(img));
  window.addEventListener('resize', redrawAll);
  if (!options.manual) requestAnimationFrame(frame);
  return update;
}
