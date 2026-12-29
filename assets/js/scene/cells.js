/* World 2: onion skin, stained blue the way students prepare it. Light comes from behind the slide, so every
   wall and nucleus absorbs light (Beer-Lambert) instead of reflecting it. Absorption multiplies, so nothing needs sorting. */
import { THREE, rng, smooth, clamp } from './studio.js';

const STAIN = 'vec3(1.28,.655,.285)'; // methylene blue takes red first, then green
const NOISE = `
  vec3 h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx)*2.-1.;}
  float ns(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
    return mix(mix(mix(dot(h3(i),f),dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
               mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);}`;
// the whole sheet bends and wobbles together, so neighbouring cells always stay in contact
const SHEET = `
  vec3 sheet(vec3 p){ float r2=dot(p.xy,p.xy); p.xy+=vec2(sin(p.y*1.9+p.x*.35)*.10+sin(p.x*.8+2.)*.10*smoothstep(0.,1.,r2),sin(p.x*1.15+p.y*.6)*.085*smoothstep(0.,1.,r2)); p.z+=.055*r2/(1.+.035*r2)+sin(p.x*.7)*sin(p.y*.9)*.08; return p; }`;

function brick(nx, ny, nz, h, r) {
  const pos = [], nor = [], idx = []; const ease = t => Math.sign(t) * (1 - Math.pow(1 - Math.abs(t), 1.9));
  const faces = [[0, 1, 2], [1, 2, 0], [2, 0, 1]], n = [nx, ny, nz];
  for (const [a, b, c] of faces) for (const s of [1, -1]) { const base = pos.length / 3;
    for (let j = 0; j <= n[b]; j++) for (let i = 0; i <= n[a]; i++) {
      const p = [0, 0, 0]; p[a] = ease(i / n[a] * 2 - 1) * h[a]; p[b] = ease(j / n[b] * 2 - 1) * h[b]; p[c] = s * h[c];
      const q = p.map((v, k) => clamp(v, -(h[k] - r), h[k] - r)), d = p.map((v, k) => v - q[k]), l = Math.hypot(...d) || 1, m = d.map(v => v / l);
      // cells taper and lean at the ends, like real onion cells
      const f = q.map((v, k) => v + m[k] * r), e = Math.abs(f[0]) / h[0]; f[0] += f[1] * .42 * smooth(e, .55, 1); pos.push(...f); nor.push(...m);
    }
    for (let j = 0; j < n[b]; j++) for (let i = 0; i < n[a]; i++) { const k = base + j * (n[a] + 1) + i, w = n[a] + 1; s > 0 ? idx.push(k, k + 1, k + w, k + 1, k + w + 1, k + w) : idx.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
const absorb = { transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };

export function buildCells({ tier }) {
  const high = tier === 'high', scene = new THREE.Scene(), r = rng(8), LEN = 2.72, WID = .86;
  const inst = [], nuc = [], uT = { value: 0 }, uFade = { value: 1 }, uBack = { value: 1 };
  const layer = (z, k, X, Y, skew) => { for (let y = -Y; y <= Y; y++) for (let x = -X; x <= X; x++) { const cx = x * LEN + (y & 1 ? LEN / 2 : 0) + (y ? Math.sin(y * 2.3) * .42 : 0) + skew, cy = y * WID, mine = !x && !y && !z; if (Math.hypot(cx * .8, cy) > Y * WID + .6) continue; inst.push(cx, cy, z, k * (mine ? 1 : .72 + r() * .62));
    if (!mine) nuc.push(cx + (r() - .5) * 1.7, cy + (r() - .5) * .46, z + (r() - .5) * .2, k * (.72 + r() * .62)); } };
  layer(-1.15, .42, high ? 4 : 3, high ? 9 : 7, .9); layer(0, 1, high ? 4 : 3, high ? 9 : 7, 0);

  const g = brick(high ? 24 : 20, high ? 10 : 9, high ? 7 : 6, [LEN / 2 - .028, WID / 2 - .022, .33], .20); g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(inst), 4));
  const cells = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...absorb, side: THREE.DoubleSide, forceSinglePass: true, uniforms: { uT, uFade, uBack },
    vertexShader: `attribute vec4 at;uniform float uBack;varying vec3 n,v,w;varying float k;${SHEET}
      void main(){ vec3 p=position+at.xyz; vec3 a=sheet(p),b=sheet(p+normalize(cross(normal,vec3(.31,.7,.64)))*.02),q=sheet(p+normalize(cross(normal,cross(normal,vec3(.31,.7,.64))))*.02); vec3 m=cross(b-a,q-a); m*=sign(dot(m,normal)); 
        w=p; n=normalize(normalMatrix*m); vec4 e=modelViewMatrix*vec4(a,1.); v=e.xyz; k=at.w*mix(1.,uBack,step(at.z,-.5)); gl_Position=projectionMatrix*e; }`,
    fragmentShader: `varying vec3 n,v,w;varying float k;uniform float uFade;${NOISE}
      void main(){ float d=length(v),c=abs(dot(normalize(n),v/d)); float grain=high(w);
        float t=.022+.050*pow(1.-c,1.4)/max(c,.16)+.010*grain; t*=smoothstep(.04,.55,d)*mix(1.,.55,smoothstep(5.,16.,d))*k*uFade;
        gl_FragColor=vec4(exp(-${STAIN}*t*2.7),1.); }`.replace('void main(){ float d', `float high(vec3 p){return ${high ? '.5*ns(p*vec3(3.,26.,14.))+.5*ns(p*vec3(1.5,9.,6.)+4.)' : 'ns(p*vec3(1.5,9.,6.))'};}\n      void main(){ float d`) }));
  cells.frustumCulled = false; scene.add(cells);

  // nuclei: thicker in the middle, so darker there
  const sph = new THREE.SphereGeometry(1, high ? 64 : 48, high ? 44 : 32), ball = new THREE.InstancedBufferGeometry(); ball.setAttribute('position', sph.attributes.position); ball.setAttribute('normal', sph.attributes.normal); ball.setIndex(sph.index); ball.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array([0, 0, 0, 1.25, ...nuc]), 4)); ball.setAttribute('mine', new THREE.InstancedBufferAttribute(new Float32Array([1, ...new Array(nuc.length / 4).fill(0)]), 1));
  const nuclei = new THREE.Mesh(ball, new THREE.ShaderMaterial({ ...absorb, side: THREE.FrontSide, uniforms: { uT, uFade, uBack },
    vertexShader: `attribute vec4 at;attribute float mine;uniform float uBack;varying vec3 n,v,w;varying float k,mi;${SHEET}
      void main(){ mi=mine; float R=mix(.165,.26,mine); vec3 s=vec3(1.18,.95,.8)*mix(1.,1.,mine); if(mine>.5)s=vec3(1.05,1.,1.); vec3 c=mine>.5?vec3(0.):sheet(at.xyz); vec3 p=c+position*s*R; w=position; n=normalize(normalMatrix*(normal/s)); vec4 e=modelViewMatrix*vec4(p,1.); v=e.xyz; k=at.w*mix(1.,uBack,step(at.z,-.5)*(1.-mine)); gl_Position=projectionMatrix*e; }`,
    fragmentShader: `varying vec3 n,v,w;varying float k,mi;uniform float uFade;${NOISE}
      void main(){ float d=length(v); vec3 N=normalize(n); float c=clamp(-dot(N,v/d),0.,1.);
        float chrom=ns(w*3.1+1.7)*.55+ns(w*7.3)*.30${high ? '+ns(w*17.)*.16' : ''}; 
        float nucleolus=mi*smoothstep(.40,.26,length(w.xy-vec2(.36,.22)))*.5+mi*smoothstep(.26,.15,length(w.xy-vec2(-.42,-.34)))*.4;
        float t=c*(1.+chrom*.75)+.24*pow(1.-c,3.)+nucleolus*c; t*=k*mix(smoothstep(.0,.3,d),1.,mi)*uFade; t=mix(t,.95+chrom*.25,mi*smoothstep(.16,.05,d));
        gl_FragColor=vec4(exp(-${STAIN}*max(t,0.)*1.05),1.); }` }));
  nuclei.frustumCulled = false; scene.add(nuclei);

  // cytoplasm streaming: grains creep along the walls and out along the strands that hold the nucleus
  const N = high ? 900 : 260, pt = []; for (let i = 0; i < N; i++) { const c = i < N * .55 ? 0 : Math.floor(r() * inst.length / 4) * 4; pt.push(i < N * .55 ? 0 : inst[c], i < N * .55 ? 0 : inst[c + 1], i < N * .55 ? 0 : inst[c + 2], r()); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3)); pg.setAttribute('at', new THREE.Float32BufferAttribute(pt, 4)); pg.setAttribute('sd', new THREE.Float32BufferAttribute(pt.map(() => r()), 4));
  const uH = { value: 900 }, grains = new THREE.Points(pg, new THREE.ShaderMaterial({ ...absorb, uniforms: { uT, uH, uFade },
    vertexShader: `attribute vec4 at,sd;uniform float uT,uH;varying float a;${SHEET}
      void main(){ float t=fract(at.w+uT*(.012+.02*sd.x)*(sd.y>.5?1.:-1.)),ang=t*6.2831853; vec3 e=vec3(1.24,.36,.27); vec3 p=vec3(sign(cos(ang))*pow(abs(cos(ang)),.5)*e.x,sign(sin(ang))*pow(abs(sin(ang)),.5)*e.y,(sd.z*2.-1.)*e.z); if(sd.w<.35)p*=vec3(sd.y,1.-sd.y*.4,1.);
        vec4 q=modelViewMatrix*vec4(sheet(at.xyz+p),1.); gl_Position=projectionMatrix*q; float d=-q.z; a=smoothstep(.10,.5,d)*(.4+.6*sd.x); gl_PointSize=min(40.,(.010+.014*sd.z)*uH*projectionMatrix[1][1]/max(d,.05)*.5); }`,
    fragmentShader: `varying float a;uniform float uFade;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(exp(-${STAIN}*smoothstep(1.,.1,d)*a*.55*uFade),1.);}` }));
  grains.frustumCulled = false; scene.add(grains);
  return { scene, background: 0xeff3f3, update({ t, height, u }) { uT.value = t; uH.value = height; uBack.value = 1 - smooth(u, .34, .72); } };
}
