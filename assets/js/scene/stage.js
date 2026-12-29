/* The stage: one renderer and one canvas for the opening, the resting hero and the app section. */
import { THREE, daylight, disposeTree, clamp, lerp, smooth } from './studio.js';
import { buildLens, buildDust, PORTAL, YAW } from './lens.js';
import { pose, rest, facing, distance, cover, shapeFor, FLOOR, STARTS, ZOOM, LANDING, WORLDS, ease } from './path.js';
export { ease, LANDING };

const TARGET = new THREE.Vector3(0, 0, PORTAL.z - .05);

export function createStage(canvas, { tier = 'high', worlds: make, dpr = 1.5, paper = 0xf4f7fb } = {}) {
  const high = tier === 'high';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.setClearColor(0, 0); renderer.info.autoReset = false; renderer.debug.checkShaderErrors = false;
  const env = daylight(renderer, high ? 256 : 128);
  const lens = buildLens({ tier, envMap: env.texture }), dust = buildDust(high ? 64 : 26), scene = new THREE.Scene(); scene.add(lens.group, dust);
  const key = new THREE.DirectionalLight(0xfff5e8, 1.25); key.position.set(-7.2, 6.4, 7.6); const rim = new THREE.DirectionalLight(0xe2edf7, .6); rim.position.set(6, 3, -4); scene.add(key, rim);

  const cam = new THREE.PerspectiveCamera(30, 1, .02, 80), inner = new THREE.PerspectiveCamera(30, 1, .01, 1000);
  const rt = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: high ? 4 : 2, depthBuffer: true });
  const A = rt(); let B = null;
  // full-screen pass that shows an inner world on its own, or two while one hands over to the next
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Scene();
  const mix = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { a: { value: A.texture }, b: { value: null }, k: { value: 0 }, veil: { value: 0 }, uPaper: { value: new THREE.Color(paper) }, uOver: { value: 1 } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D a,b;uniform float k,uOver,veil;varying vec2 u;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 q=(u-.5)/uOver+.5; vec3 c=texture2D(a,q).rgb; if(k>0.)c=mix(c,texture2D(b,q).rgb,k); vec2 e=u-.5; c*=1.-.34*smoothstep(.18,.62,dot(e,e));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(h(gl_FragCoord.xy)-.5)/255.;
      }` });
  quad.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mix));

  let W = 1, H = 1, aspect = 1, look = 1, ratio = 1; const OVER = 1.12, worlds = make ? make({ THREE, tier, env: env.texture }) : {};
  const size = new THREE.Vector2();
  /* view: the shape of the browser window, which decides which still image and framing belong to it. */
  function resize(w, h, r = Math.min(devicePixelRatio || 1, dpr), view = w / h) {
    look = view;
    W = Math.max(2, w); H = Math.max(2, h); ratio = r; aspect = W / H; renderer.setPixelRatio(r); renderer.setSize(W, H, false); renderer.getDrawingBufferSize(size);
    const q = high ? 1 : .8; A.setSize(Math.round(size.x * q), Math.round(size.y * q)); B?.setSize(A.width, A.height);
    lens.uniforms.uRes.value.copy(size); dust.material.uniforms.uH.value = size.y; lens.uniforms.uOver.value = mix.uniforms.uOver.value = OVER;
  }

  const m = new THREE.Matrix4(), v = new THREE.Vector3(), up = new THREE.Vector3(), dir = new THREE.Vector3(), q = new THREE.Quaternion(), zero = new THREE.Vector3();
  /* Places a camera in lens space at "dist" from the target, then shifts the picture without changing perspective. */
  let crop = { aspect: 1, sx: 1, sy: 1, tx: 0, ty: 0 };
  function aim(c, target, d, dist, roll, fov, shift, over, toWorld) {
    dir.fromArray(d); c.position.copy(dir).multiplyScalar(dist).add(target);
    up.set(Math.sin(roll), Math.cos(roll), 0); m.lookAt(c.position, target, up); c.quaternion.setFromRotationMatrix(m);
    if (toWorld) { c.position.applyQuaternion(toWorld); c.quaternion.premultiply(toWorld); }
    c.aspect = crop.aspect; c.fov = Math.atan(Math.tan(fov * Math.PI / 360) * over) * 360 / Math.PI; c.updateProjectionMatrix();
    const e = c.projectionMatrix.elements; e[0] *= crop.sx; e[5] *= crop.sy; e[8] = -(shift[0] * crop.sx + crop.tx) / over; e[9] = -(shift[1] * crop.sy + crop.ty) / over; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld();
  }
  const near = [0, .02, .4, .15], far = [0, 60, 900, 260];
  function drawInner(i, p, target, t, z) {
    const w = worlds[WORLDS[i]]; if (!w) return; inner.near = near[i]; inner.far = far[i];
    const dist = distance(p.view(i), p.fov, crop.aspect), f = FLOOR[i]; aim(inner, zero, p.dir, f && dist < f + .4 ? f + Math.log1p(Math.exp((dist - f) / .03)) * .03 : dist, p.roll, p.fov, p.shift, OVER);
    if (w.uniforms?.uHaze) w.uniforms.uHaze.value = 0;
    w.update?.({ t, z, u: (z - STARTS[i]) / ((STARTS[i + 1] ?? ZOOM) - STARTS[i]), camera: inner, height: target.height, high });
    renderer.setRenderTarget(target); renderer.setClearColor(w.background, 1); renderer.clear(); renderer.render(w.scene, inner); renderer.setRenderTarget(null); renderer.setClearColor(0, 0);
  }
  const yaw = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  function drawLens(p, dist, t, over = 1) {
    yaw.setFromAxisAngle(Y, lens.group.rotation.y); aim(cam, TARGET, p.dir, dist, p.roll, p.fov, p.shift, over, yaw);
    lens.uniforms.tInner.value = A.texture; dust.material.uniforms.uT.value = t; renderer.clear(); renderer.render(scene, cam);
  }

  /* One frame of the opening. z is the zoom, from 0 (the lens) to ZOOM (the nucleus). */
  const HAND = .30, SIZE = high ? 1 : 1.25;
  function opening(z, t) {
    renderer.info.reset(); if (worlds.atom) { const u = worlds.atom.uniforms; u.uSize.value = SIZE; u.uNear.value = 1; worlds.atom.root.rotation.set(0, 0, 0); } lens.group.rotation.y = YAW; z = clamp(z, 0, ZOOM); const shape = shapeFor(look).shape, p = pose(z, shape > 1); crop = cover(aspect, lerp(shape, aspect, smooth(z, 0, 1.1)), [.5, .5]);
    if (p.world === 0) {
      drawInner(1, p, A, t, z);
      lens.uniforms.uShade.value = lerp(1, 0, smooth(z, .55, 1.25)); lens.uniforms.uBend.value = .62; lens.uniforms.uChroma.value = 1; lens.uniforms.uGain.value = lerp(.92, 1, smooth(z, .2, 1.1));
      lens.glassUniforms.uGlass.value = lerp(.85, .04, smooth(z, .10, .95)); dust.material.uniforms.uA.value = 1;
      drawLens(p, distance(p.view(0), p.fov, crop.aspect), t); p.name = z > STARTS[1] - .12 ? 1 : 0; return p;
    }
    // hand over to the next world just before this one ends, while its last surface fills the screen
    const next = STARTS[p.world + 1], k = next ? smooth(z, next - HAND, next) : 0;
    drawInner(p.world, p, A, t, z);
    if (k > 0) { B ??= rt(); if (B.width !== A.width) B.setSize(A.width, A.height); drawInner(p.world + 1, p, B, t, z); mix.uniforms.b.value = B.texture; }
    p.name = k > .5 ? p.world + 1 : p.world; mix.uniforms.k.value = k; renderer.clear(); renderer.render(quad, flat); return p;
  }
  /* The resting hero: the lens with the electron cloud alive inside its glass. */
  const local = new THREE.Vector3(), ndc = new THREE.Vector3();
  function hero(l, t, { px = 0, py = 0, scroll = 0 } = {}) {
    renderer.info.reset(); const w = worlds.atom, { shape, at } = shapeFor(look), p = rest(shape, l); crop = cover(aspect, shape, at);
    p.shift = [p.shift[0], p.shift[1] + scroll * .30]; p.dir = [p.dir[0], p.dir[1] + py * .035 + scroll * .05, p.dir[2]]; const n = Math.hypot(...p.dir); p.dir = p.dir.map(x => x / n);
    lens.group.rotation.y = YAW; // the view is fixed to the table; the lens itself turns on it
    const turn = px * .085 + scroll * .10, dist = distance(p.view, p.fov, shape);
    if (w) {
      // same camera, seen from inside the turned lens, so the cloud has real depth behind the glass
      const yawed = Math.atan2(p.dir[0], p.dir[2]) - turn, flatLen = Math.hypot(p.dir[0], p.dir[2]), d = [Math.sin(yawed) * flatLen, p.dir[1], Math.cos(yawed) * flatLen];
      const scale = 23, u = w.uniforms; u.uGrow.value = 1; u.uLight.value = 0; u.uSize.value = high ? 2.15 : 2.5; u.uGain.value = 1.75; u.uNear.value = .1; u.uHaze.value = 1; w.root.rotation.y = t * .10; w.root.rotation.x = .15 * Math.sin(t * .13);
      inner.near = 5; inner.far = 700; aim(inner, zero, d, dist * scale, p.roll, p.fov, p.shift, OVER); w.update({ t, camera: inner, height: A.height });
      // draw only the part of the picture the glass can show
      ndc.set(0, 0, 0).project(inner); const r = PORTAL.r / (p.view / Math.sqrt(1 + shape * shape)) / OVER * 1.5 * crop.sy, cx = (ndc.x * .5 + .5) * A.width, cy = (ndc.y * .5 + .5) * A.height, R = r * .5 * A.height;
      A.scissor.set(Math.max(0, cx - R), Math.max(0, cy - R), Math.min(A.width, R * 2), Math.min(A.height, R * 2)); A.scissorTest = true;
      renderer.setRenderTarget(A); renderer.setClearColor(w.background, 1); renderer.clear(); renderer.render(w.scene, inner); renderer.setRenderTarget(null); renderer.setClearColor(0, 0); A.scissorTest = false;
    }
    lens.uniforms.uShade.value = .9; lens.uniforms.uBend.value = .5; lens.uniforms.uGain.value = 1.15; lens.uniforms.uChroma.value = .15; lens.glassUniforms.uGlass.value = 1; dust.material.uniforms.uA.value = .4;
    lens.body.rotation.y = turn; lens.shadow.rotation.y = turn * .5; drawLens(p, dist, t); lens.body.rotation.y = 0; lens.shadow.rotation.y = 0; return p;
  }
  /* The app section: the app screen comes into focus through the glass. */
  function app(k, t, { px = 0 } = {}) {
    renderer.info.reset(); const shape = aspect < 1.1 ? 390 / 844 : 1.6, p = facing(shape, k), U = lens.uniforms; crop = cover(aspect, shape, aspect < 1.1 ? [.5, 0] : [.7, .5]); lens.group.rotation.y = YAW;
    U.uShot.value = U.tShot.value ? 1 : 0; U.uBlur.value = .20 * Math.pow(1 - smooth(k, .22, .80), 1.4); U.uShade.value = lerp(.9, .22, smooth(k, .1, .8)); U.uBend.value = .5; U.uGain.value = lerp(.8, 1, smooth(k, .1, .8));
    lens.glassUniforms.uGlass.value = lerp(1, .07, smooth(k, .2, .85)); dust.material.uniforms.uA.value = .4; const turn = px * .06 + Math.sin(t * .35) * .012;
    lens.body.rotation.y = turn; lens.shadow.rotation.y = turn * .5; drawLens(p, distance(p.view, p.fov, shape), t); lens.body.rotation.y = 0; lens.shadow.rotation.y = 0; U.uShot.value = 0; return p;
  }
  function screen(image) {
    const x = new THREE.Texture(image); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; x.generateMipmaps = true; x.minFilter = THREE.LinearMipmapLinearFilter; x.needsUpdate = true; lens.uniforms.tShot.value?.dispose(); lens.uniforms.tShot.value = x; lens.uniforms.uShotBox.value.set(0, 0, 2, 2);
  }
  /* Build worlds that aren't there yet, for example when the visitor asks for a replay. */
  const load = more => Object.assign(worlds, more({ THREE, tier, env: env.texture }));
  /* After the opening: give back everything the hero doesn't use. */
  function settle() {
    for (const k of ['cell', 'dna']) if (worlds[k]) { disposeTree(worlds[k].scene); delete worlds[k]; }
    if (B) { B.dispose(); B = null; mix.uniforms.b.value = null; }
    worlds.atom?.clouds.forEach(c => { const n = c.geometry.attributes.position.count; c.geometry.setDrawRange(0, Math.round(n * (high ? .9 : .85))); });
  }
  /* Prepare every graphics program in the background, so the page stays responsive and the first frame is smooth. */
  async function warm() {
    const jobs = []; renderer.setRenderTarget(A); for (const w of Object.values(worlds)) jobs.push(renderer.compileAsync(w.scene, inner)); renderer.setRenderTarget(null);
    jobs.push(renderer.compileAsync(scene, cam), renderer.compileAsync(quad, flat)); await Promise.all(jobs);
  }
  const refill = () => worlds.atom?.clouds.forEach(c => c.geometry.setDrawRange(0, Infinity));
  const api = { hero, app, screen, load, warm, settle, refill, renderer, lens, dust, scene, worlds, resize, opening, drawLens, drawInner, aim, cam, inner, A, ZOOM, get aspect() { return aspect; }, get size() { return [W, H, ratio]; },
    dispose() { disposeTree(scene); Object.values(worlds).forEach(w => w && disposeTree(w.scene)); A.dispose(); B?.dispose(); env.dispose(); mix.dispose(); renderer.dispose(); } };
  return api;
}
