import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { block, flat, letterMaterial, letters, letterTexture, plate, raised, streetMaterial, studio, water, wire, wires } from './enamel.js';
import { streetAt, unpack } from './geo.js';
import { KINDS, NAMES, NOW, about, tally } from './names.js';
import { ping, setSound, tap, wake } from './sound.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = $('map');
const TOP = .06;

const [map] = await Promise.all([
  fetch('map.json').then(r => r.json()).then(unpack),
  document.fonts.load('800 52px "Overpass Variable"'),
]);

// --- scene ------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#c3d2cb');
scene.environment = studio(renderer);
scene.environmentIntensity = .62;
const camera = new THREE.PerspectiveCamera(30, 1, .5, 250);
const time = { value: 0 };

const sun = new THREE.DirectionalLight('#fff1dc', 2.3);
sun.position.set(-14, 26, -16);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -27, right: 27, top: 27, bottom: -27, near: 1, far: 80 });
sun.shadow.bias = -.0004; sun.shadow.normalBias = .02;
scene.add(sun);
const fill = new THREE.DirectionalLight('#cfe0ea', .9);
fill.position.set(-12, 7, 20);
scene.add(fill);
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;

const add = (geometry, material, cast, receive) => {
  const m = new THREE.Mesh(geometry, material);
  m.castShadow = !!cast; m.receiveShadow = !!receive; scene.add(m); return m;
};
const [hw, hh] = map.half;
const roundedRect = (w, h, r) => {
  const p = [];
  for (const [cx, cz, a] of [[w - r, h - r, 0], [r - w, h - r, 1], [r - w, r - h, 2], [w - r, r - h, 3]]) {
    for (let i = 0; i <= 10; i++) { const t = (a + i / 10) * Math.PI / 2; p.push(cx + r * Math.cos(t), cz + r * Math.sin(t)); }
  }
  return p;
};
const table = add(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, -1.2, 0), new THREE.ShadowMaterial({ color: '#25423a', opacity: .42 }), false, true);
table.renderOrder = -1;
add(raised([[roundedRect(hw, hh, 1.2)]], 1.2, .14).translate(0, -1.2, 0), plate(), true, true);
add(wires([[roundedRect(hw - .02, hh - .02, 1.18)]], 0, .11), wire(), true, true);
add(flat(map.water, .02), water(time), false, true);
add(wires(map.water, .02, .03), wire(), false, true);
add(raised(map.piers, .1), plate(), true, true);

// All buildings in one mesh, each with its own shade of metal.
{
  const parts = map.buildings.map(b => raised([b.rings], .05 + b.h * .52));
  const count = parts.reduce((n, g) => n + g.attributes.position.count, 0);
  const g = new THREE.BufferGeometry(), at = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 3);
  const c = new THREE.Color(); let o = 0;
  parts.forEach((p, i) => {
    at.set(p.attributes.position.array, o); nor.set(p.attributes.normal.array, o);
    const r = Math.abs(Math.sin(i * 91.7)) ** 1.3;
    c.set('#5b5868').lerp(new THREE.Color('#a89a98'), r * .8);
    for (let k = 0; k < p.attributes.position.array.length; k += 3) { col[o + k] = c.r; col[o + k + 1] = c.g; col[o + k + 2] = c.b; }
    o += p.attributes.position.array.length; p.dispose();
  });
  g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  add(g, block(), true, true);
}
add(wires(map.streets.flatMap(s => s.cells), TOP), wire(), false, true);

const streets = map.streets.map(s => {
  const info = about(s.name), kind = info && KINDS[info.kind];
  const { material, u } = streetMaterial(kind?.color ?? '#6d3a26', info && info.sure !== 'known', !info);
  add(flat(s.cells, TOP), material, false, true);
  if (s.labels.length) {
    const { texture, aspect } = letterTexture(s.text), h = .135;
    add(letters(s.labels, h * aspect, h, TOP + .004), letterMaterial(texture, kind?.ink ?? '#f3e4d4', u)).renderOrder = 2;
  }
  return { ...s, info, kind, u, on: false, reach: 0, year: info?.year ?? NOW };
});
const byName = new Map(streets.map((s, i) => [s.name, i]));
const fireable = streets.filter(s => s.info);

// --- flame and sparks ---------------------------------------------------------
const torch = new THREE.PointLight('#ff9238', 0, 5, 1.6);
scene.add(torch);
const flame = new THREE.Mesh(new THREE.PlaneGeometry(1, 2).translate(0, .8, 0), new THREE.ShaderMaterial({
  uniforms: { uTime: time, uOn: { value: 0 } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; vec4 c = modelViewMatrix * vec4(0., 0., 0., 1.); float s = -c.z * .024; gl_Position = projectionMatrix * (c + vec4(position.xy * s, 0., 0.)); }',
  fragmentShader: `varying vec2 vUv; uniform float uTime, uOn;
    void main() {
      vec2 p = vec2(vUv.x - .5, vUv.y);
      p.x += sin(p.y * 9. - uTime * 13.) * .05 * p.y + sin(p.y * 17. - uTime * 21.) * .02 * p.y;
      float w = .3 * pow(max(0., 1. - p.y), .7) * smoothstep(-.02, .22, p.y);
      float body = smoothstep(w, w * .35, abs(p.x)), core = smoothstep(w * .6, 0., abs(p.x)) * smoothstep(.62, .1, p.y);
      vec3 c = mix(vec3(1., .42, .05), vec3(1., .86, .45), core);
      c = mix(c, vec3(.25, .5, 1.), smoothstep(.2, .04, p.y) * .75);
      gl_FragColor = vec4(c * body, body * .75) * uOn;
    }`,
}));
flame.frustumCulled = false; flame.renderOrder = 10; scene.add(flame);

const SPARKS = 160, sparkAt = new Float32Array(SPARKS * 3).fill(-99), sparkV = new Float32Array(SPARKS * 3), sparkLife = new Float32Array(SPARKS);
const sparkG = new THREE.BufferGeometry();
sparkG.setAttribute('position', new THREE.BufferAttribute(sparkAt, 3)); sparkG.setAttribute('life', new THREE.BufferAttribute(sparkLife, 1));
const sparks = new THREE.Points(sparkG, new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'attribute float life; varying float vL; void main() { vL = life; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = life > 0. ? clamp(90. / -p.z, 2., 7.) : 0.; }',
  fragmentShader: 'varying float vL; void main() { gl_FragColor = vec4(vec3(1., .6, .2) * smoothstep(.5, .1, length(gl_PointCoord - .5)) * vL * 1.6, 1.); }',
}));
sparks.frustumCulled = false; scene.add(sparks);
let nextSpark = 0;
function spray(x, z, count) {
  if (calm.matches) return;
  for (let i = 0; i < count; i++) {
    const k = nextSpark++ % SPARKS, a = Math.random() * 6.283, v = .5 + Math.random() * 1.6;
    sparkAt.set([x, TOP, z], k * 3); sparkV.set([Math.cos(a) * v, 1.5 + Math.random() * 2.4, Math.sin(a) * v], k * 3); sparkLife[k] = .7 + Math.random() * .3;
  }
}

// --- state --------------------------------------------------------------------
const KEY = 'street-names-seattle';
let fired = new Set(), year = NOW, filter = null, picked = null, sound = true, finished = false;
try {
  const saved = JSON.parse(localStorage.getItem(KEY));
  if (Array.isArray(saved?.fired)) fired = new Set(saved.fired.filter(k => about(k) && byName.has(k)));
  if (saved?.sound === false) sound = false;
  finished = fired.size === fireable.length;
} catch { /* a blocked or damaged store just means a fresh map */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ fired: [...fired], sound })); } catch { /* private mode */ } };

/** Brings every street in line with the state. Streets that light up melt outward from `from`, or from their middle. */
function sync(from, instant) {
  let rung = 0;
  for (const s of streets) {
    const want = fired.has(s.name) && s.year <= year;
    if (want !== s.on) {
      s.on = want;
      if (want) {
        const [x, z] = from ?? s.labels[0] ?? s.lines[0];
        s.u.uFrom.value.set(x, z);
        s.reach = Math.max(...[[0, 1], [2, 1], [0, 3], [2, 3]].map(([a, b]) => Math.hypot(s.box[a] - x, s.box[b] - z))) + .6;
        s.u.uFront.value = instant || calm.matches ? s.reach : 0;
        s.u.uHeat.value = instant || calm.matches ? 0 : 1;
        if (!instant && rung++ < 5) { ping(s.length, x / hw, 1 / Math.sqrt(rung)); spray(x, z, from ? 16 : 5); }
      }
    }
    s.dim = filter && !matches(s, filter) ? 1 : 0;
  }
  $('progress').textContent = `${fired.size} of ${fireable.length} fired`;
  for (const b of document.querySelectorAll('.names button')) b.classList.toggle('lit', fired.has(b.dataset.name));
  $('fire-all').disabled = false;
}
function matches(s, f) {
  if (f === 'woman') return !!s.info?.woman;
  if (f === 'unsure') return !!s.info && s.info.sure !== 'known';
  return f === 'bare' ? !s.info : s.info?.kind === f;
}

function fire(s, x, z) {
  if (!s.info || fired.has(s.name)) return false;
  fired.add(s.name);
  if (s.year > year) setYear(NOW);
  sync(x === undefined ? undefined : [x, z]);
  save();
  if (fired.size === fireable.length && !finished) { finished = true; setTimeout(finale, 1600); }
  return true;
}

// --- signs ----------------------------------------------------------------------
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids.filter(k => k != null)); return e; };
const SURE = { likely: 'Likely, not proven. No record states the reason.', disputed: 'Disputed or unclear. The sources offer more than one answer.' };

function openCard(color, on, ...kids) {
  const card = $('card');
  card.style.setProperty('--c', color); card.style.setProperty('--on', on);
  card.replaceChildren(el('div', { className: 'scroll' }, ...kids), el('button', { className: 'close', ariaLabel: 'Close', textContent: '×', onclick: closeCard }));
  card.hidden = false;
  $('legend').classList.remove('open'); $('names-toggle').ariaExpanded = 'false';
}
let opener;
function closeCard() {
  const inside = $('card').contains(document.activeElement);
  $('card').hidden = true; picked = null;
  if (inside) (opener?.isConnected && opener.offsetParent ? opener : canvas).focus();
}

function select(i, { fly = false, at, focus = false } = {}) {
  const s = streets[i], e = s.info;
  if (s.name !== picked && s.on) ping(s.length, 0, .6);
  if (!e) tap();
  fire(s, ...(at ?? []));
  picked = s.name;
  const kin = e?.family ? streets.filter(o => o !== s && o.info?.family === e.family) : [];
  openCard(s.kind?.color ?? '#74402b', s.kind?.ink ?? '#fff',
    el('header', {}, el('h2', { textContent: s.name }), el('p', { textContent: e?.year ? `Named in ${e.year}` : e && e.kind !== 'number' ? 'Year of naming not found' : e ? 'A number' : 'Bare copper' })),
    el('div', { className: 'body' },
      el('h3', { textContent: e ? e.kind === 'number' ? 'Honors nobody' : e.who : 'No source found yet' }),
      e?.life ? el('p', { className: 'life', textContent: e.life }) : null,
      el('p', { className: 'story', textContent: e?.story ?? 'This street may well honor someone. Until there is a source that says who, it stays unglazed.' }),
      SURE[e?.sure] ? el('p', { className: 'sure', textContent: SURE[e.sure] }) : null,
      e?.sources.length ? el('p', { className: 'sources' }, e.sources.length > 1 ? 'Sources: ' : 'Source: ',
        ...e.sources.flatMap(([t, u], k) => [k ? ', ' : '', el('a', { href: u, target: '_blank', rel: 'noopener', textContent: t })])) : null,
      kin.length ? el('div', { className: 'kin' }, 'Same family:', ...kin.map(o => el('button', { textContent: o.name, onclick: () => select(byName.get(o.name), { fly: true, focus: true }) }))) : null));
  if (focus) $('card').focus({ preventScroll: true });
  if (fly) flyTo(s);
}

function finale() {
  const t = tally(streets.map(s => s.name));
  picked = null;
  openCard('#232a33', '#fff',
    el('header', {}, el('h2', { textContent: 'Every name fired' }), el('p', { textContent: `${t.sourced} names with a source` })),
    el('div', { className: 'body' },
      el('p', { className: 'story', textContent: `${t.people} of these streets are named for people. ${t.women} of those honor a woman on her own. One name, Seattle, leads back to a Native person.` }),
      el('p', { className: 'story', textContent: `${t.unsure} origins are uncertain, and ${t.bare} streets are still bare copper, waiting for a source.` })));
}

let toastTimer;
function toast(text, undo) {
  $('toast').replaceChildren(text, ...(undo ? [el('button', { textContent: 'Undo', onclick: () => { undo(); $('toast').className = ''; } })] : []));
  $('toast').className = 'on';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').className = ''; }, 8000);
}
const touch = matchMedia('(pointer: coarse)').matches;

// The guide to the controls greets every visit, on the page for this kind of device.
const guide = $('guide');
function showDevice(d) {
  for (const x of guide.querySelectorAll('[data-for]')) x.hidden = x.dataset.for !== d;
  for (const x of guide.querySelectorAll('[data-device]')) x.ariaPressed = String(x.dataset.device === d);
  guide.querySelector('.scroll').scrollTop = 0;
}
function openGuide() { if (guide.open) return; showDevice(touch ? 'touch' : 'computer'); guide.showModal(); }
for (const b of guide.querySelectorAll('[data-device]')) b.onclick = () => showDevice(b.dataset.device);
$('guide-open').onclick = openGuide;
$('guide-close').onclick = () => guide.close();
guide.onclick = e => { if (e.target === guide) guide.close(); };
guide.onclose = () => canvas.focus({ preventScroll: true }); // so that the arrow keys work at once
addEventListener('pageshow', e => { if (e.persisted) openGuide(); }); // back to a page the browser kept alive

// legend
const groups = [...Object.entries(KINDS).map(([id, k]) => ({ id, ...k })), { id: 'bare', label: 'No source found yet', color: '#74402b' }];
for (const g of groups) {
  const list = streets.filter(s => matches(s, g.id)).map(s => s.name).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const ul = el('ul', { className: 'names', hidden: true }, ...list.map(name => {
    const b = el('button', { textContent: name, onclick: () => { opener = b; select(byName.get(name), { fly: true, focus: true }); } });
    b.dataset.name = name; return el('li', {}, b);
  }));
  ul.style.setProperty('--c', g.color);
  const swatch = el('i'); swatch.style.background = g.color;
  const b = el('button', { className: 'kind', ariaExpanded: 'false', onclick: () => setFilter(filter === g.id ? null : g.id) }, swatch, el('span', { textContent: g.label }), el('small', { textContent: list.length }));
  b.dataset.filter = g.id;
  $('kinds').append(b, ul);
}
function setFilter(f) {
  filter = f;
  for (const b of document.querySelectorAll('[data-filter]')) {
    const on = b.dataset.filter === f;
    if (b.classList.contains('kind')) { b.ariaExpanded = String(on); b.nextElementSibling.hidden = !on; } else b.ariaPressed = String(on);
  }
  sync();
}
for (const b of document.querySelectorAll('.chips button')) b.onclick = () => {
  const f = filter === b.dataset.filter ? null : b.dataset.filter;
  if (f) for (const s of streets) if (matches(s, f)) fire(s);
  setFilter(f);
};
$('names-toggle').onclick = () => { $('names-toggle').ariaExpanded = String($('legend').classList.toggle('open')); $('card').hidden = true; picked = null; };

// tools
$('fire-all').onclick = () => {
  if (year < NOW) setYear(NOW);
  // West to east, a few at a time, so it runs over the city like a wave.
  const left = fireable.filter(s => !fired.has(s.name)).sort((a, b) => (a.box[0] + a.box[2] - a.box[1] - a.box[3]) - (b.box[0] + b.box[2] - b.box[1] - b.box[3]));
  if (!left.length) return toast('Every street with a source is already fired.');
  clearInterval(wave);
  wave = setInterval(() => { const s = left.shift(); if (s) fire(s); else clearInterval(wave); }, calm.matches ? 0 : 55);
};
let wave;
$('reset').onclick = () => {
  const old = { fired: new Set(fired), year, filter, finished, at: camera.position.clone(), look: controls.target.clone() };
  clearInterval(wave); stopPlay(); closeCard();
  fired = new Set(); finished = false; setYear(NOW); setFilter(null); save(); home(true);
  toast('The map is back to powder.', () => {
    fired = old.fired; finished = old.finished; setYear(old.year); setFilter(old.filter); save(); glide(old.at, old.look);
  });
};
function showSound() { $('sound').ariaPressed = String(sound); $('sound').textContent = sound ? 'Sound on' : 'Sound off'; setSound(sound); }
$('sound').onclick = () => { sound = !sound; showSound(); save(); };

// timeline
function setYear(y) {
  year = y; $('year').value = y;
  const count = fireable.filter(s => NAMES[s.name] && (s.info.year ?? NOW) <= y).length;
  $('year-out').replaceChildren(el('b', { textContent: y === NOW ? 'Today' : y }), y === NOW ? 'all names' : `${count} names so far`);
  $('year').setAttribute('aria-valuetext', y === NOW ? 'Today' : `${y}, ${count} names`);
  sync();
}
function useTimeline() {
  if (fired.size === fireable.length) return;
  const old = new Set(fired);
  clearInterval(wave); finished = true;
  for (const s of fireable) fired.add(s.name);
  save();
  toast('All streets are fired for the timeline.', () => { stopPlay(); fired = old; finished = false; setYear(NOW); save(); });
}
let playing = 0;
function stopPlay() { playing = 0; $('play').textContent = 'Play the years'; }
$('year').oninput = () => { stopPlay(); const y = +$('year').value; if (fired.size < fireable.length) { year = y; useTimeline(); } setYear(y); };
$('play').onclick = () => {
  if (playing) return stopPlay();
  const from = year < NOW ? year : 1852;
  year = from; useTimeline(); setYear(Math.max(1853, from));
  playing = from; $('play').textContent = 'Pause';
};
$('years').onsubmit = e => e.preventDefault();

// --- camera ----------------------------------------------------------------------
const controls = new OrbitControls(camera, canvas);
Object.assign(controls, { enableDamping: true, dampingFactor: .09, minDistance: 5, maxDistance: 120, maxPolarAngle: 1.25, screenSpacePanning: false, zoomToCursor: true, zoomSpeed: 1.4 });
controls.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
controls.touches = { ONE: null, TWO: THREE.TOUCH.DOLLY_PAN };
controls.listenToKeyEvents(canvas);
controls.keyPanSpeed = 45; controls.keyRotateSpeed = 12;
const VIEW = new THREE.Vector3(-.42, 1.18, .72).normalize();
/** The closest view that fits the whole map into the part of the screen the panels leave free. */
function homeSpot() {
  const [l, r, b, t] = innerWidth > 1080 ? [-.6, 1.04, -1.1, 1.02] : innerWidth > 720 ? [-1.05, 1.05, -.9, .8] : [-1.12, 1.12, -.78, .62];
  const eye = camera.clone(), p = new THREE.Vector3(), look = new THREE.Vector3();
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => new THREE.Vector3(x * (hw - .3), 0, z * (hh - .3)));
  for (let d = 34; d < 118; d += 2) for (let x = -12; x <= 12; x += 1.5) for (let z = -12; z <= 12; z += 1.5) {
    look.set(x, 0, z); eye.position.copy(VIEW).multiplyScalar(d).add(look); eye.lookAt(look); eye.updateMatrixWorld();
    if (corners.every(c => { p.copy(c).project(eye); return p.x > l && p.x < r && p.y > b && p.y < t; })) return [eye.position, look];
  }
  return [VIEW.clone().multiplyScalar(100), look.set(0, 0, 0)];
}
let trip = null;
function glide(at, look) {
  if (calm.matches) { camera.position.copy(at); controls.target.copy(look); trip = null; return; }
  trip = { t: 0, a: camera.position.clone(), b: at, c: controls.target.clone(), d: look };
}
function home(smooth) { const [at, look] = homeSpot(); if (smooth) glide(at, look); else { camera.position.copy(at); controls.target.copy(look); } }
function flyTo(s) {
  const [x, z] = s.labels[0] ?? s.lines[0], look = new THREE.Vector3(x, 0, z);
  const dir = camera.position.clone().sub(controls.target).normalize(); dir.y = Math.max(dir.y, .72); dir.normalize();
  const d = Math.max(13, Math.min(26, s.length * 1.1)) / Math.min(1, camera.aspect * .8);
  if (innerWidth <= 720) look.addScaledVector(new THREE.Vector3(-dir.x, 0, -dir.z), -d * .16);
  glide(look.clone().addScaledVector(dir, d), look);
}
controls.addEventListener('start', () => { trip = null; });
controls.addEventListener('change', () => {
  const t = controls.target, x = THREE.MathUtils.clamp(t.x, -hw, hw), z = THREE.MathUtils.clamp(t.z, -hh, hh);
  if (x !== t.x || z !== t.z || t.y) { camera.position.add(new THREE.Vector3(x - t.x, -t.y, z - t.z)); t.set(x, 0, z); }
});
function resize() {
  const w = innerWidth, h = innerHeight, first = !camera.userData.set;
  camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * sharp); renderer.setSize(w, h, false);
  if (first) { camera.userData.set = true; home(); }
}
let sharp = 1;
addEventListener('resize', resize);

// --- pointer ------------------------------------------------------------------------
const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
const fingers = new Map();
let pinched = false; // stays true until every finger is up, so that ending a pinch fires nothing
const UP = new THREE.Vector3(0, 1, 0);
const angle = () => { const [a, b] = [...fingers.values()]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
let last = null, down = null, hover = -1, held = false;
function onGround(e) {
  ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
  ray.setFromCamera(ndc, camera);
  return ray.ray.intersectPlane(ground, hit) ? [hit.x, hit.z] : null;
}
const slack = () => Math.min(.4, .05 + camera.position.distanceTo(controls.target) * (touch ? .006 : .0025));
/** Fires everything between the last pointer position and this one, so that a quick sweep skips nothing. */
function sweep(p) {
  const from = last ?? p, steps = Math.min(60, Math.ceil(Math.hypot(p[0] - from[0], p[1] - from[1]) / .12)) || 1;
  for (let i = 1; i <= steps; i++) {
    const x = from[0] + (p[0] - from[0]) * i / steps, z = from[1] + (p[1] - from[1]) * i / steps, k = streetAt(streets, x, z, slack());
    if (k !== hover) {
      hover = k;
      if (k >= 0 && !fire(streets[k], x, z)) { if (!streets[k].info) tap(); else if (streets[k].on) { ping(streets[k].length, x / hw, .3); } }
    }
  }
  last = p;
}
function showTip(e) {
  const s = streets[hover], tip = $('tip');
  tip.classList.toggle('on', !!s && !held);
  if (!s) return;
  tip.replaceChildren(el('b', { textContent: s.name }), s.info ? s.info.kind === 'number' ? 'Honors nobody' : s.info.who : 'No source found yet');
  const w = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.transform = `translate(${Math.min(innerWidth - w - 8, e.clientX + 20)}px, ${e.clientY + 24 + h > innerHeight ? e.clientY - h - 40 : e.clientY + 24}px)`;
}
canvas.addEventListener('pointerdown', e => {
  wake(); fingers.set(e.pointerId, [e.clientX, e.clientY]); pinched = fingers.size > 1; down = [e.clientX, e.clientY, fingers.size]; held = e.pointerType !== 'touch';
  if (e.pointerType === 'touch') { last = null; hover = -1; }
});
canvas.addEventListener('pointermove', e => {
  if (fingers.has(e.pointerId)) {
    const was = fingers.size === 2 && angle();
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 2) { // a twist turns the map with the fingers
      const turn = angle() - was;
      camera.position.sub(controls.target).applyAxisAngle(UP, Math.atan2(Math.sin(turn), Math.cos(turn))).add(controls.target);
    }
  }
  const p = onGround(e), moved = down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 7;
  if (held && moved) { canvas.classList.add('moving'); lit = 0; $('tip').classList.remove('on'); last = null; return; }
  if (!p || pinched || (e.pointerType === 'touch' && !moved)) { last = null; return; }
  lit = 1; torchAt(p); sweep(p); showTip(e);
});
const release = e => {
  const tapped = e.type === 'pointerup' && down && !pinched && Math.hypot(e.clientX - down[0], e.clientY - down[1]) <= 7;
  fingers.delete(e.pointerId); canvas.classList.remove('moving');
  if (e.pointerType === 'touch') { lit = 0; hover = -1; }
  if (tapped && e.button === 0) {
    const p = onGround(e), i = p ? streetAt(streets, ...p, slack() * 1.5) : -1;
    if (i >= 0) { opener = canvas; select(i, { at: p }); } else if (!$('card').hidden) closeCard();
  }
  held = false; last = null; if (!fingers.size) { down = null; pinched = false; }
};
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('pointerleave', () => { lit = 0; last = null; hover = -1; $('tip').classList.remove('on'); });
function zoomBy(k) {
  const arm = camera.position.clone().sub(controls.target);
  glide(arm.setLength(THREE.MathUtils.clamp(arm.length() * k, controls.minDistance, controls.maxDistance)).add(controls.target), controls.target.clone());
}
addEventListener('keydown', e => {
  wake();
  if (guide.open || e.ctrlKey || e.metaKey || e.altKey) return; // the guide closes itself, and Ctrl + is the browser's own zoom
  if (e.key === '?') openGuide();
  else if (e.key === '+' || e.key === '=') zoomBy(.75);
  else if (e.key === '-' || e.key === '_') zoomBy(1 / .75);
  else if (e.key === '0') home(true);
  if (e.key === 'Escape') { if (!$('card').hidden) closeCard(); else if ($('legend').classList.contains('open')) $('names-toggle').click(); }
});
addEventListener('pointerdown', wake);
let lit = 0;
const torchAt = ([x, z]) => { flame.position.set(x, TOP, z); torch.position.set(x, .7, z); };

// --- every frame -----------------------------------------------------------------------
let before = performance.now(), slow = 0;
function frame(now) {
  const ms = now - before, dt = Math.min(.05, ms / 1000); before = now;
  time.value += calm.matches ? 0 : dt;
  if (playing) {
    playing += dt * 13;
    if (playing >= NOW) { stopPlay(); setYear(NOW); } else if (Math.floor(playing) > year) setYear(Math.floor(playing));
  }
  for (const s of streets) {
    const u = s.u;
    if (s.on && u.uFront.value < s.reach) u.uFront.value += dt * (3.5 + u.uFront.value * 1.5);
    else if (!s.on && u.uFront.value > -1) u.uFront.value = calm.matches ? -1 : Math.min(s.reach, u.uFront.value) - dt * 22;
    if (u.uFront.value >= s.reach || !s.on) u.uHeat.value *= Math.exp(-dt * 2.4);
    u.uDim.value += (s.dim - u.uDim.value) * (1 - Math.exp(-dt * 9));
    const mark = s.name === picked ? .75 + .25 * Math.sin(time.value * 3) : streets[hover] === s ? .4 : 0;
    u.uMark.value += (mark - u.uMark.value) * (1 - Math.exp(-dt * 12));
  }
  let alive = false;
  for (let i = 0; i < SPARKS; i++) if (sparkLife[i] > 0) {
    alive = true; sparkLife[i] = Math.max(0, sparkLife[i] - dt * 1.5); sparkV[i * 3 + 1] -= dt * 8;
    for (let k = 0; k < 3; k++) sparkAt[i * 3 + k] += sparkV[i * 3 + k] * dt;
  }
  if (alive) { sparkG.attributes.position.needsUpdate = true; sparkG.attributes.life.needsUpdate = true; }
  const on = flame.material.uniforms.uOn; on.value += (lit - on.value) * (1 - Math.exp(-dt * 14));
  torch.intensity = on.value * (9 + (calm.matches ? 0 : Math.sin(time.value * 23) * 1.2));
  if (trip) {
    trip.t = Math.min(1, trip.t + dt / 1.15); const k = 1 - (1 - trip.t) ** 3;
    camera.position.lerpVectors(trip.a, trip.b, k); controls.target.lerpVectors(trip.c, trip.d, k);
    if (trip.t === 1) trip = null;
  }
  controls.update();
  renderer.render(scene, camera);
  // A slow machine gets fewer pixels rather than fewer frames.
  slow = ms > 28 && ms < 250 ? slow + 1 : Math.max(0, slow - 1);
  if (slow > 45 && sharp > .5) { sharp -= .2; slow = 0; resize(); }
}

resize(); showSound(); sync(undefined, true);
setYear(NOW);
renderer.setAnimationLoop(frame);
document.body.dataset.ready = 'yes';
openGuide();
if (!fired.size) setTimeout(() => { if (!fired.size) fire(streets[byName.get('Yesler Way')], -1, 2.6); }, 900);
