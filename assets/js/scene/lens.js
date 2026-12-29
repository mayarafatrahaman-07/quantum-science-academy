/* The microscope lens. Lens space: glass centre at the origin, front facing +Z, barrel along -Z.
   Outer barrel radius is about 1.15 and it lies on a table at y = -GROUND. */
import { THREE, ACCENT, turnedProfile, profileOcclusion, revolve, canvasTexture, turningMarks, groundLight, rng, lerp } from './studio.js';

export const GROUND = 1.18, PORTAL = { z: -.390, r: .672 }, YAW = -.64;
const CYL = { r: 1.15, back: -3.02 };

export const CUTS = {
  bore: [[.60, -.62, 0], [.635, -.62, 0], [.635, -.50, .004], [.652, -.495, .004], [.644, -.45, .004], [.664, -.445, .004], [.655, -.40, .004], [.676, -.395, .004], [.667, -.35, .004], [.688, -.345, .004], [.678, -.30, .004], [.70, -.295, .004], [.69, -.25, .004], [.712, -.245, .004], [.70, -.20, .004], [.70, -.115, .004]],
  retainer: [[.70, -.115, 0], [.70, -.052, .014], [.792, -.052, .006], [.80, -.062, 0]],
  nose: [[.80, -.062, 0], [.80, 0, .012], [.948, 0, .018], [.99, -.044, .016], [.99, -.262, .016], [.955, -.262, 0]],
  gap1: [[.955, -.262, 0], [.955, -.312, 0]],
  cone: [[.955, -.312, 0], [.992, -.312, .012], [1.118, -.572, .02], [1.118, -.606, .010], [1.104, -.606, 0]],
  band: [[1.104, -.606, 0], [1.114, -.609, .006], [1.114, -.776, .006], [1.104, -.780, 0]],
  barrel: [[1.104, -.780, 0], [1.142, -.780, .02], [1.142, -1.92, .02], [1.09, -1.92, 0]],
  gap2: [[1.09, -1.92, 0], [1.09, -1.982, 0]],
  gripFront: [[1.09, -1.982, 0], [1.13, -1.982, .01], [1.13, -2.0, 0]],
  gripBack: [[1.13, -2.5, 0], [1.13, -2.518, .01], [1.09, -2.518, 0]],
  gap3: [[1.09, -2.518, 0], [1.09, -2.57, 0]],
  rear: [[1.09, -2.57, 0], [1.142, -2.57, .02], [1.142, -3.02, .03], [.90, -3.02, .01], [.90, -3.10, 0]],
  thread: (() => { const p = [[.90, -3.10, 0]]; for (let i = 0; i < 9; i++) p.push([.875, -3.12 - i * .05, .006], [.835, -3.145 - i * .05, .006]); p.push([.80, -3.57, 0]); return p; })()
};

function gripGeometry(ridges, r0 = 1.132, h = .046, z0 = -1.996, z1 = -2.504) {
  // straight knurl: a flat crest, two flanks and a narrow valley, tapered at both ends
  const pos = [], nor = [], col = [], uv = [], idx = [], shape = [[0, 0], [.13, 0], [.33, 1], [.80, 1], [1, 0]], rows = [[z0, 0], [z0 - .03, 1], [z1 + .03, 1], [z1, 0]];
  const da = Math.PI * 2 / ridges;
  for (let k = 0; k < ridges; k++) for (let f = 0; f < 4; f++) {
    const a0 = (k + shape[f][0]) * da, a1 = (k + shape[f + 1][0]) * da, h0 = shape[f][1], h1 = shape[f + 1][1];
    for (let q = 0; q < 3; q++) {
      const v = [[a0, h0, q], [a1, h1, q], [a0, h0, q + 1], [a1, h1, q + 1]].map(([a, hh, i]) => { const r = r0 + h * hh * rows[i][1]; return [r * Math.cos(a), r * Math.sin(a), rows[i][0], hh * rows[i][1], a]; });
      const e1 = [v[1][0] - v[0][0], v[1][1] - v[0][1], v[1][2] - v[0][2]], e2 = [v[2][0] - v[0][0], v[2][1] - v[0][1], v[2][2] - v[0][2]];
      let n = [e2[1] * e1[2] - e2[2] * e1[1], e2[2] * e1[0] - e2[0] * e1[2], e2[0] * e1[1] - e2[1] * e1[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
      const b = pos.length / 3;
      v.forEach((p, i) => { const am = p[4], m = f === 2 || f === 0 ? .22 : 0, nx = lerp(n[0], Math.cos(am), m), ny = lerp(n[1], Math.sin(am), m), o = (.30 + .70 * p[3]) * groundLight(nx, ny, 1); pos.push(p[0], p[1], p[2]); nor.push(nx, ny, n[2]); uv.push(i % 2, -p[2]); col.push(o, o, o); });
      idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}

function engraving(size) {
  // one canvas for colour and one for depth/finish; both cover 110 degrees of the barrel
  const W = size, H = Math.round(size * .56), span = 110 / 360;
  const marks = rng(11), lines = Array.from({ length: H }, () => marks());
  const draw = (g, base, ink, depth, q = 1) => {
    g.fillStyle = base; g.fillRect(0, 0, W, H);
    if (depth) for (let y = 0; y < H; y++) { const v = Math.round(226 + (lines[y] - .5) * 34); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(0, y, W, 1); }
    // text runs along the barrel, front to back, upright for the viewer
    const k = H / 1.144 * q, cx = W * .5 * q; g.setTransform(0, -k, -k, 0, cx, H * q); g.fillStyle = ink;
    if (depth) g.filter = `blur(${size / 700}px)`;
    g.save(); g.scale(.01, .01); g.font = '600 41px "Anek Latin Wide", "Anek Latin", sans-serif'; g.textBaseline = 'alphabetic'; g.fillText('QSA', 13, 7); g.restore();
    g.fillRect(.14, .185, .80, .010);
    for (let i = 0; i <= 20; i++) g.fillRect(.14 + i * .0396, .185, .0075, i % 5 ? .038 : .068);
    g.setTransform(1, 0, 0, 1, 0, 0); g.filter = 'none';
  };
  const color = canvasTexture(W, H, g => draw(g, '#fff', '#141c2b'), { srgb: true, aniso: 16 });
  const depth = canvasTexture(W, H, g => draw(g, '#e2e2e2', '#000', true), { aniso: 16 });
  const finish = canvasTexture(W >> 1, H >> 1, g => draw(g, '#0058ff', '#00b000', false, .5), { aniso: 8 });
  [color, depth, finish].forEach(t => { t.repeat.set(1 / span, 1); t.offset.set(-(.5 + 9 / 360 - span / 2) / span, 0); });
  return { color, depth, finish };
}

/* Soft contact shadow, worked out from how much sky and window each point of the table can see. */
function tableShadow(res, yaw) {
  const W = 9, H = 9.5, X0 = -4.5, Z0 = -5.6, dirs = [], R = CYL.r;
  for (let i = 0; i < 9; i++) for (let j = 0; j < 14; j++) { const s = Math.sqrt((i + .5) / 9), a = (j + .5 * (i % 2)) / 14 * Math.PI * 2; dirs.push([s * Math.cos(a), Math.sqrt(1 - s * s), s * Math.sin(a), 1]); }
  const c = Math.cos(-yaw), n = Math.sin(-yaw);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) { // the window
    const x = -7.2 + (i - 3) * .95, y = 6.4 + (j - 3) * .85, z = 7.6 + (i - 3) * .9, l = Math.hypot(x, y, z), wx = x / l, wy = y / l, wz = z / l;
    dirs.push([wx * c + wz * n, wy, -wx * n + wz * c, 1.55]);
  }
  const total = dirs.reduce((s, d) => s + d[3], 0), data = new Uint8Array(res * res * 4);
  for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) {
    const px = X0 + (i + .5) / res * W, pz = Z0 + (j + .5) / res * H, py = -(GROUND - .0); let blocked = 0;
    for (const [dx, dy, dz, w] of dirs) {
      const a = dx * dx + dy * dy, b = px * dx + py * dy, q = px * px + py * py - R * R, disc = b * b - a * q; let hit = false;
      if (disc > 0 && a > 1e-6) { const sq = Math.sqrt(disc); for (const t of [(-b - sq) / a, (-b + sq) / a]) if (t > 0) { const z = pz + t * dz; if (z < 0 && z > CYL.back) { hit = true; break; } } }
      if (!hit && dz) for (const zc of [0, CYL.back]) { const t = (zc - pz) / dz; if (t > 0) { const x = px + t * dx, y = py + t * dy; if (x * x + y * y < R * R) { hit = true; break; } } }
      if (hit) blocked += w;
    }
    const o = (j * res + i) * 4; data[o] = data[o + 1] = data[o + 2] = Math.min(255, blocked / total * 255 * 1.02); data[o + 3] = 255;
  }
  const t = new THREE.DataTexture(data, res, res); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  const g = new THREE.PlaneGeometry(W, H); g.rotateX(-Math.PI / 2); g.scale(1, 1, 1); g.translate(X0 + W / 2, -GROUND, Z0 + H / 2);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tS: { value: t }, uInk: { value: new THREE.Color(0x1a2733) }, uK: { value: .86 } },
    vertexShader: 'varying vec2 u;void main(){u=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tS;uniform vec3 uInk;uniform float uK;varying vec2 u;
      float s(vec2 p){return texture2D(tS,p).r;}
      void main(){ vec2 e=vec2(1./${res}.);float a=(s(u)*2.+s(u+e*vec2(.7,.3))+s(u-e*vec2(.7,.3))+s(u+e*vec2(-.3,.7))+s(u-e*vec2(-.3,.7)))/6.;
        vec2 q=min(u,1.-u); a*=smoothstep(0.,.16,min(q.x,q.y)); a=pow(a,1.12)*uK; gl_FragColor=vec4(uInk,a);
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(g, m); mesh.renderOrder = -1; return mesh;
}

export function buildLens({ tier = 'high', envMap }) {
  const high = tier === 'high', group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  const Mat = high ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial, seg = high ? 192 : 112;
  const marks = turningMarks(5);
  const metal = (o = {}, aniso = .55) => { const m = new THREE.MeshPhysicalMaterial({ color: 0xdadcdf, metalness: 1, roughness: .3, envMap, vertexColors: true, ...o }); if (aniso) { m.anisotropy = aniso; m.anisotropyRotation = Math.PI / 2; } return m; };
  const satin = metal({ roughness: .33, bumpMap: marks, bumpScale: .55, roughnessMap: null });
  const bright = metal({ color: 0xe9eaec, roughness: .25 }, .8);
  const black = new Mat({ color: 0x0b0e14, metalness: .35, roughness: .46, envMap, vertexColors: true });
  const dark = new THREE.MeshStandardMaterial({ color: 0x10141c, metalness: .2, roughness: .7, envMap, vertexColors: true });
  const enamel = new Mat({ color: ACCENT, metalness: 0, roughness: .3, envMap, vertexColors: true }); if (high) { enamel.clearcoat = 1; enamel.clearcoatRoughness = .08; }
  const art = engraving(high ? 2048 : 1024), etched = metal({ metalness: 1, roughness: .98, map: art.color, metalnessMap: art.finish, roughnessMap: art.finish, bumpMap: art.depth, bumpScale: high ? 5 : 3 });
  const finish = { bore: dark, retainer: black, nose: bright, gap1: dark, cone: satin, band: enamel, barrel: etched, gap2: dark, gripFront: satin, gripBack: satin, gap3: dark, rear: satin, thread: satin };
  const rows = {}, polys = []; for (const k in CUTS) { rows[k] = turnedProfile(CUTS[k], high ? 4 : 3); polys.push(rows[k]); }
  for (const k in rows) { const ao = profileOcclusion(rows[k], polys, high ? 18 : 10); body.add(new THREE.Mesh(revolve(rows[k], ao, k === 'thread' || k === 'bore' ? seg >> 1 : seg, { vScale: k === 'barrel' ? 1 / 1.24 : 1.7 }), finish[k])); }
  body.add(new THREE.Mesh(gripGeometry(high ? 132 : 96), metal({ roughness: .24 }, 0)));

  // spanner slots in the retaining ring
  const slot = new THREE.PlaneGeometry(.052, .088), slotM = new THREE.MeshBasicMaterial({ color: 0x030407 });
  for (const a of [.95, .95 + Math.PI]) { const m = new THREE.Mesh(slot, slotM); m.position.set(Math.cos(a) * .748, Math.sin(a) * .748, -.0505); m.rotation.z = a + Math.PI / 2; body.add(m); }

  // lettering around the front ring, filled with white like a real lens
  const ringArt = canvasTexture(high ? 1536 : 1024, high ? 1536 : 1024, (g, W) => { const k = W / 1.6; g.translate(W / 2, W / 2); g.fillStyle = '#eceef0'; g.font = `600 ${.062 * k}px "Anek Latin Wide", "Anek Latin", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const put = (text, mid, gap) => { [...text].forEach((c, i) => { g.save(); g.rotate(mid + (i - (text.length - 1) / 2) * gap); g.fillText(c, 0, -.7465 * k); g.restore(); }); }; put('QSA', -.95, .078);
    g.fillStyle = '#1a86c2'; g.rotate(-.95 + .205); g.beginPath(); g.arc(0, -.7465 * k, .016 * k, 0, 7); g.fill(); }, { srgb: true, aniso: 16 });
  const lettering = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshStandardMaterial({ map: ringArt, transparent: true, roughness: .6, metalness: 0, envMap, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); lettering.position.z = -.0512; lettering.renderOrder = 1; body.add(lettering);

  // the view through the lens: a disc that shows whatever world is being drawn behind the glass
  const portal = new THREE.Mesh(new THREE.CircleGeometry(PORTAL.r, high ? 96 : 64), new THREE.ShaderMaterial({
    uniforms: { tInner: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uOver: { value: 1.12 }, uBend: { value: .55 }, uShade: { value: 1 }, uGain: { value: 1 }, uChroma: { value: 1 }, tShot: { value: null }, uShot: { value: 0 }, uBlur: { value: 0 }, uShotBox: { value: new THREE.Vector4(0, 0, 1, 1) } },
    vertexShader: 'varying vec2 p;varying vec2 c;void main(){p=position.xy/' + PORTAL.r.toFixed(4) + ';vec4 q=projectionMatrix*modelViewMatrix*vec4(0.,0.,0.,1.);c=q.xy/q.w*.5+.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tInner,tShot;uniform vec2 uRes;uniform float uOver,uBend,uShade,uGain,uChroma,uShot,uBlur;uniform vec4 uShotBox;varying vec2 p;varying vec2 c;
      vec3 inner(vec2 d,float g){return texture2D(tInner,clamp((c+d*g-.5)/uOver+.5,.002,.998)).rgb;}
      vec3 shot(vec2 q){ vec2 u=(q-uShotBox.xy)/uShotBox.zw+.5; return texture2D(tShot,clamp(u,0.,1.)).rgb; }
      void main(){ float r=length(p); vec2 s=gl_FragCoord.xy/uRes,d=s-c; float b=uBend*pow(r,5.);
        vec3 col=vec3(inner(d,1.+b*(1.-.10*uChroma)).r,inner(d,1.+b).g,inner(d,1.+b*(1.+.12*uChroma)).b);
        if(uShot>.001){ float bend=1.+.28*pow(r,5.); vec3 k=vec3(0.); float w=0.;
          for(int i=0;i<${high ? 24 : 12};i++){ float f=float(i),a=f*2.399963,q=sqrt((f+.5)/${high ? '24.' : '12.'}); vec2 o=vec2(cos(a),sin(a))*q*uBlur; k+=vec3(shot(p*bend*(1.-.018*r*r*r)+o).r,shot(p*bend+o).g,shot(p*bend*(1.+.018*r*r*r)+o).b); w+=1.; }
          col=mix(col,k/w,uShot); }
        col*=uGain*mix(1.,smoothstep(1.04,.50,r)*.92+.08,uShade);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  portal.position.z = PORTAL.z; body.add(portal);

  // coated glass: each surface only adds its reflection. The window is drawn from the reflected ray, so it stays crisp.
  const glassUniforms = { uGlass: { value: 1 } };
  const coat = (film, power, soft) => new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, uniforms: { ...glassUniforms, uFilm: { value: film }, uPower: { value: power }, uSoft: { value: soft } },
    vertexShader: 'varying vec3 n,v;void main(){vec4 w=modelMatrix*vec4(position,1.);n=normalize(mat3(modelMatrix)*normal);v=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uGlass,uFilm,uPower,uSoft;varying vec3 n,v;
      float box(vec2 p,vec2 c,vec2 h,float s){vec2 d=abs(p-c)-h;return smoothstep(s,-s,d.x)*smoothstep(s,-s,d.y);}
      void main(){ vec3 V=normalize(v),N=normalize(n); if(dot(V,N)>0.)N=-N; vec3 R=reflect(V,N); float c=clamp(-dot(V,N),0.,1.);
        // window plane: centre direction W, two axes across it
        vec3 W=normalize(vec3(-7.2,6.4,7.6)),X=normalize(cross(vec3(0.,1.,0.),W)),Y=cross(W,X); float f=dot(R,W); vec2 q=vec2(dot(R,X),dot(R,Y))/max(f,.05);
        float win=0.; if(f>.05) for(int i=0;i<2;i++) for(int j=0;j<3;j++) win+=box(q,vec2((float(i)-.5)*.235,(float(j)-1.)*.222),vec2(.107,.100),uSoft)*(.8+.16*float(j));
        vec3 S=normalize(vec3(11.,3.2,3.5)); float side=smoothstep(.965,.992,dot(normalize(R*vec3(1.,.42,1.)),normalize(S*vec3(1.,.42,1.))))*.16;
        float sky=(.030+.05*smoothstep(-.1,1.,R.y))*(1.-.6*smoothstep(.0,.9,R.x));
        float fres=.035+.965*pow(1.-c,5.);
        vec3 l=vec3(650.,540.,455.), ph=6.2831853*2.*uFilm*sqrt(1.-(1.-c*c)/1.9)/l, film=mix(vec3(1.),1.05*(1.-cos(ph)),.40);
        vec3 col=(win*vec3(9.,9.3,9.8)+side*6.+sky)*fres*film*uPower*uGlass;
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const dome = (r, sag, flip) => { const R = (r * r + sag * sag) / (2 * sag), g = new THREE.SphereGeometry(R, high ? 64 : 40, 24, 0, Math.PI * 2, 0, Math.asin(r / R)); g.rotateX(Math.PI / 2); g.translate(0, 0, -(R - sag)); if (flip) { g.scale(1, 1, -1); const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } } return g; };
  const front = new THREE.Mesh(dome(.70, .078), coat(320, 1.1, .010)); front.position.z = -.068; front.renderOrder = 5;
  const second = new THREE.Mesh(dome(.665, .10, true), coat(352, .75, .018)); second.position.z = -.22; second.renderOrder = 4;
  const third = new THREE.Mesh(dome(.64, .16), coat(300, .6, .03)); third.position.z = -.37; third.renderOrder = 3;
  body.add(front, second, third);

  const shadow = tableShadow(high ? 88 : 60, YAW); group.add(shadow);
  group.rotation.y = YAW;
  return { group, body, portal, shadow, glass: [front, second, third], uniforms: portal.material.uniforms, glassUniforms };
}

/* Dust in the light: three depths, so near motes pass faster than far ones. */
export function buildDust(count, seed = 21) {
  const r = rng(seed), pos = [], dat = [];
  for (let i = 0; i < count; i++) { const l = i % 3; pos.push((r() - .5) * [5, 9, 16][l], (r() - .42) * [3, 5, 8][l], [2.6, .2, -5][l] + (r() - .5) * 3); dat.push([.075, .050, .034][l] * (.5 + r()), r() * 6.28, .25 + r() * .75, l); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('dat', new THREE.Float32BufferAttribute(dat, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uH: { value: 900 }, uA: { value: 1 }, uInk: { value: new THREE.Color(0x9fb0c9) } },
    vertexShader: `attribute vec4 dat;uniform float uT,uH;varying float a;void main(){vec3 p=position;float t=uT*.12+dat.y;p+=vec3(sin(t)*.22+uT*.012,sin(t*.7+1.)*.16-uT*.004,cos(t*.8)*.2);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(90.,dat.x*uH*projectionMatrix[1][1]/max(.12,-v.z)*.5);a=dat.z*smoothstep(.15,.8,-v.z)*(.65+.35*sin(uT*.6+dat.y*3.));}`,
    fragmentShader: `uniform vec3 uInk;uniform float uA;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;float k=smoothstep(1.,.35,d)*.20*a*uA;if(k<.004)discard;gl_FragColor=vec4(uInk,k);
      #include <colorspace_fragment>
    }` });
  const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 8; return p;
}
