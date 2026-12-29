/* QSA 3D studio: shared daylight, turned-metal geometry and small canvas textures.
   Everything here is generated in the browser, so the scene downloads no models or images. */
import * as THREE from '../vendor/three-0.184.0/three.module.min.js';
export { THREE };

export const ACCENT = 0x0f6fa6;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t, a = 0, b = 1) => { t = clamp((t - a) / (b - a)); return t * t * (3 - 2 * t); };
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* Soft daylight: a pale room, one tall window on the left, a weaker fill on the right and dark
   flags between them. Metal only looks like metal when it has something dark to reflect. */
export function daylight(renderer, size = 256) {
  const env = new THREE.Scene(), kill = [];
  const room = new THREE.Mesh(new THREE.SphereGeometry(20, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;
      void main(){ vec3 n=normalize(d);
        vec3 up=vec3(.645,.70,.765), mid=vec3(.375,.405,.445), low=vec3(.625,.65,.68);
        vec3 c=mix(mid,up,smoothstep(.0,.9,n.y)); c=mix(c,low,smoothstep(.02,-.35,n.y));
        float a=atan(n.x,n.z);
        c*=1.-.86*exp(-pow((a-.62)/.34,2.))*smoothstep(-.5,.1,n.y+.45);   // flag, front right
        c*=1.-.88*exp(-pow((a+1.62)/.30,2.))*smoothstep(-.5,.1,n.y+.45);  // flag, far left
        c*=1.-.78*exp(-pow((a-2.35)/.34,2.));                             // flag, behind right
        c*=1.-.55*exp(-pow((n.y-.06)/.05,2.));                            // horizon line
        gl_FragColor=vec4(c,1.); }`
  }));
  env.add(room); kill.push(room);
  const panel = (w, h, x, y, z, power, tint = [1, 1, 1]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    m.material.color.setRGB(tint[0] * power, tint[1] * power, tint[2] * power); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); kill.push(m); return m;
  };
  // the window: two by three panes with glazing bars, so the glass shows a real reflection
  const win = new THREE.Group();
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.35), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    const p = 5.9 + j * .95; m.material.color.setRGB(p * 1.045, p * 1.01, p * .955); m.position.set((i - .5) * 2.75, (j - 1) * 2.6, 0); win.add(m); kill.push(m);
  }
  win.position.set(-7.2, 6.4, 7.6); win.lookAt(0, 0, 0); env.add(win);
  panel(3.2, 7, 11, 3.2, 3.5, 1.9, [.90, .96, 1]);
  panel(9, 2.6, 2, 12.5, -2, 2.1);
  panel(1.1, 9, -6, 3, -10, 2.6);
  const pm = new THREE.PMREMGenerator(renderer);
  const target = pm.fromScene(env, .012, .1, 60, { size });
  pm.dispose(); kill.forEach(m => { m.geometry.dispose(); m.material.dispose(); });
  return target;
}

/* A turned profile: straight cuts joined by small bevels, revolved around Z.
   points: [r, z, bevel]. Normals are exact, so flats stay flat and only the bevels catch light. */
export function turnedProfile(points, steps = 4) {
  const out = [];
  const nrm = (a, b) => { const dr = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dr, dz) || 1; return [-dz / l, dr / l]; };
  for (let i = 0; i < points.length; i++) {
    const p = points[i], a = points[i - 1], b = points[i + 1];
    if (!a) { const n = nrm(p, b); out.push([p[0], p[1], n[0], n[1]]); continue; }
    if (!b) { const n = nrm(a, p); out.push([p[0], p[1], n[0], n[1]]); continue; }
    const n1 = nrm(a, p), n2 = nrm(p, b), bev = p[2] ?? .012;
    const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]), l2 = Math.hypot(b[0] - p[0], b[1] - p[1]);
    if (!bev) { out.push([p[0], p[1], n1[0], n1[1]], [p[0], p[1], n2[0], n2[1]]); continue; }
    const t = Math.min(bev, l1 * .49, l2 * .49);
    const A = [p[0] + (a[0] - p[0]) / l1 * t, p[1] + (a[1] - p[1]) / l1 * t], B = [p[0] + (b[0] - p[0]) / l2 * t, p[1] + (b[1] - p[1]) / l2 * t];
    for (let k = 0; k <= steps; k++) {
      const u = k / steps, q = 1 - u, n = [lerp(n1[0], n2[0], u), lerp(n1[1], n2[1], u)], l = Math.hypot(n[0], n[1]) || 1;
      out.push([q * q * A[0] + 2 * q * u * p[0] + u * u * B[0], q * q * A[1] + 2 * q * u * p[1] + u * u * B[1], n[0] / l, n[1] / l]);
    }
  }
  return out;
}

/* How much open sky each point of the profile sees. Grooves and steps go dark on their own. */
export function profileOcclusion(rows, all, rays = 18, reach = .55) {
  return rows.map(([r, z, nr, nz]) => {
    let open = 0, sum = 0; const base = Math.atan2(nz, nr), or = r + nr * .004, oz = z + nz * .004;
    for (let k = 0; k < rays; k++) {
      const a = (k + .5) / rays * Math.PI - Math.PI / 2, w = Math.cos(a), dr = Math.cos(base + a), dz = Math.sin(base + a); sum += w;
      let hit = reach;
      for (const poly of all) for (let i = 1; i < poly.length; i++) {
        const x1 = poly[i - 1][0] - or, y1 = poly[i - 1][1] - oz, x2 = poly[i][0] - or, y2 = poly[i][1] - oz, ex = x2 - x1, ey = y2 - y1, den = dr * ey - dz * ex;
        if (Math.abs(den) < 1e-9) continue;
        const t = (x1 * ey - y1 * ex) / den, s = (x1 * dz - y1 * dr) / den;
        if (t > .002 && t < hit && s >= 0 && s <= 1) hit = t;
      }
      open += w * Math.min(1, hit / reach);
    }
    return open / sum;
  });
}

/* The barrel rests on the table. Looking down from a point at angle f from the contact line, the table is lit
   by sin²f of the sky, so the underside darkens smoothly to the contact line. */
export const groundLight = (x, y, l) => { const d = l > 1e-6 ? -y / l : 0; return d <= 0 ? 1 : lerp(1, 1 - d * d, .93); };

export function revolve(rows, ao, segments, { u0 = -Math.PI, u1 = Math.PI, vScale = 1 } = {}) {
  const n = rows.length, pos = [], nor = [], uv = [], col = [], tan = [], idx = []; let len = 0;
  for (let i = 0; i < n; i++) {
    const [r, z, nr, nz] = rows[i]; if (i) len += Math.hypot(r - rows[i - 1][0], z - rows[i - 1][1]);
    for (let j = 0; j <= segments; j++) {
      const t = j / segments, a = u0 + (u1 - u0) * t, c = Math.cos(a), s = Math.sin(a), k = ao[i] * groundLight(nr * c, nr * s, 1);
      pos.push(r * c, r * s, z); nor.push(nr * c, nr * s, nz); uv.push(t, len * vScale); col.push(k, k, k); tan.push(-s, c, 0, -1);
      if (i && j) { const a1 = (i - 1) * (segments + 1) + j - 1, b1 = a1 + 1, c1 = i * (segments + 1) + j - 1, d1 = c1 + 1; idx.push(a1, c1, b1, b1, c1, d1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('tangent', new THREE.Float32BufferAttribute(tan, 4)); g.setIndex(idx);
  return g;
}

export function canvasTexture(w, h, draw, { srgb = false, repeat = false, aniso = 8 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/* Fine lines left by the lathe tool: constant around the barrel, random along it. */
export function turningMarks(seed = 3) {
  const n = 1024, d = new Uint8Array(n * 4), r = rng(seed); let v = .5, w = .5;
  for (let i = 0; i < n; i++) { v = v * .55 + r() * .45; w = w * .93 + r() * .07; const k = clamp(.5 + (v - .5) * .9 + (w - .5) * 1.4) * 255; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = k; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, 1, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 16; t.needsUpdate = true; return t;
}

export function disposeTree(root) {
  root.traverse(o => { o.geometry?.dispose(); const m = o.material; (Array.isArray(m) ? m : m ? [m] : []).forEach(x => { for (const k in x) if (x[k]?.isTexture) x[k].dispose(); if (x.uniforms) for (const k in x.uniforms) { const v = x.uniforms[k].value; if (v?.isTexture && !v.isRenderTargetTexture) v.dispose(); } x.dispose(); }); });
}
