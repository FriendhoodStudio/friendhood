// Draws the given images into a fixed WebGL canvas, in their exact place,
// and pinches each one inwards as it nears a horizontal line (the slit) —
// as if the content were being drawn in through a gap. The <img>s stay in
// the page for layout and accessibility, just hidden once their stand-in
// has loaded. Falls back to the plain images if WebGL or the image can't
// be used.
export interface SlitBendOptions {
  /** Returns the slit's y position in CSS px, or null when there isn't one. */
  slit: () => number | null;
  /** Distance below the slit over which the pinch builds up, in CSS px. */
  zone?: () => number;
  /** How far the edges draw in at the slit, as a fraction of the half-width. */
  pinch?: number;
}

const VERT = `
attribute vec2 aPos;
uniform vec4 uRect;
uniform vec2 uView;
uniform float uSlit;
uniform float uZone;
uniform float uPinch;
varying vec2 vLocal;
void main() {
  vec2 p = uRect.xy + aPos * uRect.zw;
  vLocal = aPos * uRect.zw;
  float t = clamp(1.0 - (p.y - uSlit) / uZone, 0.0, 1.0);
  t = t * t * t;
  float cx = uView.x * 0.5;
  p.x = cx + (p.x - cx) * (1.0 - uPinch * t);
  gl_Position = vec4(p.x / uView.x * 2.0 - 1.0, 1.0 - p.y / uView.y * 2.0, 0.0, 1.0);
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
uniform float uAlpha;
uniform vec4 uRect;
uniform vec2 uView;
uniform float uSlit;
uniform float uZone;
uniform float uPinch;
uniform float uDpr;
varying vec2 vLocal;

float pinchAt(float y) {
  float t = clamp(1.0 - (y - uSlit) / uZone, 0.0, 1.0);
  return 1.0 - uPinch * t * t * t;
}

void main() {
  vec2 uv = uUV.xy + (vLocal / uSize) * uUV.zw;
  vec4 c = texture2D(uTex, uv);
  vec2 q = abs(vLocal - uSize * 0.5) - (uSize * 0.5 - uRadius);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  float a = clamp(0.5 - d, 0.0, 1.0);

  // Where the pinched sides meet the slit, round the corner off (same
  // radius as the card's own corners) rather than leaving a sharp point.
  vec2 frag = vec2(gl_FragCoord.x, uView.y * uDpr - gl_FragCoord.y) / uDpr;
  float below = frag.y - uSlit;
  if (below >= 0.0 && below < uRadius && uRect.y < uSlit) {
    float cx = uView.x * 0.5;
    float k = pinchAt(frag.y);
    float left = cx + (uRect.x - cx) * k;
    float right = cx + (uRect.x + uRect.z - cx) * k;
    float side = min(frag.x - left, right - frag.x);
    if (side < uRadius) {
      float rd = uRadius - length(vec2(uRadius - side, uRadius - below));
      a *= clamp(rd + 0.5, 0.0, 1.0);
    }
  }

  gl_FragColor = vec4(c.rgb, 1.0) * a * uAlpha;
}`;

interface Item {
  img: HTMLImageElement;
  box: HTMLElement;
  tex: WebGLTexture | null;
  w: number;
  h: number;
}

export function initSlitBend(images: HTMLImageElement[], options: SlitBendOptions) {
  if (!images.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    zIndex: '0',
  });
  const gl = (canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: true }) ??
    canvas.getContext('webgl', { premultipliedAlpha: true, antialias: true })) as WebGLRenderingContext | null;
  if (!gl) return;
  const isGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  // First in the body, so anything positioned on top of an image (the case
  // study ticker, the sticky tabs) still paints over the canvas.
  document.body.prepend(canvas);

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    canvas.remove();
    return;
  }
  gl.useProgram(prog);

  // A fine grid, so the edges curve smoothly as they draw in.
  const COLS = 4;
  const ROWS = 120;
  const verts: number[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x0 = c / COLS, x1 = (c + 1) / COLS, y0 = r / ROWS, y1 = (r + 1) / ROWS;
      verts.push(x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1);
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  const u = (name: string) => gl.getUniformLocation(prog, name);
  const uRect = u('uRect'), uView = u('uView'), uSlit = u('uSlit'), uZone = u('uZone'), uPinch = u('uPinch');
  const uDpr = u('uDpr');
  const uSize = u('uSize'), uUV = u('uUV'), uRadius = u('uRadius'), uAlpha = u('uAlpha');
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const items: Item[] = images.map((img) => ({ img, box: img.parentElement as HTMLElement, tex: null, w: 0, h: 0 }));

  const load = (item: Item) => {
    const src = new Image();
    src.crossOrigin = 'anonymous';
    src.decoding = 'async';
    src.onload = () => {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      } catch {
        return; // e.g. blocked cross-origin: keep the plain image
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
      item.tex = tex;
      item.w = src.naturalWidth;
      item.h = src.naturalHeight;
      item.img.style.opacity = '0';
      dirty = true;
    };
    src.src = item.img.currentSrc || item.img.src;
  };
  // Load each stand-in as its image comes within a screen or so of view.
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        const item = items.find((i) => i.img === e.target);
        if (item) load(item);
      });
    },
    { rootMargin: '100% 0px' },
  );
  items.forEach((i) => io.observe(i.img));

  let dirty = true;
  const draw = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cw = Math.round(vw * dpr);
    const ch = Math.round(vh * dpr);
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }
    gl.viewport(0, 0, cw, ch);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uView, vw, vh);
    gl.uniform1f(uDpr, cw / vw);
    gl.uniform1f(uSlit, options.slit() ?? -1e6);
    gl.uniform1f(uZone, options.zone?.() ?? 160);
    gl.uniform1f(uPinch, options.pinch ?? 0.04);

    for (const item of items) {
      if (!item.tex) continue;
      const r = item.img.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh || r.width === 0) continue;
      const scale = Math.max(r.width / item.w, r.height / item.h);
      const sx = r.width / (item.w * scale);
      const sy = r.height / (item.h * scale);
      gl.bindTexture(gl.TEXTURE_2D, item.tex);
      gl.uniform4f(uRect, r.left, r.top, r.width, r.height);
      gl.uniform2f(uSize, r.width, r.height);
      gl.uniform4f(uUV, (1 - sx) / 2, (1 - sy) / 2, sx, sy);
      gl.uniform1f(uRadius, parseFloat(getComputedStyle(item.box).borderTopLeftRadius) || 0);
      gl.uniform1f(uAlpha, parseFloat(getComputedStyle(item.box).opacity) || 0);
      gl.drawArrays(gl.TRIANGLES, 0, verts.length / 2);
    }
  };

  // Redraw on any frame where something may have moved.
  const tick = () => {
    if (dirty) {
      dirty = false;
      draw();
    }
    requestAnimationFrame(tick);
  };
  const markDirty = () => (dirty = true);
  window.addEventListener('scroll', markDirty, { passive: true });
  window.addEventListener('resize', markDirty);
  new ResizeObserver(markDirty).observe(document.body);
  requestAnimationFrame(tick);
}
