// Everything made of metal and glass. The materials are Three.js's physical one with its color,
// roughness and glow rewritten here, so that a street can melt from powder to glass where the flame reaches.
import * as THREE from 'three';

const NOISE = /* glsl */`
  float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { return vn(p) * .55 + vn(p * 2.1 + 7.) * .3 + vn(p * 4.3 + 3.) * .15; }`;

/** A physical material with extra shader code. `color` runs after the base color, `rough` after roughness, `glow` after emission. */
function metal(params, { uniforms = {}, head = '', color = '', rough = '', bump = '', glow = '' }) {
  const m = new THREE.MeshPhysicalMaterial(params);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt;\n${NOISE}\n${head}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${color}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${rough}`)
      .replace('#include <clearcoat_normal_fragment_begin>', `#include <clearcoat_normal_fragment_begin>\n${bump}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${glow}`);
  };
  m.customProgramCacheKey = () => head + color + rough + bump + glow;
  return m;
}

const FIRE = /* glsl */`
  uniform vec3 uGlass; uniform vec2 uFrom; uniform float uFront, uHeat, uDim, uMark, uSpeckle, uBare;
  float melted() { return smoothstep(uFront, uFront - .22, distance(vAt.xz, uFrom) + (vn(vAt.xz * 9.) - .5) * .18); }`;

/** One street's glass. Its uniforms are the whole state of that street on screen. */
export function streetMaterial(glass, speckle, bare) {
  const u = {
    uGlass: { value: new THREE.Color(glass) }, uFrom: { value: new THREE.Vector2() }, uFront: { value: -1 }, uHeat: { value: 0 },
    uDim: { value: 0 }, uMark: { value: 0 }, uSpeckle: { value: speckle ? 1 : 0 }, uBare: { value: bare ? 1 : 0 },
  };
  const material = metal({ color: '#ffffff', roughness: .9, metalness: 0, clearcoat: 1, clearcoatRoughness: .06 }, {
    uniforms: u, head: FIRE,
    color: /* glsl */`
      float hot = melted() * (1. - uBare);
      float grain = h21(floor(vAt.xz * 150.));
      vec3 powder = mix(vec3(.36, .33, .33), mix(vec3(.5), uGlass, .45), .45) * (.7 + .5 * grain);
      vec3 copper = vec3(.25, .115, .075) * (.75 + .4 * fbm(vAt.xz * 5.));
      vec3 glass = uGlass * (.86 + .28 * fbm(vAt.xz * 3.));
      vec2 cell = floor(vAt.xz * 26.); vec2 at = fract(vAt.xz * 26.) - .5 - (vec2(h21(cell), h21(cell + 9.)) - .5) * .5;
      float fleck = uSpeckle * step(.52, h21(cell + 4.)) * smoothstep(.24, .16, length(at));
      glass = mix(glass, dot(uGlass, vec3(.3, .6, .1)) > .3 ? uGlass * .32 : mix(uGlass, vec3(1.), .72), fleck);
      vec3 seen = mix(mix(powder, copper, uBare), glass, hot);
      seen = mix(seen, vec3(dot(seen, vec3(.3, .6, .1))) * .3 + .03, uDim * .88);
      diffuseColor.rgb = seen;`,
    rough: 'roughnessFactor = mix(mix(.95, .5, uBare), .32, hot);',
    bump: /* glsl */`
      vec2 e = vec2(.02, 0.); float b0 = fbm(vAt.xz * 2.6);
      clearcoatNormal = normalize(clearcoatNormal + (viewMatrix * vec4((b0 - fbm((vAt.xz + e) * 2.6)), 0., (b0 - fbm((vAt.xz + e.yx) * 2.6)), 0.)).xyz * 1.1);`,
    glow: /* glsl */`
      float behind = uFront - distance(vAt.xz, uFrom);
      float ember = (1. - uBare) * uHeat * smoothstep(-.12, .05, behind) * exp(-max(behind, 0.) * .55);
      totalEmissiveRadiance += vec3(3.2, .85, .12) * ember * ember + vec3(1.1, .16, .02) * ember;
      totalEmissiveRadiance += (uGlass * .4 + .035) * uMark * (1. - uDim);`,
  });
  // Unmelted powder has no shine: the clear coat arrives with the glass.
  const compile = material.onBeforeCompile;
  material.onBeforeCompile = s => {
    compile(s);
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= hot * (1. - .7 * uDim);');
  };
  return { material, u };
}

/** Lettering: cut into the powder until the street is fired, enamel ink afterwards. */
export function letterMaterial(map, ink, u) {
  return new THREE.ShaderMaterial({
    uniforms: { ...u, uMap: { value: map }, uInk: { value: new THREE.Color(ink) } },
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vUv; varying vec3 vAt; void main() { vUv = uv; vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vUv; varying vec3 vAt; uniform sampler2D uMap; uniform vec3 uInk; ${NOISE} ${FIRE}
      void main() {
        float on = melted() * (1. - uBare);
        gl_FragColor = vec4(mix(vec3(.95, .88, .8), uInk, on), texture2D(uMap, vUv).a * mix(.6, 1., on) * (1. - .82 * uDim));
        #include <colorspace_fragment>
      }`,
  });
}

export const wire = () => metal({ color: '#e9b964', metalness: 1, roughness: .24 }, { rough: 'roughnessFactor *= .8 + .6 * fbm(vAt.xz * 30.);' });

export const plate = () => metal({ color: '#5b3a34', metalness: .85, roughness: .5 }, {
  color: 'diffuseColor.rgb *= .55 + .6 * fbm(vAt.xz * 2.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .1, .13), .35);',
  rough: 'roughnessFactor = .38 + .3 * fbm(vAt.xz * 6.);',
});

export const block = () => metal({ color: '#ffffff', metalness: .55, roughness: .4, vertexColors: true }, {
  color: 'diffuseColor.rgb *= .82 + .3 * fbm(vAt.xz * 1.7);',
  rough: 'roughnessFactor = .34 + .2 * fbm(vAt.xz * 8.);',
});

/** Clear blue glass over a bay engraved on a lathe: two sets of rings, crossing. */
export const water = time => metal({ color: '#0d5468', metalness: .55, roughness: .3, clearcoat: 1, clearcoatRoughness: .04 }, {
  uniforms: { uTime: time }, head: 'uniform float uTime;',
  color: /* glsl */`
    float r1 = length(vAt.xz - vec2(-22., 6.)), r2 = length(vAt.xz - vec2(-3., 24.));
    float soft = 1. / (1. + fwidth(r1) * 11.);
    float ripple = sin(r1 * 11. + sin(atan(vAt.z - 6., vAt.x + 22.) * 60.) * 1.3), cross_ = sin(r2 * 11. + sin(atan(vAt.z - 24., vAt.x + 3.) * 60.) * 1.3);
    float cut = (ripple + cross_) * .5 * soft;
    float glint = .5 + .5 * sin(r1 * 1.3 - r2 * .9 + uTime * .35);
    diffuseColor.rgb *= .95 + .75 * cut * (.6 + .5 * glint) + .12 * glint;`,
  rough: 'roughnessFactor = .3 - .1 * cut;',
});

// --- shapes ---------------------------------------------------------------

const toShape = rings => {
  const path = r => { const p = []; for (let i = 0; i < r.length; i += 2) p.push(new THREE.Vector2(r[i], -r[i + 1])); return p; };
  const s = new THREE.Shape(path(rings[0]));
  s.holes = rings.slice(1).map(r => new THREE.Path(path(r)));
  return s;
};

/** Flat pieces lying on the plate at height y. */
export function flat(pieces, y) {
  const g = new THREE.ShapeGeometry(pieces.map(toShape));
  return g.rotateX(-Math.PI / 2).translate(0, y, 0);
}

/** Pieces with walls, from the plate up to y. */
export function raised(pieces, y, bevel = 0) {
  const g = new THREE.ExtrudeGeometry(pieces.map(toShape), { depth: y - bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 1 });
  return g.rotateX(-Math.PI / 2);
}

/** Rounded wire along every ring: a low ridge three points wide. */
export function wires(ringLists, y, w = .017) {
  const at = [], normal = [], index = [];
  for (const rings of ringLists) for (const r of rings) {
    const n = r.length / 2, first = at.length / 3;
    for (let i = 0; i < n; i++) {
      const p = (i + n - 1) % n, q = (i + 1) % n;
      let ax = r[2 * i] - r[2 * p], az = r[2 * i + 1] - r[2 * p + 1], bx = r[2 * q] - r[2 * i], bz = r[2 * q + 1] - r[2 * i + 1];
      const la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1;
      let nx = -(az / la + bz / lb), nz = ax / la + bx / lb;
      const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      const miter = Math.min(2, 1 / Math.max(.3, l / 2));
      for (const [side, up] of [[-1, 0], [0, 1], [1, 0]]) {
        at.push(r[2 * i] + nx * w * side * miter, y + up * w * .9, r[2 * i + 1] + nz * w * side * miter);
        const t = side * .85; normal.push(nx * t, Math.sqrt(1 - t * t), nz * t);
      }
      const a = first + i * 3, b = first + q * 3;
      index.push(a, a + 1, b, b, a + 1, b + 1, a + 1, a + 2, b + 1, b + 1, a + 2, b + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setIndex(index);
  return g;
}

/** Name plates along a street, as one mesh sharing one texture. */
export function letters(spots, w, h, y) {
  const at = [], uv = [], index = [];
  spots.forEach(([x, z, a], i) => {
    const c = Math.cos(a), s = Math.sin(a);
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const dx = (u - .5) * w, dz = (.5 - v) * h;
      at.push(x + dx * c - dz * s, y, z + dx * s + dz * c); uv.push(u, v);
    }
    index.push(4 * i, 4 * i + 1, 4 * i + 2, 4 * i, 4 * i + 2, 4 * i + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

export function letterTexture(text) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), font = '800 52px "Overpass Variable"';
  x.font = font;
  c.width = Math.ceil(x.measureText(text).width) + 12; c.height = 56;
  x.font = font; x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; x.fillText(text, 6, 47);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return { texture: t, aspect: c.width / c.height };
}

/** The room the metal reflects: soft boxes in a pale studio. */
export function studio(renderer) {
  const room = new THREE.Scene(), box = new THREE.BoxGeometry();
  const add = (color, power, size, at) => {
    const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.scale.set(...size); m.position.set(...at); m.lookAt(0, 0, 0); room.add(m);
  };
  room.background = new THREE.Color('#4d5759');
  add('#fff4e2', 7, [9, 4, .1], [2, 9, -12]);
  add('#dff0ff', 4, [3, 9, .1], [-14, 6, -3]);
  add('#ffffff', 5, [12, .7, .1], [6, 13, 1]);
  add('#ffd9b8', 2.5, [4, 6, .1], [13, 4, 7]);
  add('#e6eef2', 1.7, [16, 5, .1], [-9, 4, 15]);
  add('#20181a', 1, [30, 30, .1], [0, -9, 0]);
  const gen = new THREE.PMREMGenerator(renderer), env = gen.fromScene(room, .03).texture;
  gen.dispose();
  return env;
}
