"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { COMMON, SKY } from "@/components/desert/shaders";
import {
  applyShared,
  buildTerrain,
  makeDesertUniforms,
  makeSky,
  type DesertUniforms,
} from "@/components/desert/desert-scene";
import { appliers, phase, T } from "./loop";
import { descend, flankStart, LOSS_GLSL } from "./loss-field";

const VERT = /* glsl */ `
${COMMON}
${LOSS_GLSL}
varying vec3 vWorld;
void main(){
  vec3 p = position;
  p.y = lossH(p.xz);
  vWorld = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}
`;

const FRAG = /* glsl */ `
${COMMON}
${SKY}
${LOSS_GLSL}
uniform float uLinePx;
varying vec3 vWorld;

float isoline(float v, float widthPx){
  float w = max(fwidth(v), 1e-5);
  float d = abs(fract(v - .5) - .5) / w;       // px distance to nearest line
  float l = 1. - clamp(d - (widthPx*.5 - .5), 0., 1.);
  return l * (1. - smoothstep(.22, .5, w));     // fade out when lines get denser than ~3px
}

void main(){
  vec3 V = cameraPosition - vWorld;
  float dist = length(V); V /= dist;
  vec2 e = vec2(.08, 0.);
  float h = vWorld.y;
  float hx = lossH(vWorld.xz + e.xy), hz = lossH(vWorld.xz + e.yx);
  vec3 n = normalize(vec3(h - hx, e.x, h - hz));
  vec3 L = normalize(uSunDir);
  float k = dayK();
  vec3 sc = sunColor(k);

  // dark warm matte surface, faintly rim-lit by the low sun
  float diff = max(dot(n, L), 0.);
  vec3 base = vec3(.020, .0105, .0085);
  vec3 col = base * (.5 + 2.2*diff*sc) + sc * vec3(.5,.22,.1) * pow(1. - max(dot(n, V), 0.), 3.) * .035;

  // contour lines: every line a soft glow, every 5th brighter
  float DL = 1.0;
  float v1 = h / DL, v5 = h / (5.*DL);
  float lw = uLinePx;
  float l1 = isoline(v1, lw);
  float l5 = isoline(v5, lw*1.6);
  float g1 = isoline(v1, lw*4.)*.18 + isoline(v5, lw*7.)*.22;
  vec3 lineCol = vec3(1., .80, .52);
  float strength = l1*.34 + l5*.95;
  float lit = .65 + .6*smoothstep(.0, 1., diff);
  col += lineCol * (strength*1.15 + g1*.8) * lit;

  // aerial perspective towards the glowing horizon
  float hd = .8 + 1.2*exp(-max(h, 0.)*.2);
  float fogD = 1. - exp(-pow(dist*.00125, 1.45) * hd);
  vec3 fd = normalize(vec3(-V.x, .015, -V.z));
  col = mix(col, skyFog(fd), fogD);
  col = finish(col);
  col += (hash21(gl_FragCoord.xy) - .5) * .03;
  gl_FragColor = vec4(col, 1.);
}
`;

const RIB_VERT = /* glsl */ `
attribute float aA;
attribute float aU;
varying float vA;
varying float vU;
void main(){
  vA = aA; vU = aU;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
}
`;
const RIB_FRAG = /* glsl */ `
varying float vA;
varying float vU;
void main(){
  float across = 1. - abs(vU);
  float core = pow(across, 1.8);
  float halo = across;
  vec3 col = mix(vec3(1., .55, .18), vec3(1., .9, .6), core);
  gl_FragColor = vec4(col * (.5 + 1.5*core), vA * (.3*halo + .85*core));
}
`;
const HEAD_VERT = /* glsl */ `
attribute float aS;
attribute float aA;
varying float vA;
void main(){
  vec4 mv = viewMatrix * vec4(position, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aS;
  vA = aA;
}
`;
const HEAD_FRAG = /* glsl */ `
varying float vA;
void main(){
  float d = length(gl_PointCoord - .5)*2.;
  float a = exp(-d*d*5.) + .35*exp(-d*d*1.4);
  vec3 col = mix(vec3(1., .62, .22), vec3(1., .96, .78), exp(-d*d*9.));
  gl_FragColor = vec4(col, a * vA * smoothstep(1., .7, d));
}
`;

const TRAIL_N = 110;
const RATE = 30;
const STARTS: [number, number, number][] = [
  [...flankStart(1, 1), 1],
  [...flankStart(0, -1), 2],
  [...flankStart(6, -1), 3],
];
const OFFSETS = [0, 4, 8];
const DUR = 8;
const DESC = 6;

export function LossScene({ mobile }: { mobile: boolean }) {
  const { camera, size, gl } = useThree();
  const uniforms = useMemo(() => {
    const u = makeDesertUniforms();
    return { ...u, uLinePx: { value: 1.4 } };
  }, []);
  const sky = useMemo(() => makeSky(uniforms as DesertUniforms), [uniforms]);
  const terrain = useMemo(
    () => buildTerrain(mobile ? 380 : 640, 560),
    [mobile],
  );
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: VERT,
        fragmentShader: FRAG,
        side: THREE.DoubleSide,
      }),
    [uniforms],
  );
  const paths = useMemo(
    () => STARTS.map(([x, z, s]) => descend(x, z, DESC * RATE + 1, s * 977)),
    [],
  );
  const ribbons = useMemo(
    () =>
      paths.map(() => {
        const g = new THREE.BufferGeometry();
        const nv = TRAIL_N * 2;
        g.setAttribute(
          "position",
          new THREE.BufferAttribute(new Float32Array(nv * 3), 3),
        );
        g.setAttribute(
          "aA",
          new THREE.BufferAttribute(new Float32Array(nv), 1),
        );
        g.setAttribute(
          "aU",
          new THREE.BufferAttribute(new Float32Array(nv), 1),
        );
        const idx: number[] = [];
        for (let i = 0; i < TRAIL_N - 1; i++) {
          const a = i * 2;
          idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
        g.setIndex(idx);
        return g;
      }),
    [paths],
  );
  const ribMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: RIB_VERT,
        fragmentShader: RIB_FRAG,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    [],
  );
  const headGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(9), 3),
    );
    g.setAttribute("aS", new THREE.BufferAttribute(new Float32Array(3), 1));
    g.setAttribute("aA", new THREE.BufferAttribute(new Float32Array(3), 1));
    return g;
  }, []);
  const headMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: HEAD_VERT,
        fragmentShader: HEAD_FRAG,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  const mobRef = useRef(mobile);
  mobRef.current = mobile;

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const tmpP = new THREE.Vector3();
    const sample = (path: Float32Array, f: number, out: THREE.Vector3) => {
      const n = path.length / 3 - 1;
      const c = Math.min(Math.max(f, 0), n);
      const i = Math.min(Math.floor(c), n - 1);
      const r = c - i;
      out.set(
        path[i * 3] * (1 - r) + path[(i + 1) * 3] * r,
        path[i * 3 + 1] * (1 - r) + path[(i + 1) * 3 + 1] * r,
        path[i * 3 + 2] * (1 - r) + path[(i + 1) * 3 + 2] * r,
      );
    };
    const fn = (t: number) => {
      const th = phase(t);
      const mob = mobRef.current;
      const fov = mob ? 52 : 38;
      cam.fov = fov;
      cam.aspect = size.width / size.height;
      cam.near = 0.3;
      cam.far = 4000;
      cam.updateProjectionMatrix();
      cam.position.set(
        1.8 * Math.sin(th + 0.5) + 0.7 * Math.sin(2 * th),
        30 + 1.2 * Math.sin(th + 1.7) + 0.4 * Math.sin(2 * th + 0.6),
        22 + 2.5 * Math.sin(th + 2.2),
      );
      cam.rotation.set(
        (mob ? -0.2 : -0.17) + 0.006 * Math.sin(th + 0.4),
        (mob ? -0.3 : -0.06) +
          0.025 * Math.sin(th + 1.1) +
          0.01 * Math.sin(2 * th),
        0.002 * Math.sin(th),
        "YXZ",
      );
      applyShared(
        uniforms as DesertUniforms,
        t,
        cam,
        size.height,
        gl.getPixelRatio(),
      );
      const pr = gl.getPixelRatio();
      uniforms.uLinePx.value = 1.25 * pr;
      const focal = size.height / (2 * Math.tan((fov * Math.PI) / 360));
      const hp = headGeo.getAttribute("position") as THREE.BufferAttribute;
      const hs = headGeo.getAttribute("aS") as THREE.BufferAttribute;
      const ha = headGeo.getAttribute("aA") as THREE.BufferAttribute;
      const side = new THREE.Vector3();
      const tan = new THREE.Vector3();
      const view = new THREE.Vector3();
      const a = new THREE.Vector3();
      const b = new THREE.Vector3();
      paths.forEach((path, j) => {
        const tau = (((t - OFFSETS[j]) % T) + T) % T;
        const g = ribbons[j];
        const rp = g.getAttribute("position") as THREE.BufferAttribute;
        const ra = g.getAttribute("aA") as THREE.BufferAttribute;
        const ru = g.getAttribute("aU") as THREE.BufferAttribute;
        if (tau >= DUR) {
          for (let i = 0; i < TRAIL_N * 2; i++) ra.setX(i, 0);
          ra.needsUpdate = true;
          ha.setX(j, 0);
          ha.needsUpdate = true;
          return;
        }
        const fade =
          Math.min(1, tau / 0.7) *
          (1 - THREE.MathUtils.smoothstep(tau, 6.6, 8));
        const headF = Math.min(tau, DESC) * RATE;
        sample(path, headF, tmpP);
        const settle = THREE.MathUtils.smoothstep(tau, DESC - 0.6, DESC + 0.2);
        // head
        hp.setXYZ(j, tmpP.x, tmpP.y + 0.9, tmpP.z);
        const pulse =
          tau > DESC ? Math.sin(Math.min(1, (tau - DESC) / 1.4) * Math.PI) : 0;
        const dist = cam.position.distanceTo(tmpP);
        hs.setX(
          j,
          (70 + 80 * pulse + 14 * settle) *
            pr *
            Math.min(1.8, 70 / Math.max(dist, 20) + 0.5),
        );
        ha.setX(j, fade * (0.8 + 0.5 * pulse));
        hp.needsUpdate = hs.needsUpdate = ha.needsUpdate = true;
        // ribbon: TRAIL_N samples back from the head, newest first
        for (let i = 0; i < TRAIL_N; i++) {
          const age = i * 0.06; // seconds behind the head
          const f = headF - age * RATE;
          sample(path, f, a);
          sample(path, f - 0.6, b);
          a.y += 0.8;
          b.y += 0.8;
          tan.subVectors(a, b);
          if (tan.lengthSq() < 1e-8) tan.set(1, 0, 0);
          tan.normalize();
          view.subVectors(cam.position, a);
          const d = view.length();
          side.crossVectors(tan, view.divideScalar(d)).normalize();
          const taper = 1 - i / TRAIL_N;
          const wdt = ((11 * d) / focal) * (0.35 + 0.65 * Math.sqrt(taper));
          rp.setXYZ(
            i * 2,
            a.x - side.x * wdt,
            a.y - side.y * wdt,
            a.z - side.z * wdt,
          );
          rp.setXYZ(
            i * 2 + 1,
            a.x + side.x * wdt,
            a.y + side.y * wdt,
            a.z + side.z * wdt,
          );
          const al = Math.exp(-age / 1.6) * fade * (f < 0 ? 0 : 1);
          ra.setX(i * 2, al);
          ra.setX(i * 2 + 1, al);
          ru.setX(i * 2, -1);
          ru.setX(i * 2 + 1, 1);
        }
        rp.needsUpdate = ra.needsUpdate = ru.needsUpdate = true;
      });
    };
    appliers.add(fn);
    return () => {
      appliers.delete(fn);
    };
  }, [camera, size, gl, uniforms, paths, ribbons, headGeo]);

  return (
    <>
      <mesh
        geometry={sky.g}
        material={sky.m}
        frustumCulled={false}
        renderOrder={-2}
      />
      <mesh
        geometry={terrain}
        material={mat}
        frustumCulled={false}
        renderOrder={-1}
      />
      {ribbons.map((g, i) => (
        <mesh
          key={i}
          geometry={g}
          material={ribMat}
          frustumCulled={false}
          renderOrder={2}
        />
      ))}
      <points
        geometry={headGeo}
        material={headMat}
        frustumCulled={false}
        renderOrder={3}
      />
    </>
  );
}
