/**
 * GlassIcons — Vanilla JS port of React Bits GlassIcons
 * WebGL2 SDF liquid glass refraction & gradient backplates + CSS/SVG fallback,
 * 240Hz damped spring physics, staggered intro reveal & auto dark/light theme.
 */
(function (global) {
  'use strict';

  const GRADIENTS = {
    blue: 'linear-gradient(135deg, hsl(214, 95%, 66%), hsl(226, 80%, 50%))',
    purple: 'linear-gradient(135deg, hsl(276, 84%, 70%), hsl(262, 66%, 52%))',
    red: 'linear-gradient(135deg, hsl(354, 95%, 68%), hsl(342, 80%, 52%))',
    indigo: 'linear-gradient(135deg, hsl(236, 90%, 72%), hsl(246, 64%, 54%))',
    orange: 'linear-gradient(135deg, hsl(38, 100%, 62%), hsl(20, 94%, 54%))',
    green: 'linear-gradient(135deg, hsl(146, 66%, 54%), hsl(162, 82%, 34%))',
    teal: 'linear-gradient(135deg, hsl(184, 80%, 56%), hsl(196, 84%, 40%))',
    pink: 'linear-gradient(135deg, hsl(326, 92%, 74%), hsl(314, 70%, 54%))',
    yellow: 'linear-gradient(135deg, hsl(48, 98%, 58%), hsl(36, 95%, 48%))',
    graphite: 'linear-gradient(135deg, hsl(250, 6%, 46%), hsl(250, 8%, 22%))',
    silver: 'linear-gradient(135deg, hsl(240, 6%, 92%), hsl(240, 5%, 70%))'
  };

  const THEMES = {
    dark: {
      '--glass-icons-label': 'rgba(244, 244, 245, 0.86)',
      '--glass-icons-edge': 'rgba(255, 255, 255, 0.16)',
      '--glass-icons-fallback': 'rgba(255, 255, 255, 0.1)',
      '--glass-icons-drop': 'rgba(0, 0, 0, 0.45)',
      '--glass-icons-shade': '0.35'
    },
    light: {
      '--glass-icons-label': 'rgba(24, 24, 27, 0.78)',
      '--glass-icons-edge': 'rgba(24, 24, 27, 0.08)',
      '--glass-icons-fallback': 'rgba(255, 255, 255, 0.32)',
      '--glass-icons-drop': 'rgba(24, 24, 27, 0.28)',
      '--glass-icons-shade': '0.22'
    }
  };

  const PLATES = ['tilt', 'offset', 'circle', 'none'];
  const HOVERS = ['lift', 'float', 'press', 'none'];
  const LABELS = ['hover', 'always', 'none'];
  const PLATE_CODES = { none: 0, tilt: 1, offset: 2, circle: 3 };
  const SIDES = { top: 0, right: 90, bottom: 180, left: 270 };
  const STAGGER = 0.07;
  const MAPS = new Map();

  let instanceCounter = 0;

  const VERTEX = `#version 300 es
in vec2 aCorner;
uniform vec2 uCanvas;
uniform vec2 uCenter;
uniform float uExtent;
out vec2 vLocal;
void main() {
  vLocal = aCorner * uExtent;
  vec2 position = (uCenter + vLocal) / uCanvas * 2.0 - 1.0;
  gl_Position = vec4(position.x, -position.y, 0.0, 1.0);
}`;

  const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vLocal;
out vec4 outColor;
uniform float uSize;
uniform float uRadius;
uniform float uBevel;
uniform float uStrength;
uniform float uSplit;
uniform float uSoft;
uniform float uShine;
uniform float uShade;
uniform vec4 uTint;
uniform vec2 uLight;
uniform int uPlate;
uniform vec2 uOrigin;
uniform mat2 uTurn;
uniform vec2 uShift;
uniform vec2 uOffset;
uniform float uScale;
uniform float uDisc;
uniform float uRow;
uniform vec2 uDirection;
uniform float uSpan;
uniform sampler2D uGradients;
uniform vec2 uLift;
uniform float uGlassScale;
uniform float uGlassAlpha;
uniform float uPlateAlpha;
uniform float uPixel;

float roundBox(vec2 p, float reach, float radius) {
  vec2 q = abs(p) - vec2(reach - radius);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
}

vec2 roundNormal(vec2 p, float reach, float radius) {
  vec2 q = abs(p) - vec2(reach - radius);
  vec2 s = vec2(p.x < 0.0 ? -1.0 : 1.0, p.y < 0.0 ? -1.0 : 1.0);
  if (q.x > 0.0 && q.y > 0.0) return normalize(q) * s;
  return q.x > q.y ? vec2(s.x, 0.0) : vec2(0.0, s.y);
}

vec4 plate(vec2 p, float soft) {
  if (uPlate == 0) return vec4(0.0);
  vec2 q = uTurn * ((p - uOrigin - uShift) / uScale) + uOrigin - uOffset;
  float d = uPlate == 3 ? length(q) - uDisc : roundBox(q, uSize * 0.5, uRadius);
  float a = clamp(0.5 - d / soft, 0.0, 1.0);
  if (a <= 0.0) return vec4(0.0);
  float t = clamp(dot(q, uDirection) / uSpan + 0.5, 0.0, 1.0);
  return vec4(texture(uGradients, vec2(t, uRow)).rgb * a, a);
}

void main() {
  vec2 p = vLocal;
  float reach = uSize * 0.5;
  vec2 g = (p - uLift) / uGlassScale;
  float dg = roundBox(g, reach, uRadius);
  float glass = clamp(0.5 - dg * uGlassScale / uPixel, 0.0, 1.0) * uGlassAlpha;

  vec4 color = plate(p, uPixel) * uPlateAlpha;
  if (color.a > 0.0) {
    float drop = roundBox(g - vec2(0.0, uSize * 0.1), reach, uRadius);
    color.rgb *= 1.0 - (1.0 - smoothstep(-uSize * 0.12, uSize * 0.14, drop)) * 0.28 * uGlassAlpha;
  }

  if (glass > 0.0) {
    float inside = max(0.0, -dg);
    float t = 1.0 - clamp(inside / uBevel, 0.0, 1.0);
    vec2 n = roundNormal(g, reach, uRadius);
    vec2 bend = n * pow(t, 2.2);
    vec4 seen = vec4(0.0);
    if (uPlate != 0) {
      vec4 red = plate(p - bend * (uStrength + uSplit), uSoft);
      vec4 green = plate(p - bend * uStrength, uSoft);
      vec4 blue = plate(p - bend * (uStrength - uSplit), uSoft);
      seen = vec4(red.r, green.g, blue.b, green.a) * uPlateAlpha;
      float luma = dot(seen.rgb, vec3(0.2126, 0.7152, 0.0722));
      seen.rgb = clamp(mix(vec3(luma), seen.rgb, 1.25) * 1.04, 0.0, 1.0);
      seen.rgb = min(mix(seen.rgb, uTint.rgb * seen.a, uTint.a), vec3(seen.a));
    }
    float facing = dot(n, uLight);
    float rim = clamp(inside / 1.2, 0.0, 1.0);
    float shade = (max(-facing, 0.0) * 0.75 + 0.25) * t * t * rim * uShade;
    float light = clamp((max(facing, 0.0) * 0.95 + max(-facing, 0.0) * 0.35) * t * t * t * rim * uShine, 0.0, 1.0);
    seen = seen * (1.0 - shade) + vec4(0.0, 0.0, 0.0, shade);
    seen = seen * (1.0 - light) + vec4(light);
    color = mix(color, seen, glass);
  }
  outColor = color;
}`;

  const UNIFORMS = [
    'uCanvas',
    'uCenter',
    'uExtent',
    'uSize',
    'uRadius',
    'uBevel',
    'uStrength',
    'uSplit',
    'uSoft',
    'uShine',
    'uShade',
    'uTint',
    'uLight',
    'uPlate',
    'uOrigin',
    'uTurn',
    'uShift',
    'uOffset',
    'uScale',
    'uDisc',
    'uRow',
    'uDirection',
    'uSpan',
    'uGradients',
    'uLift',
    'uGlassScale',
    'uGlassAlpha',
    'uPlateAlpha',
    'uPixel'
  ];

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const fade = (from, to, t) => {
    const x = clamp((t - from) / (to - from), 0, 1);
    return x * x * (3 - 2 * x);
  };

  const drive = (value, velocity, target, stiffness, damping, dt) => {
    const next = velocity + (stiffness * (target - value) - damping * velocity) * dt;
    return [value + next * dt, next];
  };

  const splitTopLevel = text => {
    const parts = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < text.length; i++) {
      if (text[i] === '(') depth++;
      else if (text[i] === ')') depth--;
      else if (text[i] === ',' && depth === 0) {
        parts.push(text.slice(start, i).trim());
        start = i + 1;
      }
    }
    parts.push(text.slice(start).trim());
    return parts;
  };

  const parseGradient = value => {
    const text = String(value).trim();
    const match = /^linear-gradient\((.*)\)$/is.exec(text);
    if (!match) {
      return {
        angle: 180,
        stops: [
          [0, text],
          [1, text]
        ]
      };
    }
    const parts = splitTopLevel(match[1]);
    const head = parts[0].toLowerCase();
    let angle = 180;
    if (/^-?[\d.]+(deg|turn|rad|grad)$/.test(head)) {
      const number = parseFloat(head);
      if (head.endsWith('turn')) angle = number * 360;
      else if (head.endsWith('grad')) angle = number * 0.9;
      else if (head.endsWith('rad')) angle = (number * 180) / Math.PI;
      else angle = number;
      parts.shift();
    } else if (head.startsWith('to ')) {
      const sides = head.slice(3).split(/\s+/);
      const vertical = sides.includes('top') ? -1 : sides.includes('bottom') ? 1 : 0;
      const horizontal = sides.includes('left') ? -1 : sides.includes('right') ? 1 : 0;
      angle = sides.length === 1 ? (SIDES[sides[0]] ?? 180) : (Math.atan2(horizontal, -vertical) * 180) / Math.PI;
      parts.shift();
    }
    const stops = parts.map(part => {
      const stop = /^(.*?)\s+(-?[\d.]+)%$/.exec(part);
      return stop ? [Number(stop[2]) / 100, stop[1].trim()] : [null, part];
    });
    if (!stops.length) stops.push([0, '#ffffff']);
    if (stops[0][0] === null) stops[0][0] = 0;
    if (stops[stops.length - 1][0] === null) stops[stops.length - 1][0] = 1;
    for (let i = 1; i < stops.length - 1; i++) {
      if (stops[i][0] !== null) continue;
      let next = i + 1;
      while (stops[next][0] === null) next++;
      const from = stops[i - 1][0];
      stops[i][0] = from + (stops[next][0] - from) / (next - i + 1);
    }
    return { angle, stops };
  };

  const buildMaps = (size, radius, bevel) => {
    const key = `${size}:${radius}:${bevel}`;
    if (MAPS.has(key)) return MAPS.get(key);
    const res = 2;
    const w = Math.max(8, Math.round(size * res));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = w;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const refraction = ctx.createImageData(w, w);
    const shine = ctx.createImageData(w, w);
    const shade = ctx.createImageData(w, w);
    const r = Math.min(radius * res, w / 2);
    const band = Math.max(1, bevel * res);
    const half = w / 2;
    const lx = -0.55;
    const ly = -0.83;
    for (let y = 0; y < w; y++) {
      for (let x = 0; x < w; x++) {
        const px = x + 0.5 - half;
        const py = y + 0.5 - half;
        const qx = Math.abs(px) - (half - r);
        const qy = Math.abs(py) - (half - r);
        const ox = Math.max(qx, 0);
        const oy = Math.max(qy, 0);
        const distance = Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r;
        let nx = 0;
        let ny = 0;
        if (qx > 0 && qy > 0) {
          const length = Math.hypot(ox, oy) || 1;
          nx = (ox / length) * Math.sign(px);
          ny = (oy / length) * Math.sign(py);
        } else if (qx > qy) {
          nx = Math.sign(px);
        } else {
          ny = Math.sign(py);
        }
        const inside = -distance;
        const t = inside >= band ? 0 : inside <= 0 ? 1 : 1 - inside / band;
        const slope = Math.pow(t, 2.2);
        const i = (y * w + x) * 4;
        refraction.data[i] = Math.round(128 + 127 * nx * slope);
        refraction.data[i + 1] = Math.round(128 + 127 * ny * slope);
        refraction.data[i + 2] = 128;
        refraction.data[i + 3] = 255;
        const facing = nx * lx + ny * ly;
        const edge = inside <= 0 ? 0 : Math.min(1, inside / (1.2 * res));
        const glow = (Math.max(0, facing) * 0.95 + Math.max(0, -facing) * 0.35) * t * t * t * edge;
        shine.data[i] = 255;
        shine.data[i + 1] = 255;
        shine.data[i + 2] = 255;
        shine.data[i + 3] = Math.round(255 * Math.min(1, glow));
        const dim = (Math.max(0, -facing) * 0.75 + 0.25) * t * t * edge;
        shade.data[i + 3] = Math.round(255 * Math.min(1, dim));
      }
    }
    ctx.putImageData(refraction, 0, 0);
    const refractionUrl = canvas.toDataURL();
    ctx.putImageData(shine, 0, 0);
    const shineUrl = canvas.toDataURL();
    ctx.putImageData(shade, 0, 0);
    const shadeUrl = canvas.toDataURL();
    const maps = { refractionUrl, shineUrl, shadeUrl };
    MAPS.set(key, maps);
    return maps;
  };

  const supportsLiquid = () => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
    const agent = navigator.userAgent;
    const safari = /Safari/.test(agent) && !/Chrome|Chromium|Edg/.test(agent);
    if (safari || /Firefox/.test(agent)) return false;
    return window.CSS?.supports?.('backdrop-filter', 'url(#a)') ?? false;
  };

  const compile = (gl, type, source) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
    return null;
  };

  const poseOf = (state, s) => {
    const size = s.tile;
    const enter = clamp(state.e, 0, 1);
    const swing = ease((enter - 0.18) / 0.82);
    const hover = state.h;
    const lift = s.hover === 'lift' ? hover : 0;
    const clear = s.plate === 'none';
    let liftY = 0;
    let glassScale = 1;
    if (!clear && s.hover === 'lift') liftY = -0.08 * size * hover;
    if (!clear && s.hover === 'float') liftY = -0.14 * size * hover;
    if (s.hover === 'press') {
      liftY = clear ? 0 : -0.03 * size * hover;
      glassScale = 1 - 0.08 * state.p;
    }
    const settle = clear ? 1 : 0.92 + 0.08 * ease(enter);
    const glyphRise = (1 - ease((enter - 0.25) / 0.75)) * 0.1 * size;
    const shift = [-state.x * s.parallax * 0.07 * size, -state.y * s.parallax * 0.07 * size];
    let angle = 0;
    let offset = [0, 0];
    let grow = 1;
    if (s.plate === 'tilt') {
      angle = (s.tilt + 10 * lift) * swing;
      offset = [-0.08 * size * lift, -0.08 * size * lift];
    } else if (s.plate === 'offset') {
      const reach = s.spread * (0.26 + 0.08 * lift) * size * swing;
      offset = [reach, -reach];
    } else if (s.plate === 'circle') {
      const reach = (s.spread * (0.24 + 0.06 * lift) + 0.06 * lift) * size * swing;
      offset = [reach, -reach];
      grow = 1 + 0.08 * lift;
    }
    const light = [-0.55 + state.x * 0.35, -0.83 + state.y * 0.35];
    const length = Math.hypot(light[0], light[1]) || 1;
    return {
      liftY,
      glassScale: clear ? 1 : glassScale * settle,
      domScale: clear ? 1 : glassScale * settle,
      glassAlpha: fade(0, 0.55, enter),
      plateAlpha: fade(0, 0.35, enter),
      faceY: (clear ? -0.05 * size * hover : liftY) + glyphRise,
      faceScale: glassScale,
      faceAlpha: fade(0.3, 0.85, enter),
      plateScale: (s.hover === 'press' ? 1 - 0.08 * state.p : 1) * grow,
      shift,
      angle,
      offset,
      bend: 1 + 1.2 * (1 - ease(enter)),
      glow: 1 + (clear ? 0.6 : 0.25) * hover,
      light: [light[0] / length, light[1] / length]
    };
  };

  class GlassIcons {
    constructor(target, options = {}) {
      this.container = typeof target === 'string' ? document.querySelector(target) : target;
      if (!this.container) return;

      this.filterId = `glass-icons-${++instanceCounter}`;
      this.options = {
        items: [],
        size: 82,
        gap: 66,
        columns: 4,
        layout: 'grid',
        marquee: false,
        marqueeDuration: 34,
        staggerModulo: 0,
        observeTarget: null,
        roundness: 0.6,
        refraction: 0.8,
        bevel: 0.6,
        dispersion: 0,
        frost: 0.2,
        shine: 0.85,
        tint: '#dfdfdf',
        tintOpacity: 0.2,
        iconColor: null,
        plate: 'tilt',
        tilt: 30,
        spread: 0.5,
        hover: 'press',
        parallax: 1,
        labels: 'hover',
        intro: true,
        theme: 'auto',
        className: '',
        ...options
      };

      this._cleanups = [];
      this._children = [];
      this._states = [];
      this._plateEls = [];
      this._glassEls = [];
      this._faceEls = [];
      this._itemEls = [];
      this._raf = 0;
      this._last = 0;
      this._entered = false;
      this._alive = true;

      if (this.options.marquee && this.options.items.length > 0) {
        this._initMarquee();
        return;
      }

      this._build();
      this._initEngine();
    }

    _initMarquee() {
      const o = this.options;
      const baseItems = o.items;
      const minItems = Math.max(baseItems.length, 16);
      const repeats = Math.ceil(minItems / baseItems.length);
      const groupItems = [];
      for (let r = 0; r < repeats; r++) {
        groupItems.push(...baseItems);
      }

      const marquee = document.createElement('div');
      marquee.className = ['glass-icons-marquee', o.className].filter(Boolean).join(' ');
      marquee.style.setProperty('--glass-icons-size', `${Math.max(24, Math.round(o.size))}px`);
      marquee.style.setProperty('--glass-icons-gap', `${Math.max(8, Math.round(o.gap))}px`);
      marquee.style.setProperty('--glass-icons-duration', `${Number(o.marqueeDuration) || 34}s`);

      const track = document.createElement('div');
      track.className = 'glass-icons-track';

      const groupA = document.createElement('div');
      groupA.className = 'glass-icons-group';

      const groupB = document.createElement('div');
      groupB.className = 'glass-icons-group';
      groupB.setAttribute('aria-hidden', 'true');

      track.appendChild(groupA);
      track.appendChild(groupB);
      marquee.appendChild(track);
      this.container.innerHTML = '';
      this.container.appendChild(marquee);

      const childBase = {
        ...o,
        items: groupItems,
        layout: 'row',
        marquee: false,
        staggerModulo: baseItems.length,
        observeTarget: marquee,
        className: ''
      };

      const instA = new GlassIcons(groupA, childBase);
      const instB = new GlassIcons(groupB, childBase);

      groupB.querySelectorAll('[data-glass-icon]').forEach(btn => {
        btn.tabIndex = -1;
      });

      this._children.push(instA, instB);
    }

    _resolveTheme() {
      if (this.options.theme === 'light' || this.options.theme === 'dark') {
        return this.options.theme;
      }
      return document.body.classList.contains('light-mode') ? 'light' : 'dark';
    }

    _computeSettings() {
      const o = this.options;
      const tile = Math.max(24, Math.round(o.size));
      const radius = Math.round((tile / 2) * clamp(o.roundness, 0, 1));
      const edge = Math.max(2, Math.round(tile * 0.26 * clamp(o.bevel, 0, 1)));
      const plateMode = PLATES.includes(o.plate) ? o.plate : 'tilt';
      const hoverMode = HOVERS.includes(o.hover) ? o.hover : 'lift';
      const labelMode = LABELS.includes(o.labels) ? o.labels : 'hover';
      const themeMode = this._resolveTheme();
      const ink = o.iconColor || (themeMode === 'light' && plateMode === 'none' ? '#27272a' : '#ffffff');
      const colors = o.items.map(item => GRADIENTS[item.color] || item.color || GRADIENTS.blue);
      const resolvedTint = o.tint === 'auto' ? (themeMode === 'light' ? '#f8fafc' : '#131722') : o.tint;
      const resolvedTintOpacity =
        o.tintOpacity === 'auto'
          ? themeMode === 'light'
            ? 0.56
            : 0.48
          : clamp(o.tintOpacity, 0, 1);

      return {
        items: o.items,
        count: o.items.length,
        tile,
        gap: Math.max(8, Math.round(o.gap)),
        columns: Math.max(1, Math.round(o.columns)),
        radius,
        edge,
        strength: tile * 0.3 * clamp(o.refraction, 0, 1.5),
        split: tile * 0.07 * clamp(o.dispersion, 0, 1) * clamp(o.refraction, 0, 1.5),
        soft: 1 + clamp(o.frost, 0, 1) * tile * 0.15,
        frost: clamp(o.frost, 0, 1),
        shine: clamp(o.shine, 0, 1),
        shade: themeMode === 'light' ? 0.22 : 0.35,
        tint: resolvedTint,
        tintOpacity: resolvedTintOpacity,
        plate: plateMode,
        hover: hoverMode,
        labels: labelMode,
        tilt: o.tilt,
        spread: clamp(o.spread, 0, 1),
        parallax: clamp(o.parallax, 0, 1),
        intro: Boolean(o.intro),
        themeMode,
        ink,
        colors,
        colorKey: colors.join('|')
      };
    }

    _build() {
      const s = (this._settings = this._computeSettings());
      const maps = buildMaps(s.tile, s.radius, s.edge);
      const liquid = supportsLiquid();

      const root = document.createElement('div');
      root.className = [
        'glass-icons',
        this.options.layout === 'row' ? 'glass-icons--row' : '',
        `glass-icons--labels-${s.labels}`,
        s.className
      ]
        .filter(Boolean)
        .join(' ');
      root.setAttribute('data-glass-icons-root', 'true');

      this._applyThemeVars(root, s);

      // SVG displacement definitions for CSS/Liquid fallback
      const svgNS = 'http://www.w3.org/2000/svg';
      const defsSvg = document.createElementNS(svgNS, 'svg');
      defsSvg.setAttribute('class', 'glass-icons-defs');
      defsSvg.setAttribute('aria-hidden', 'true');
      const defs = document.createElementNS(svgNS, 'defs');
      const filter = document.createElementNS(svgNS, 'filter');
      filter.setAttribute('id', this.filterId);
      filter.setAttribute('color-interpolation-filters', 'sRGB');
      if (maps) {
        const feImg = document.createElementNS(svgNS, 'feImage');
        feImg.setAttribute('href', maps.refractionUrl);
        feImg.setAttribute('result', 'map');
        const feDisp = document.createElementNS(svgNS, 'feDisplacementMap');
        feDisp.setAttribute('in', 'SourceGraphic');
        feDisp.setAttribute('in2', 'map');
        feDisp.setAttribute('scale', String(Math.round(s.strength * 0.4)));
        feDisp.setAttribute('xChannelSelector', 'R');
        feDisp.setAttribute('yChannelSelector', 'G');
        filter.appendChild(feImg);
        filter.appendChild(feDisp);
      }
      defs.appendChild(filter);
      defsSvg.appendChild(defs);
      root.appendChild(defsSvg);

      // WebGL2 Canvas
      const canvas = document.createElement('canvas');
      canvas.className = 'glass-icons-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      root.appendChild(canvas);

      this.root = root;
      this.canvas = canvas;
      this._plateEls = [];
      this._glassEls = [];
      this._faceEls = [];
      this._itemEls = [];

      s.items.forEach((item, index) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `glass-icon ${item.customClass || ''}`.trim();
        btn.setAttribute('data-glass-icon', 'true');
        btn.setAttribute('aria-label', item.label || '');

        const plate = document.createElement('span');
        plate.className = `glass-icon-plate glass-icon-plate--${s.plate}`;
        plate.style.background = s.colors[index];
        plate.setAttribute('aria-hidden', 'true');

        const glass = document.createElement('span');
        glass.className = 'glass-icon-glass';
        glass.setAttribute('aria-hidden', 'true');
        glass.style.backgroundColor = s.tint;
        glass.style.setProperty('--glass-icon-frost', `${(s.frost * 14).toFixed(1)}px`);
        if (liquid && s.plate === 'none') {
          glass.style.backdropFilter = `url(#${this.filterId}) blur(${(s.frost * 10).toFixed(1)}px)`;
          glass.style.webkitBackdropFilter = glass.style.backdropFilter;
        }
        if (maps) {
          const shadeImg = document.createElement('img');
          shadeImg.className = 'glass-icon-shade';
          shadeImg.src = maps.shadeUrl;
          shadeImg.alt = '';
          shadeImg.draggable = false;

          const shineImg = document.createElement('img');
          shineImg.className = 'glass-icon-shine';
          shineImg.src = maps.shineUrl;
          shineImg.alt = '';
          shineImg.draggable = false;
          shineImg.style.opacity = String(s.shine);

          glass.appendChild(shadeImg);
          glass.appendChild(shineImg);
        }

        const face = document.createElement('span');
        face.className = 'glass-icon-face';
        const glyph = document.createElement('span');
        glyph.className = 'glass-icon-glyph';
        glyph.innerHTML = item.icon || '';
        face.appendChild(glyph);

        const labelEl = document.createElement('span');
        labelEl.className = 'glass-icon-label';
        labelEl.textContent = item.label || '';

        btn.appendChild(plate);
        btn.appendChild(glass);
        btn.appendChild(face);
        if (item.label && s.labels !== 'none') {
          btn.appendChild(labelEl);
        }

        if (typeof item.onClick === 'function') {
          btn.addEventListener('click', () => item.onClick(item, index));
        }

        root.appendChild(btn);
        this._plateEls.push(plate);
        this._glassEls.push(glass);
        this._faceEls.push(face);
        this._itemEls.push(btn);
      });

      this.container.innerHTML = '';
      this.container.appendChild(root);
    }

    _applyThemeVars(root, s) {
      const themeTokens = THEMES[s.themeMode] || THEMES.dark;
      Object.entries(themeTokens).forEach(([k, v]) => root.style.setProperty(k, v));
      root.style.setProperty('--glass-icons-size', `${s.tile}px`);
      root.style.setProperty('--glass-icons-gap', `${s.gap}px`);
      root.style.setProperty('--glass-icons-columns', String(s.columns));
      root.style.setProperty('--glass-icons-radius', `${s.radius}px`);
      root.style.setProperty('--glass-icons-ink', s.ink);
    }

    _initEngine() {
      const root = this.root;
      const canvas = this.canvas;
      if (!root || !canvas) return;

      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      const states = this._states;
      const layout = { width: 1, height: 1, margin: 0, dpr: 1, centers: [] };
      const paint = document.createElement('canvas');
      const paintContext = paint.getContext('2d');

      let gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
      let program = null;
      let buffer = null;
      let texture = null;
      let vertex = null;
      let fragment = null;
      const uniforms = {};
      let gradientKey = '';
      let gradients = [];
      let tintKey = '';
      let tintColor = [1, 1, 1];

      if (gl) {
        vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
        fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
        program = gl.createProgram();
        if (vertex && fragment && program) {
          gl.attachShader(program, vertex);
          gl.attachShader(program, fragment);
          gl.linkProgram(program);
        }
        if (!program || !vertex || !fragment || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
          gl = null;
        } else {
          gl.useProgram(program);
          buffer = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
          const corner = gl.getAttribLocation(program, 'aCorner');
          gl.enableVertexAttribArray(corner);
          gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
          for (const name of UNIFORMS) uniforms[name] = gl.getUniformLocation(program, name);
          texture = gl.createTexture();
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.uniform1i(uniforms.uGradients, 0);
          gl.enable(gl.BLEND);
          gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        }
      }

      const hasGpu = Boolean(gl);
      if (hasGpu) {
        root.classList.add('glass-icons--gpu');
      }

      const stateOf = index => {
        while (states.length <= index) {
          const start = this._settings.intro && !reduce ? 0 : 1;
          states.push({
            h: 0,
            hv: 0,
            ht: 0,
            p: 0,
            pv: 0,
            pt: 0,
            x: 0,
            xv: 0,
            xt: 0,
            y: 0,
            yv: 0,
            yt: 0,
            e: start,
            ev: 0,
            et: start,
            at: 0
          });
        }
        return states[index];
      };

      const refreshTextures = () => {
        const s = this._settings;
        if (paintContext && s.tint !== tintKey) {
          tintKey = s.tint;
          paint.width = 1;
          paint.height = 1;
          paintContext.fillStyle = '#ffffff';
          paintContext.fillStyle = String(s.tint);
          paintContext.fillRect(0, 0, 1, 1);
          const [r, g, b] = paintContext.getImageData(0, 0, 1, 1).data;
          tintColor = [r / 255, g / 255, b / 255];
        }
        if (!gl || !paintContext || s.colorKey === gradientKey) return;
        gradientKey = s.colorKey;
        gradients = s.colors.map(parseGradient);
        paint.width = 256;
        paint.height = Math.max(1, gradients.length);
        gradients.forEach((gradient, row) => {
          const fill = paintContext.createLinearGradient(0, 0, 256, 0);
          gradient.stops.forEach(([at, color]) => {
            try {
              fill.addColorStop(clamp(at, 0, 1), color);
            } catch {
              fill.addColorStop(clamp(at, 0, 1), '#ffffff');
            }
          });
          paintContext.fillStyle = fill;
          paintContext.fillRect(0, row, 256, 1);
        });
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paint);
      };

      const measure = () => {
        const s = this._settings;
        const margin = Math.ceil(s.tile * 0.7);
        layout.margin = margin;
        layout.width = Math.max(1, root.clientWidth + margin * 2);
        layout.height = Math.max(1, root.clientHeight + margin * 2);
        layout.dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.style.left = `${-margin}px`;
        canvas.style.top = `${-margin}px`;
        canvas.style.width = `${layout.width}px`;
        canvas.style.height = `${layout.height}px`;
        const width = Math.round(layout.width * layout.dpr);
        const height = Math.round(layout.height * layout.dpr);
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
        layout.centers = this._itemEls.map(icon => [
          icon.offsetLeft + icon.offsetWidth / 2 + margin,
          icon.offsetTop + icon.offsetHeight / 2 + margin
        ]);
      };

      const applyDom = () => {
        const s = this._settings;
        for (let i = 0; i < s.count; i++) {
          const pose = poseOf(stateOf(i), s);
          const glass = this._glassEls[i];
          if (glass) {
            glass.style.transform = `translate3d(0, ${pose.liftY.toFixed(2)}px, 0) scale(${pose.domScale.toFixed(4)})`;
            glass.style.opacity = hasGpu ? '0' : pose.glassAlpha.toFixed(3);
          }
          const face = this._faceEls[i];
          if (face) {
            face.style.transform = `translate3d(0, ${pose.faceY.toFixed(2)}px, 0) scale(${pose.faceScale.toFixed(4)})`;
            face.style.opacity = pose.faceAlpha.toFixed(3);
          }
          const plate = this._plateEls[i];
          if (plate) {
            if (hasGpu) {
              plate.style.opacity = '0';
            } else {
              const tx = (pose.shift[0] + pose.offset[0]).toFixed(2);
              const ty = (pose.shift[1] + pose.offset[1]).toFixed(2);
              plate.style.transformOrigin = s.plate === 'tilt' ? '100% 100%' : '50% 50%';
              plate.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${pose.angle.toFixed(2)}deg) scale(${pose.plateScale.toFixed(4)})`;
              plate.style.opacity = pose.plateAlpha.toFixed(3);
            }
          }
        }
      };

      const draw = () => {
        if (!gl || gl.isContextLost()) return;
        const s = this._settings;
        refreshTextures();
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(program);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);

        const extent = s.tile * 0.5 + layout.margin;
        const plateCode = PLATE_CODES[s.plate] ?? 1;
        const origin = s.plate === 'tilt' ? [s.tile * 0.5, s.tile * 0.5] : [0, 0];
        const disc = s.tile * 0.48;

        gl.uniform2f(uniforms.uCanvas, layout.width, layout.height);
        gl.uniform1f(uniforms.uExtent, extent);
        gl.uniform1f(uniforms.uSize, s.tile);
        gl.uniform1f(uniforms.uRadius, s.radius);
        gl.uniform1f(uniforms.uBevel, s.edge);
        gl.uniform1f(uniforms.uSoft, s.soft);
        gl.uniform1f(uniforms.uShade, s.shade);
        gl.uniform4f(uniforms.uTint, tintColor[0], tintColor[1], tintColor[2], s.tintOpacity);
        gl.uniform1i(uniforms.uPlate, plateCode);
        gl.uniform2f(uniforms.uOrigin, origin[0], origin[1]);
        gl.uniform1f(uniforms.uDisc, disc);
        gl.uniform1f(uniforms.uPixel, 1 / Math.max(1, layout.dpr));

        for (let i = 0; i < s.count; i++) {
          const center = layout.centers[i];
          if (!center) continue;
          const pose = poseOf(stateOf(i), s);
          const rad = (pose.angle * Math.PI) / 180;
          const c = Math.cos(rad);
          const sn = Math.sin(rad);
          const grad = gradients[i] || { angle: 135 };
          const gradRad = (grad.angle * Math.PI) / 180;
          const dx = Math.sin(gradRad);
          const dy = -Math.cos(gradRad);
          const span = s.tile * (Math.abs(dx) + Math.abs(dy)) || s.tile;

          gl.uniform2f(uniforms.uCenter, center[0], center[1]);
          gl.uniform1f(uniforms.uStrength, s.strength * pose.bend);
          gl.uniform1f(uniforms.uSplit, s.split * pose.bend);
          gl.uniform1f(uniforms.uShine, s.shine * pose.glow);
          gl.uniform2f(uniforms.uLight, pose.light[0], pose.light[1]);
          gl.uniformMatrix2fv(uniforms.uTurn, false, [c, -sn, sn, c]);
          gl.uniform2f(uniforms.uShift, pose.shift[0], pose.shift[1]);
          gl.uniform2f(uniforms.uOffset, pose.offset[0], pose.offset[1]);
          gl.uniform1f(uniforms.uScale, pose.plateScale);
          gl.uniform1f(uniforms.uRow, (i + 0.5) / Math.max(1, gradients.length));
          gl.uniform2f(uniforms.uDirection, dx, dy);
          gl.uniform1f(uniforms.uSpan, span);
          gl.uniform2f(uniforms.uLift, 0, pose.liftY);
          gl.uniform1f(uniforms.uGlassScale, pose.glassScale);
          gl.uniform1f(uniforms.uGlassAlpha, pose.glassAlpha);
          gl.uniform1f(uniforms.uPlateAlpha, pose.plateAlpha);

          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
      };

      const step = now => {
        if (!this._alive) return;
        this._raf = 0;
        const dt = Math.min(0.05, (now - this._last) / 1000 || 0);
        this._last = now;
        const s = this._settings;
        const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
        const h = dt / steps;
        let moving = false;

        for (let i = 0; i < s.count; i++) {
          const st = stateOf(i);
          if (st.et > st.e && now >= st.at) {
            for (let k = 0; k < steps; k++) {
              [st.e, st.ev] = drive(st.e, st.ev, st.et, 60, 15.5, h);
            }
          } else if (st.et > st.e && now < st.at) {
            moving = true;
          }

          for (let k = 0; k < steps; k++) {
            [st.h, st.hv] = drive(st.h, st.hv, st.ht, 170, 24, h);
            [st.p, st.pv] = drive(st.p, st.pv, st.pt, 420, 40, h);
            [st.x, st.xv] = drive(st.x, st.xv, st.xt, 90, 19, h);
            [st.y, st.yv] = drive(st.y, st.yv, st.yt, 90, 19, h);
          }

          const settled =
            Math.abs(st.ht - st.h) < 0.001 &&
            Math.abs(st.hv) < 0.002 &&
            Math.abs(st.pt - st.p) < 0.001 &&
            Math.abs(st.pv) < 0.002 &&
            Math.abs(st.xt - st.x) < 0.001 &&
            Math.abs(st.xv) < 0.002 &&
            Math.abs(st.yt - st.y) < 0.001 &&
            Math.abs(st.yv) < 0.002 &&
            Math.abs(st.et - st.e) < 0.001 &&
            Math.abs(st.ev) < 0.002;

          if (!settled) {
            moving = true;
          } else {
            st.h = st.ht;
            st.hv = 0;
            st.p = st.pt;
            st.pv = 0;
            st.x = st.xt;
            st.xv = 0;
            st.y = st.yt;
            st.yv = 0;
            if (now >= st.at) {
              st.e = st.et;
              st.ev = 0;
            }
          }
        }

        applyDom();
        draw();

        if (moving) {
          this._raf = requestAnimationFrame(step);
        }
      };

      const wake = () => {
        if (!this._alive || this._raf) return;
        this._last = performance.now();
        this._raf = requestAnimationFrame(step);
      };

      const triggerIntro = () => {
        if (this._entered) return;
        this._entered = true;
        const base = performance.now();
        const s = this._settings;
        const modulo = this.options.staggerModulo > 0 ? this.options.staggerModulo : 0;
        for (let i = 0; i < s.count; i++) {
          const st = stateOf(i);
          if (s.intro && !reduce) {
            const slot = modulo ? i % modulo : i;
            st.et = 1;
            st.at = base + slot * STAGGER * 1000;
          } else {
            st.e = 1;
            st.et = 1;
          }
        }
        wake();
      };

      // Wire pointer interactions for each item
      this._itemEls.forEach((btn, idx) => {
        const onEnter = () => {
          const st = stateOf(idx);
          st.ht = 1;
          wake();
        };
        const onMove = e => {
          const rect = btn.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const st = stateOf(idx);
          st.xt = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
          st.yt = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
          st.ht = 1;
          wake();
        };
        const onLeave = () => {
          const st = stateOf(idx);
          st.ht = 0;
          st.pt = 0;
          st.xt = 0;
          st.yt = 0;
          wake();
        };
        const onDown = () => {
          const st = stateOf(idx);
          st.pt = 1;
          st.ht = 1;
          wake();
        };
        const onUp = () => {
          const st = stateOf(idx);
          st.pt = 0;
          wake();
        };

        btn.addEventListener('pointerenter', onEnter);
        btn.addEventListener('pointermove', onMove);
        btn.addEventListener('pointerleave', onLeave);
        btn.addEventListener('pointerdown', onDown);
        btn.addEventListener('pointerup', onUp);
        btn.addEventListener('pointercancel', onUp);

        this._cleanups.push(() => {
          btn.removeEventListener('pointerenter', onEnter);
          btn.removeEventListener('pointermove', onMove);
          btn.removeEventListener('pointerleave', onLeave);
          btn.removeEventListener('pointerdown', onDown);
          btn.removeEventListener('pointerup', onUp);
          btn.removeEventListener('pointercancel', onUp);
        });
      });

      const resizeObserver = new ResizeObserver(() => {
        measure();
        applyDom();
        draw();
      });
      resizeObserver.observe(root);
      this._cleanups.push(() => resizeObserver.disconnect());

      if (typeof IntersectionObserver !== 'undefined') {
        const io = new IntersectionObserver(
          entries => {
            if (entries.some(entry => entry.isIntersecting)) {
              triggerIntro();
              io.disconnect();
            }
          },
          { threshold: 0.12 }
        );
        io.observe(this.options.observeTarget || root);
        this._cleanups.push(() => io.disconnect());
      } else {
        triggerIntro();
      }

      if (this.options.theme === 'auto') {
        const mo = new MutationObserver(() => {
          this._settings = this._computeSettings();
          this._applyThemeVars(root, this._settings);
          draw();
        });
        mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        this._cleanups.push(() => mo.disconnect());
      }

      const onResize = () => {
        measure();
        draw();
      };
      window.addEventListener('resize', onResize, { passive: true });
      this._cleanups.push(() => window.removeEventListener('resize', onResize));

      this._cleanups.push(() => {
        this._alive = false;
        if (this._raf) cancelAnimationFrame(this._raf);
        if (gl) {
          if (texture) gl.deleteTexture(texture);
          if (buffer) gl.deleteBuffer(buffer);
          if (program) gl.deleteProgram(program);
          if (vertex) gl.deleteShader(vertex);
          if (fragment) gl.deleteShader(fragment);
        }
      });

      measure();
      refreshTextures();
      applyDom();
      draw();
    }

    destroy() {
      this._children.forEach(child => child.destroy());
      this._children = [];
      this._cleanups.forEach(fn => fn());
      this._cleanups = [];
      if (this.container) this.container.innerHTML = '';
    }
  }

  global.GlassIcons = GlassIcons;
})(window);
