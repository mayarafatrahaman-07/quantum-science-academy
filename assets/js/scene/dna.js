/* World 3: DNA inside the nucleus. Every sphere is a real atom of B-DNA, ray-traced on a small square,
   so the strands stay perfectly smooth however close the camera gets. */
import { THREE, rng } from './studio.js';
import { TURN, COUNT, DATA } from './dna-data.js';

export function buildDna({ tier }) {
  const high = tier === 'high', scene = new THREE.Scene(), raw = Uint8Array.from(atob(DATA), c => c.charCodeAt(0)), dv = new DataView(raw.buffer);
  const atom = []; for (let i = 0; i < COUNT; i++) { const o = i * 11, f = raw[o + 6]; atom.push({ p: new THREE.Vector3(dv.getInt16(o, true) / 100, dv.getInt16(o + 2, true) / 100, dv.getInt16(o + 4, true) / 100), e: f & 3, back: f & 4, sky: raw[o + 7] / 255, b: new THREE.Vector3(dv.getInt8(o + 8), dv.getInt8(o + 9), dv.getInt8(o + 10)).divideScalar(127) }); }
  const pos = [], look = [], sky = [], R = [1.8, 1.5, 1.55, 1.7], r = rng(12), q = new THREE.Quaternion(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1);
  // position, direction, turns before and after, spin, id
  const strand = (at, dir, from, to, spin, id, anchor) => {
    const d = new THREE.Vector3(...dir).normalize(), s = new THREE.Quaternion().setFromAxisAngle(up, spin); q.setFromUnitVectors(up, d).multiply(s);
    const o = new THREE.Vector3(...at); if (anchor !== undefined) { v.copy(atom[anchor].p).applyQuaternion(q); o.sub(v); }
    for (let n = from; n <= to; n++) atom.forEach((a, i) => {
      v.copy(a.p); v.z += n * TURN; v.applyQuaternion(q).add(o); const mine = anchor === i && !n ? 1 : 0;
      pos.push(v.x, v.y, v.z, R[a.e]); look.push(a.e + (a.back ? 4 : 0), id, mine); const b = a.b.clone().applyQuaternion(q); sky.push(b.x, b.y, b.z, a.sky);
    });
  };
  // the atom we fly to: an outer oxygen on the strand that crosses the middle, turned to face the camera
  let best = -1, far = 0; atom.forEach((a, i) => { const d = Math.hypot(a.p.x, a.p.y); if (a.e === 1 && a.back && Math.abs(a.p.z) < 6 && d > far) { far = d; best = i; } });
  const lean = [.42, 1, -.10], turn = new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(...lean).normalize()), ex = new THREE.Vector3(1, 0, 0).applyQuaternion(turn), ey = new THREE.Vector3(0, 1, 0).applyQuaternion(turn);
  strand([0, 0, 0], lean, -4, 4, Math.atan2(ey.z, ex.z) - Math.atan2(atom[best].p.y, atom[best].p.x) + .12, 0, best);
  strand([-24, 6, 47], [-.16, 1, .16], -3, 3, .4, 1); strand([27, -4, 30], [.20, 1, -.12], -3, 3, 2.1, 2);
  strand([44, 8, -26], [-.42, 1, .2], -4, 4, 1.2, 3); strand([-46, -6, -44], [.34, 1, -.2], -4, 4, .2, 4);
  if (high) { strand([22, 0, -92], [1, .34, .1], -5, 5, .8, 5); strand([-30, 20, -138], [.8, -1, .1], -5, 5, 2.4, 6); strand([78, 0, -120], [.12, 1, .3], -5, 5, 2.9, 7); strand([-88, 0, -104], [-.2, 1, .1], -5, 5, .1, 8); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
  g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(pos), 4)); g.setAttribute('look', new THREE.InstancedBufferAttribute(new Float32Array(look), 3)); g.setAttribute('sky', new THREE.InstancedBufferAttribute(new Float32Array(sky), 4));
  const u = { uT: { value: 0 }, uSwell: { value: 1 }, uOpen: { value: 0 }, uFog: { value: new THREE.Color(0x8fafc2) }, uFogD: { value: new THREE.Vector2(46, 210) }, uKey: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uPx: { value: new THREE.Vector2(1, 1) } };
  const SKY = 'vec3 air(float y){return mix(vec3(.110,.215,.300),vec3(.480,.630,.720),smoothstep(-.05,1.05,y));}';
  const sky2 = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'varying float y;void main(){y=uv.y;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: `varying float y;${SKY}void main(){gl_FragColor=vec4(air(y),1.);}` })); sky2.renderOrder = -10; sky2.frustumCulled = false; scene.add(sky2);
  const mat = new THREE.ShaderMaterial({ uniforms: u,
    vertexShader: `attribute vec4 at,sky;attribute vec3 look;uniform float uT,uSwell;varying vec3 vp,vc,b;varying float vr,sk,kind,mine;
      void main(){ vec3 c=at.xyz; float w=look.y*1.7; mine=look.z;
        c+=vec3(sin(c.y*.045+uT*.5+w),0.,cos(c.y*.05+uT*.42+w))*1.1*step(.5,look.y); // distant strands sway slowly
        vr=at.w*mix(1.,uSwell,mine); vec4 e=modelViewMatrix*vec4(c,1.); vc=e.xyz; float d=length(vc),k=d>vr*1.02?vr*d/sqrt(d*d-vr*vr):vr*6.;
        vec3 z=normalize(vc),x=normalize(cross(z,vec3(0.,1.,0.))),y=cross(x,z); vp=vc+(x*position.x+y*position.y)*k*1.01; b=mat3(viewMatrix)*sky.xyz; sk=sky.w; kind=look.x; gl_Position=projectionMatrix*vec4(vp,1.); if(vc.z>vr*.5)gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: `uniform vec3 uKey,uUp;uniform vec2 uFogD,uPx;${SKY}uniform float uOpen;uniform mat4 projectionMatrix;varying vec3 vp,vc,b;varying float vr,sk,kind,mine;
      void main(){ vec3 uFog=air(gl_FragCoord.y/uPx.y); vec3 D=normalize(vp); float h=dot(D,vc),q=h*h-dot(vc,vc)+vr*vr; if(q<0.)discard; float t=h-sqrt(q); if(t<.02)t=h+sqrt(q); vec3 P=D*t,N=(P-vc)/vr;
        vec4 cp=projectionMatrix*vec4(P,1.); gl_FragDepth=clamp(cp.z/cp.w*.5+.5,0.,1.);
        float kk=floor(kind+.5),e=mod(kk,4.),back=step(3.5,kk);
        vec3 bone=vec3(.87,.885,.89),ink=vec3(.055,.215,.345),sea=vec3(.235,.475,.620); // backbone porcelain, bases in two blues, phosphorus amber as in school models
        vec3 c=mix(mix(sea,ink,step(1.5,e)*step(e,2.5)),bone,back); if(e<.5)c=vec3(.80,.47,.19); if(e>.5&&e<1.5)c=mix(c,vec3(.76,.83,.87),.5);
        c=mix(c,vec3(.035,.300,.520),mine);
        float ao=clamp(sk+2.*dot(b,N),0.,1.4); ao=mix(ao*1.05+.05,1.,mine*.8);
        float key=max(dot(N,uKey),0.),wrap=max(dot(N,uKey)*.6+.4,0.),sky=.5+.5*dot(N,uUp); vec3 H=normalize(uKey-D); float sp=pow(max(dot(N,H),0.),48.)*.30,fr=pow(1.-max(-dot(N,D),0.),4.);
        vec3 col=c*(mix(vec3(.225,.275,.325),vec3(.68,.755,.82),sky)*ao+vec3(1.05,.98,.88)*(key*.55+wrap*.22)*smoothstep(.02,.42,ao))+(sp+fr*.26)*vec3(.86,.93,1.)*smoothstep(.05,.6,ao);
        float dist=length(P),f=smoothstep(uFogD.x,uFogD.y,dist); col=mix(col,uFog,1.-(1.-f)*(1.-f)); col=mix(col,uFog*1.02,smoothstep(9.,1.5,dist)*.55*(1.-mine));
        col=mix(col,vec3(.0065,.0165,.029),uOpen*mine); gl_FragColor=vec4(col,1.); }` });
  mat.extensions = {}; const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; scene.add(mesh);

  // loose molecules in the nuclear fluid, near, middle and far
  const N = high ? 420 : 140, p = [], s = []; for (let i = 0; i < N; i++) { p.push((r() - .5) * 170, (r() - .5) * 130, 88 - r() * 230); s.push(.35 + r() * .9, r() * 6.28); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); pg.setAttribute('s', new THREE.Float32BufferAttribute(s, 2)); const uH = { value: 900 };
  const motes = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: u.uT, uH }, vertexShader: `attribute vec2 s;uniform float uT,uH;varying float a;void main(){vec3 q=position+vec3(sin(uT*.6+s.y),cos(uT*.5+s.y*2.),sin(uT*.4+s.y*3.))*2.2;vec4 e=modelViewMatrix*vec4(q,1.);float d=-e.z;gl_Position=projectionMatrix*e;gl_PointSize=min(70.,s.x*uH*projectionMatrix[1][1]/max(d,1.)*.5);a=smoothstep(3.,16.,d)*smoothstep(210.,70.,d);}`, fragmentShader: `varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;float k=smoothstep(1.,.3,d)*.32*a;if(k<.004)discard;gl_FragColor=vec4(.90,.95,.98,k);}` }));
  motes.frustumCulled = false; scene.add(motes);
  const K = new THREE.Vector3(-.55, .72, .52).normalize(), U = new THREE.Vector3(0, 1, 0);
  return { scene, background: 0x8fafc2, update({ t, u: k, camera, height }) { u.uT.value = t; uH.value = height; u.uPx.value.set(1, height); const s = THREE.MathUtils.smoothstep(k, .52, .98); u.uSwell.value = 1 + s * s * 1.7; u.uOpen.value = THREE.MathUtils.smoothstep(k, .86, .99);
    u.uKey.value.copy(K).transformDirection(camera.matrixWorldInverse); u.uUp.value.copy(U).transformDirection(camera.matrixWorldInverse); } };
}
