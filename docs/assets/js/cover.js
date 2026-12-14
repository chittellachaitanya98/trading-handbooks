const jacket = document.querySelector('.jacket');
const stage = jacket.querySelector('.stage');
const hud = stage.querySelector('.hud');
let canvas = document.getElementById('cover-gl');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const portrait = matchMedia('(max-aspect-ratio: 1/1), (max-width: 43rem)');

function createScene(THREE) {
  const context = canvas.getContext('webgl2', { antialias: devicePixelRatio < 1.5, alpha: false });
  if (!context) throw new Error('WebGL unavailable');

  const renderer = new THREE.WebGLRenderer({ canvas, context });
  renderer.debug.onShaderError = () => { throw new Error('Shader unavailable'); };
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, .1, 600);
  const style = getComputedStyle(jacket);
  const ink = name => new THREE.Color(style.getPropertyValue(name).trim());
  scene.background = ink('--card-dark');
  scene.fog = new THREE.FogExp2(scene.background, .023);

  const count = 140;
  const shape = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3);
  // Narrow strips along the edges catch the light like a polished bevel.
  const { position, uv } = shape.attributes;
  const tones = [];
  const inset = v => Math.abs(v) < .5 ? Math.sign(v) * .478 : v;
  for (let i = 0; i < position.count; i++) {
    const y = inset(position.getY(i));
    position.setXYZ(i, inset(position.getX(i)), y, inset(position.getZ(i)));
    const edge = uv.getX(i) === 0 || uv.getX(i) === 1 || uv.getY(i) === 1;
    const tone = .96 + y * 1.15 + (edge ? 1.05 : 0);
    tones.push(tone, tone, tone);
  }
  shape.setAttribute('color', new THREE.Float32BufferAttribute(tones, 3));
  const bodies = new THREE.InstancedMesh(shape, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .48, metalness: .11,
  }), count);
  const wicks = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial(), count);
  scene.add(bodies, wicks);

  const bull = ink('--bull');
  const bear = ink('--bear');
  const matrix = new THREE.Matrix4();
  let seed = 7384;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  // Walk out from the opening shot in both directions, joining at price zero.
  let price = 0;
  for (let i = 0; i < count; i++) {
    const forward = i < 30;
    if (i === 30) price = 0;
    const x = (forward ? i - 1.5 : 27.5 - i) * .73;
    const change = (random() - (i < 14 ? .41 : .5)) * 3.6;
    const next = price + change - (i < 14 ? 0 : price * .08);
    const high = Math.max(price, next) + .38 + random() * 1.2;
    const low = Math.min(price, next) - .32 - random() * 1.1;
    const color = (next > price) === forward ? bull : bear;

    matrix.makeScale(.42, Math.max(.08, Math.abs(next - price)), .35);
    bodies.setMatrixAt(i, matrix.setPosition(x, (price + next) / 2, 0));
    bodies.setColorAt(i, color);
    matrix.makeScale(.024, high - low, .024);
    wicks.setMatrixAt(i, matrix.setPosition(x, (high + low) / 2, 0));
    wicks.setColorAt(i, color.clone().multiplyScalar(1.8));
    price = next;
  }

  const grid = new THREE.GridHelper(450, 300, 0x6c8691, 0x6c8691);
  grid.position.set(-24, -5.4, 0);
  grid.material.transparent = true;
  grid.material.opacity = .19;
  scene.add(grid);

  const key = new THREE.DirectionalLight(0xfff6ed, 4.2);
  key.position.set(-6, 7, 7);
  const rim = new THREE.DirectionalLight(0xc4e3ff, 3.1);
  rim.position.set(-3, 2, -5);
  scene.add(key, rim, new THREE.HemisphereLight(0xe3f4ff, 0x263142, .78));

  const { lerp, smoothstep } = THREE.MathUtils;
  function resize() {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return false;
    const budget = Math.max(1, Math.sqrt(2.5e6 / (width * height)));
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75, budget));
    scene.background.copy(ink('--card-dark'));
    scene.fog.color.copy(scene.background);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    return true;
  }

  function draw(progress) {
    const narrow = portrait.matches;
    const t = smoothstep(progress, 0, 1);
    const pull = t * t;
    const start = narrow ? Math.max(24, 14.5 / camera.aspect) : 1.8 + 9.5 * camera.aspect;
    const end = narrow ? Math.max(126, 83 / camera.aspect) : Math.max(49, 124 / camera.aspect);
    const distance = lerp(start, end, pull);
    const yaw = lerp(.65, narrow ? .92 : .25, t);
    const elevation = lerp(.21, narrow ? .83 : .6, t);
    const x = lerp(narrow ? 3.2 : 0, -30, t);
    const y = lerp(narrow ? 1.75 : 2.36, 0, t);
    const horizontal = distance * Math.cos(elevation);
    camera.position.set(x + horizontal * Math.sin(yaw), y + distance * Math.sin(elevation), horizontal * Math.cos(yaw));
    camera.lookAt(x, y, 0);
    scene.fog.density = .39 / distance;
    renderer.render(scene, camera);
    if (!renderer.info.render.calls) throw new Error('Frame unavailable');
  }

  function dispose() {
    for (const mesh of [bodies, wicks, grid]) {
      mesh.dispose?.();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return { resize, draw, dispose,
    compile: () => renderer.compileAsync(scene, camera),
    isLost: () => context.isContextLost(),
  };
}

let scene, progress, drawn, lastTime;
let inView = false, ready = false, lost = false, failed = false, dirty = true;
let frame = 0, generation = 0;

function stopCover() {
  cancelAnimationFrame(frame);
  frame = 0;
  lastTime = undefined;
}

function poster() {
  stopCover();
  stage.classList.remove('rendered');
  stage.style.removeProperty('--cover-opacity');
  hud.style.removeProperty('transform');
  progress = drawn = undefined;
}

function dispose() {
  generation++;
  poster();
  ready = lost = false;
  dirty = true;
  if (!scene) return;
  canvas.removeEventListener('webglcontextlost', contextLost);
  canvas.removeEventListener('webglcontextrestored', contextRestored);
  scene.dispose();
  scene = undefined;
  // A forced loss is asynchronous. Use a fresh canvas if motion is re-enabled.
  const fresh = canvas.cloneNode(false);
  canvas.replaceWith(fresh);
  canvas = fresh;
}

function fail() {
  failed = true;
  dispose();
  if (jacket.getBoundingClientRect().top >= 0) jacket.classList.add('still');
}

function contextLost(event) {
  event?.preventDefault();
  lost = true;
  poster();
}

function contextRestored() {
  lost = false;
  dirty = true;
  if (ready) schedule();
  else motion(); // The interrupted shader compilation may never resolve.
}

function update(time) {
  frame = 0;
  const travel = jacket.offsetHeight - stage.offsetHeight;
  const offset = parseFloat(getComputedStyle(stage).top) || 0;
  const target = travel > 0 ? Math.min(1, Math.max(0, (offset - jacket.getBoundingClientRect().top) / travel)) : 0;
  const dt = lastTime === undefined ? 1 / 60 : (time - lastTime) / 1000;
  lastTime = time;
  progress ??= target;
  progress += (target - progress) * (1 - Math.exp(-dt * 7.7));
  if (Math.abs(target - progress) < .0001) progress = target;
  if (!dirty && progress === drawn) return;
  try {
    if (dirty && !scene.resize()) return;
    dirty = false;
    scene.draw(progress);
    if (scene.isLost()) return contextLost();
    drawn = progress;
    stage.classList.add('rendered');
    const lift = Math.min(1, Math.max(0, (progress - .78) / .2));
    stage.style.setProperty('--cover-opacity', 1 - lift);
    hud.style.transform = `translateY(${-36 * lift}px)`;
  } catch {
    if (scene.isLost()) contextLost();
    else fail();
    return;
  }
  if (progress !== target) schedule();
  else lastTime = undefined;
}

function schedule() {
  if (frame || !inView || document.hidden || reduced.matches || !ready || lost || failed) return;
  frame = requestAnimationFrame(update);
}

async function motion() {
  // Browsers block local ES module imports from file URLs.
  if (location.protocol === 'file:') return fail();
  if (reduced.matches || failed) return dispose();
  const token = ++generation;
  try {
    const THREE = await import('../../vendor/three.module.min.js');
    if (token !== generation || reduced.matches) return;
    if (!scene) {
      scene = createScene(THREE);
      canvas.addEventListener('webglcontextlost', contextLost);
      canvas.addEventListener('webglcontextrestored', contextRestored);
    }
    await scene.compile();
    if (token !== generation || reduced.matches || lost) return;
    ready = true;
    schedule();
  } catch {
    if (token !== generation || lost) return;
    if (scene?.isLost()) contextLost();
    else fail();
  }
}

new IntersectionObserver(entries => {
  inView = entries.at(-1).isIntersecting;
  if (inView) schedule();
  else {
    stopCover();
    progress = undefined;
  }
}).observe(jacket);
document.addEventListener('visibilitychange', () => document.hidden ? stopCover() : schedule());
function invalidate() {
  dirty = true;
  schedule();
}
new ResizeObserver(invalidate).observe(stage);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', invalidate);
portrait.addEventListener('change', invalidate);
window.addEventListener('scroll', schedule, { passive: true });
reduced.addEventListener('change', motion);
motion();
