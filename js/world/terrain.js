// 天空、海面、地形、道路與植被
import * as T from '../../vendor/three.bundle.js';
import { height, coastDistance, roadDistance, flatness, fbm, noise, smooth, ROADS } from './geo.js';
import { M, curve } from './kit.js';

const GLSL_NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}`;

export function makeSky(env) {
  const mat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { uTop: env.top, uHor: env.horizon, uSun: env.sunDir, uSunCol: env.sunCol, uTime: env.time, uNight: env.night, uCloud: { value: .57 } },
    vertexShader: `varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 d;uniform vec3 uTop,uHor,uSun,uSunCol;uniform float uTime,uNight,uCloud;${GLSL_NOISE}
    void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(uHor,uTop,pow(y,.48));
      float s=max(dot(n,uSun),0.);c+=uSunCol*(pow(s,900.)*4.+pow(s,24.)*.22+pow(s,4.)*.07);
      if(n.y>.015){vec2 p=n.xz/(n.y+.12)*1.5+uTime*.006;float k=fb(p);float k2=fb(p+uSun.xz*.09);
        float a=smoothstep(uCloud-.06,uCloud+.22,k)*smoothstep(.015,.2,n.y);
        vec3 cc=mix(uHor*.82,vec3(1.)*mix(1.,.12,uNight),clamp(.62+(k-k2)*4.,0.,1.));cc=mix(cc,uSunCol,.12);c=mix(c,cc,a*.88);}
      if(uNight>.3&&n.y>.05){vec2 q=floor(n.xz/(n.y+.4)*260.);float st=step(.9965,h21(q));c+=st*uNight*.7;}
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  const m = new T.Mesh(new T.SphereGeometry(1900, 32, 20), mat); m.renderOrder = -1; m.frustumCulled = false; return m;
}

export function makeOcean(env) {
  const N = 256, R = 520, data = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const d = coastDistance((i + .5) / N * 2 * R - R, (j + .5) / N * 2 * R - R), k = (j * N + i) * 4;
    data[k] = Math.max(0, Math.min(255, 128 + d * 1.0)); data[k + 3] = 255;
  }
  const sdf = new T.DataTexture(data, N, N); sdf.magFilter = sdf.minFilter = T.LinearFilter; sdf.needsUpdate = true;
  const mat = new T.ShaderMaterial({
    transparent: true, uniforms: {
      uSdf: { value: sdf }, uTime: env.time, uSun: env.sunDir, uSunCol: env.sunCol, uHor: env.horizon, uTop: env.top, uFog: env.fog, uNight: env.night,
      uSurge: env.surge, uFogD: env.fogD, uOut: { value: new T.Vector2(-26, 88) }
    },
    vertexShader: `varying vec3 w;uniform float uTime,uSurge;void main(){vec4 p=modelMatrix*vec4(position,1.);
      p.y+=(sin(p.x*.05+uTime*.7)+sin(p.z*.07-uTime*.9+p.x*.02))*(.16+uSurge*.7)+uSurge*1.3;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec3 w;uniform sampler2D uSdf;uniform float uTime,uNight,uSurge,uFogD;uniform vec3 uSun,uSunCol,uHor,uTop,uFog;uniform vec2 uOut;${GLSL_NOISE}
    vec2 wave(vec2 p,vec2 d,float k,float s,float a){return d*cos(dot(p,d)*k+uTime*s)*k*a;}
    void main(){vec2 p=w.xz;vec2 uv=p/1040.+.5;float d=128.*2.;if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.)d=(.50196-texture2D(uSdf,uv).r)*255.;
      if(d<-14.)discard;
      vec3 V=cameraPosition-w;float dist=length(V);V/=dist;float far=smoothstep(60.,900.,dist);
      vec2 q=p+fb(p*.03)*9.;vec2 g=wave(q,normalize(vec2(.4,1.)),.32,1.5,.24)+wave(q,normalize(vec2(-.6,.8)),.55,2.1,.12)+wave(q,normalize(vec2(1.,.25)),.9,2.7,.06);
      float n1=vn(p*.9+uTime*vec2(.7,.5)),n2=vn(p*.9+vec2(5.3,1.7)-uTime*vec2(.4,.6)),n3=vn(p*2.3+uTime*.9);
      g+=(vec2(n1,n2)-.5)*.55+(n3-.5)*.16;g*=mix(1.,.22,far)*(1.+uSurge*1.2);
      vec3 N=normalize(vec3(-g.x,1.,-g.y));float f=.03+.97*pow(1.-max(dot(N,V),0.),5.);
      float dep=smoothstep(0.,80.,d+fb(p*.02)*22.-10.);
      vec3 sh=vec3(.16,.66,.62),md=vec3(.03,.35,.46),dp=vec3(.012,.13,.27);
      vec3 c=dep<.4?mix(sh,md,dep/.4):mix(md,dp,(dep-.4)/.6);c*=mix(1.,.13,uNight);c*=.72+.4*max(uSun.y,.12);
      vec3 Rv=reflect(-V,N);Rv.y=abs(Rv.y);vec3 sky=mix(uHor,uTop,pow(Rv.y,.5));c=mix(c,sky,f*.85);
      float sp=pow(max(dot(Rv,uSun),0.),mix(260.,90.,far));c+=uSunCol*sp*mix(1.6,.5,far);
      float fo=smoothstep(.62,.86,sin(d*.42-uTime*.75+fb(p*.09)*6.)*.5+.5)*smoothstep(13.,1.,d)*(.35+.65*fb(p*.35+uTime*.1));
      fo+=smoothstep(2.6,.2,d)*.55;fo+=uSurge*smoothstep(.62,.8,fb(p*.06+uTime*.12))*.7*smoothstep(90.,0.,d);
      vec2 o=p-uOut;float jet=exp(-pow(o.x+sin(o.y*.1+uTime*.4)*2.,2.)/(20.+max(o.y,0.)*1.4))*smoothstep(-4.,2.,o.y)*smoothstep(62.,6.,o.y);
      fo+=jet*smoothstep(.42,.7,fb(vec2(p.x*.4,p.y*.18-uTime*.9)))*.75;
      c=mix(c,vec3(.95,.98,.97)*mix(1.,.2,uNight),clamp(fo,0.,.9));
      float a=mix(.72,1.,smoothstep(0.,16.,d));a=max(a,fo);
      float fg=1.-exp(-pow(dist*uFogD,2.));c=mix(c,uFog,fg);gl_FragColor=vec4(c,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  const g = new T.PlaneGeometry(3600, 3600, 180, 180); g.rotateX(-Math.PI / 2);
  const m = new T.Mesh(g, mat); m.renderOrder = 1; return m;
}

export function makeTerrain() {
  const W = 1040, seg = 260, geo = new T.PlaneGeometry(W, W + 160, seg, seg); geo.rotateX(-Math.PI / 2); geo.translate(60, 0, -90);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new T.Color();
  const C = s => new T.Color(s), sand = C('#efdfb4'), wet = C('#c9b98c'), grass = C('#8fae5a'), dry = C('#b9b06a'), wood = C('#4a7a42'), rock = C('#94897a'), sea = C('#cbbf95'), plant = C('#b6b3a2'), reef = C('#9a8f7c');
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals(); const n = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = coastDistance(x, z), f = fbm(x * .035, z * .035), f2 = noise(x * .21, z * .21);
    if (d < 0) c.copy(wet).lerp(sea, .5);
    else {
      c.copy(grass).lerp(dry, smooth(.4, .68, f)); c.lerp(wood, smooth(6, 20, y) * .85 + smooth(.5, .7, noise(x * .03 + 5, z * .03)) * .35 * smooth(40, 90, d));
      c.lerp(rock, smooth(.86, .68, n.getY(i)) * .85);
      const beach = x > 96 && x < 235 ? 27 : 9;                      // 南灣沙灘較寬
      c.lerp(x > 96 && x < 235 || x < -60 && x > -245 && z > 180 ? sand : reef, 1 - smooth(beach * .65, beach, d + f2 * 4)); c.lerp(wet, (1 - smooth(0, 4, d)) * .6);
      if (Math.abs(x - 20) < 80 && Math.abs(z + 2) < 70) { const [k] = flatness(x, z); c.lerp(plant, k * .8 * smooth(4, 12, d)); }
    }
    c.multiplyScalar(.9 + f2 * .16); col.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.receiveShadow = true; m.name = 'terrain'; return m;
}

export function ribbon(pts, width, mat, lift = .3) {
  const c = curve(pts.map(([x, z]) => [x, 0, z])), n = Math.ceil(c.getLength() / 3), pos = [], uv = [], idx = [], P = new T.Vector3(), Q = new T.Vector3();
  for (let i = 0; i <= n; i++) {
    c.getPointAt(i / n, P); c.getTangentAt(i / n, Q); const nx = -Q.z, nz = Q.x;
    const y = Math.max(height(P.x, P.z), height(P.x + nx * width / 2, P.z + nz * width / 2), height(P.x - nx * width / 2, P.z - nz * width / 2)) + lift;
    pos.push(P.x + nx * width / 2, y, P.z + nz * width / 2, P.x - nx * width / 2, y, P.z - nz * width / 2); uv.push(0, i / 2, 1, i / 2);
    if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new T.Mesh(g, mat); m.receiveShadow = true; return m;
}

export function makeRoads() {
  const g = new T.Group();
  const side = M.asphalt.clone(); side.side = T.DoubleSide; const ln = M.line.clone(); ln.side = T.DoubleSide; const yl = M.yellow.clone(); yl.side = T.DoubleSide;
  for (const [k, pts] of Object.entries(ROADS)) {
    const w = k === 'r26' ? 6.4 : 4.4; g.add(ribbon(pts, w + 1, ln, .32), ribbon(pts, w, side, .4), ribbon(pts, .28, yl, .48));
  }
  return g;
}

export function makeVegetation(lite) {
  const g = new T.Group(), o = new T.Object3D(), rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const spots = [], palms = [], want = lite ? 1100 : 2400; let guard = 0;
  while (spots.length < want && guard++ < 30000) {
    const x = -330 + rnd() * 780, z = -600 + rnd() * 860, d = coastDistance(x, z);
    if (d < 14 || (x > 92 && x < 250 && d < 52) || roadDistance(x, z) < 9 || flatness(x, z)[0] > .12 || fbm(x * .035, z * .035) + rnd() * .25 < .52) continue;
    spots.push([x, height(x, z), z, .8 + rnd() * 1.1]);
  }
  for (let i = 0; i < 70; i++) { const x = 100 + rnd() * 130, z = 8 + rnd() * 34, d = coastDistance(x, z); if (d > 24 && d < 44 && roadDistance(x, z) > 5) palms.push([x, height(x, z), z, .8 + rnd() * .5]); }
  for (const [x, z] of [[-30, -60], [-22, -60], [8, -60], [16, -60], [30, -60], [-120, 84], [-88, 98], [-126, 108], [-40, -196], [28, -200], [90, -140], [96, -96]]) palms.push([x, height(x, z), z, 1]);
  const inst = (geo, mat, list, place) => {
    const m = new T.InstancedMesh(geo, mat, list.length);
    list.forEach((s, i) => { place(o, s, i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (mat.userData.vary) m.setColorAt(i, new T.Color().setHSL(.26 + noise(i * .7, 3) * .08, .42, .17 + noise(i * 1.3, 9) * .13)); });
    m.castShadow = !lite; m.receiveShadow = true; g.add(m); return m;
  };
  const crown = new T.IcosahedronGeometry(2.1, 1), cp = crown.attributes.position;
  for (let i = 0; i < cp.count; i++) { const k = .82 + noise(cp.getX(i) * 2 + 3, cp.getZ(i) * 2 + cp.getY(i)) * .4; cp.setXYZ(i, cp.getX(i) * k, cp.getY(i) * k * .86, cp.getZ(i) * k); } crown.computeVertexNormals();
  const leaf = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .95, flatShading: true }); leaf.userData.vary = 1;
  inst(crown, leaf, spots, (o, s, i) => { o.position.set(s[0], s[1] + 2.1 * s[3], s[2]); o.scale.setScalar(s[3]); o.rotation.set(0, i, 0); });
  inst(new T.CylinderGeometry(.14, .3, 7, 6).translate(0, 3.5, 0), M.trunk, palms, (o, s, i) => { o.position.set(s[0], s[1], s[2]); o.scale.setScalar(s[3]); o.rotation.set(.06 * Math.sin(i), i, .08); });
  const fr = []; for (let i = 0; i < 9; i++) { const f = new T.PlaneGeometry(.75, 3.6, 1, 5); f.rotateX(-Math.PI / 2); f.translate(0, 0, 1.8); const a = f.attributes.position; for (let k = 0; k < a.count; k++) { const z = a.getZ(k); a.setY(k, z * .34 - z * z * .2); } f.rotateY(i * .698); fr.push(f.toNonIndexed()); }
  const fg = T.mergeGeometries(fr); fg.computeVertexNormals(); const pm = M.palm.clone(); pm.side = T.DoubleSide;
  inst(fg, pm, palms, (o, s, i) => { o.position.set(s[0] - .5 * s[3], s[1] + 6.9 * s[3], s[2]); o.scale.setScalar(s[3]); o.rotation.set(0, i, 0); });
  return g;
}
