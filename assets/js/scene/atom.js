/* World 4: one atom. The points are sampled from |psi|² of real hydrogen-like 2p and 3d orbitals, so the shape
   you see is where an electron is likely to be found. The two tones are the two signs of the wavefunction. */
import { THREE, rng, smooth } from './studio.js';

/* Radius in Bohr radii. r²|R(r)|² is a gamma distribution: r⁴e^(-r) for 2p and r⁶e^(-2r/3) for 3d (Z = 1). */
export function sampleOrbital(kind, n, seed = 7) {
  const r = rng(seed), out = new Float32Array(n * 4), gamma = k => { let p = 1; for (let i = 0; i < k; i++) p *= 1 - r(); return -Math.log(p); };
  const shape = { '2pz': c => c * c, '2px': (c, s, a) => (s * Math.cos(a)) ** 2, '3dz2': c => ((3 * c * c - 1) / 2) ** 2, '3dx2y2': (c, s, a) => (s * s * Math.cos(2 * a)) ** 2, '3dxz': (c, s, a) => (2 * s * c * Math.cos(a)) ** 2 }[kind];
  const sign = { '2pz': c => c, '2px': (c, s, a) => Math.cos(a), '3dz2': c => 3 * c * c - 1, '3dx2y2': (c, s, a) => Math.cos(2 * a), '3dxz': (c, s, a) => c * Math.cos(a) }[kind], d = kind[0] === '3';
  for (let i = 0; i < n; i++) { let c, s, a; do { c = r() * 2 - 1; s = Math.sqrt(1 - c * c); a = r() * Math.PI * 2; } while (shape(c, s, a) < r()); const R = d ? gamma(7) * 1.5 : gamma(5); out.set([R * s * Math.cos(a), R * c, R * s * Math.sin(a), Math.sign(sign(c, s, a)) || 1], i * 4); }
  return out;
}

export function buildAtom({ tier, scale = 1 }) {
  const high = tier === 'high', scene = new THREE.Scene(), n = Math.round((high ? 38000 : 14000) * scale), clouds = [];
  const u = { uT: { value: 0 }, uH: { value: 900 }, uGrow: { value: 1 }, uLight: { value: 0 }, uSize: { value: high ? 1 : 1.25 }, uGain: { value: 1 }, uNear: { value: 1 }, uHaze: { value: 0 } };
  const add = (kind, count, tone, rot, size, seed) => {
    const d = sampleOrbital(kind, count, seed), g = new THREE.BufferGeometry(), p = new Float32Array(count * 3), s = new Float32Array(count), r = rng(seed + 1), k = new Float32Array(count);
    for (let i = 0; i < count; i++) { p.set(d.subarray(i * 4, i * 4 + 3), i * 3); s[i] = d[i * 4 + 3]; k[i] = r(); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('sg', new THREE.BufferAttribute(s, 1)); g.setAttribute('rd', new THREE.BufferAttribute(k, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { ...u, uA: { value: new THREE.Color(tone[0]) }, uB: { value: new THREE.Color(tone[1]) }, uPx: { value: size } },
      vertexShader: `attribute float sg,rd;uniform float uT,uH,uGrow,uSize,uPx,uGain,uNear,uHaze;uniform vec3 uA,uB;varying vec3 c;varying float soft;
        void main(){ vec3 p=position; float r=length(p); vec3 n=p/max(r,.001);
          // two slow waves: one travels outward, one crosses the cloud
          float w=sin(r*.62-uT*1.25+sg*1.5708),x=sin(dot(p,vec3(.17,.21,-.12))-uT*.9); p+=n*(w*.42+x*.26)+vec3(sin(uT*.7+rd*40.),cos(uT*.6+rd*70.),sin(uT*.5+rd*90.))*.16; p*=uGrow;
          vec4 e=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*e; float d=-e.z,px=uPx*uSize*(.55+.9*rd*rd)*uH*projectionMatrix[1][1]/max(d,.4)*.5,hz=step(.80,rd)*uHaze; // one point in five becomes soft glow in the resting hero
          float near=smoothstep(.6*uNear,5.*uNear,d); gl_PointSize=clamp(px*(1.+hz*7.),1.,46.); soft=smoothstep(5.,26.,px);
          float glow=.34+.66*(.5+.5*w)*(.6+.4*x); c=mix(uB,uA,step(0.,sg))*glow*near*uGain*mix(1.,.16,soft)*min(1.,px*px)*mix(1.,.55,smoothstep(26.,62.,d))*mix(1.,.058,hz); }`,
      fragmentShader: `varying vec3 c;varying float soft;void main(){float d=length(gl_PointCoord-.5)*2.;float a=mix(smoothstep(1.,.25,d),smoothstep(1.,.75,d)*.75+.25*smoothstep(.98,.9,d)*smoothstep(.75,.92,d),soft);gl_FragColor=vec4(c*a,1.);}` });
    const o = new THREE.Points(g, m); o.frustumCulled = false; o.rotation.set(...rot); clouds.push(o); return o;
  };
  const root = new THREE.Group(); scene.add(root);
  root.add(add('3dx2y2', Math.round(n * .56), [0x46aee3, 0xf7ba70], [1.15, .35, .5], .085, 11), add('3dz2', Math.round(n * .20), [0x3594cd, 0xefac62], [.5, .2, -.95], .075, 23), add('2pz', Math.round(n * .24), [0xf4fbff, 0x9fd8f3], [.25, .1, .35], .050, 31));
  // the nucleus: the light that opens the homepage
  const core = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uLight: u.uLight },
    vertexShader: 'uniform float uLight;varying vec2 q;void main(){q=position.xy*2.;vec4 e=modelViewMatrix*vec4(0.,0.,0.,1.);e.xy+=position.xy*(2.2+uLight*uLight*95.);gl_Position=projectionMatrix*e;}',
    fragmentShader: 'uniform float uLight;varying vec2 q;void main(){float d=length(q);float a=exp(-d*d*9.)*(.9+uLight*3.)+.5*exp(-d*d*2.6)*uLight*2.2;a*=smoothstep(1.,.6,d);gl_FragColor=vec4(mix(vec3(.95,.52,.16),vec3(1.,.992,.98),smoothstep(.02,.75,a))*a,1.);}' }));
  core.frustumCulled = false; root.add(core);
  return { scene, background: 0x07121b, root, clouds, core, uniforms: u, update({ t, u: k, height }) { u.uT.value = t; u.uH.value = height; if (k !== undefined) { u.uGrow.value = .72 + .28 * smooth(k, -.10, .35); u.uGain.value = smooth(k, -.09, .10); u.uLight.value = smooth(k, .62, 1.0); } } };
}
