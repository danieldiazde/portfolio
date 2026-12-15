"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { MutableRefObject } from "react";
import * as THREE from "three";
import { bridge } from "./bridge";
import { sampleFigure } from "./diffusion-shapes";
import { appliers, rng } from "./loop";
import { loopT, N_FIG, SEG } from "./diffusion-loop";

/** Per-figure tint, a two-tone gradient across the figure (mixed with white light). */
const TINT_A = [
  [0.35, 0.85, 1.0],
  [0.32, 0.45, 1.0],
  [0.68, 0.45, 1.0],
  [0.3, 1.0, 0.78],
  [1.0, 0.42, 0.78],
  [0.38, 0.55, 1.0],
];
const TINT_B = [
  [0.7, 0.45, 1.0],
  [1.0, 0.45, 0.78],
  [0.35, 0.85, 1.0],
  [0.35, 0.55, 1.0],
  [1.0, 0.68, 0.38],
  [0.35, 0.95, 0.95],
];

/** The particles' vertex shader, for a loop opened by `rest` seconds of pure noise. */
const vert = (rest: number) => /* glsl */ `
attribute vec4 aSeed;
attribute vec3 aEps;
attribute vec3 aT0;
attribute vec3 aT1;
attribute vec3 aT2;
attribute vec3 aT3;
attribute vec3 aT4;
attribute vec3 aT5;
uniform float uT;
uniform vec3 uCA[${N_FIG}];
uniform vec3 uCB[${N_FIG}];
uniform float uPxG;
uniform float uFocus;
uniform float uFade;
varying float vA;
varying vec3 vCol;

const float TAU = 6.2831853;
const float LOOP = ${loopT(rest).toFixed(2)};
const float SEG = ${SEG.toFixed(1)};
const float REST = ${rest.toFixed(2)};

vec3 tgt(int k){
  if (k == 0) return aT0; if (k == 1) return aT1; if (k == 2) return aT2;
  if (k == 3) return aT3; if (k == 4) return aT4; return aT5;
}
mat3 rotY(float a){ float c = cos(a), s = sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }

void main(){
  vec4 sd = aSeed;
  float t = uT;
  float ph = TAU * t / LOOP;
  // the figures follow the rest that opens the loop; during it u < 0, so nothing is
  // generated yet and every point is pure noise
  float tf = t - REST;
  int k = min(int(floor(max(tf, 0.) / SEG)), ${N_FIG - 1});
  float u = tf - float(k) * SEG;
  vec3 X0 = tgt(k);

  // reverse process (noise -> figure), hold, forward process (figure -> noise)
  float d = .45 * sd.x;
  float sIn = clamp((u - .15 - d) / 2.6, 0., 1.);
  float sOut = clamp((u - 4.35 - .55 * sd.y) / (SEG - 4.35 - .55 * sd.y - .02), 0., 1.);
  float s = sIn * (1. - sOut);
  s = s * s * (3. - 2. * s);
  // sqrt(abar) and sqrt(1 - abar) on a cosine schedule: a rotation from noise to signal
  float a = sin(s * 1.5707963);
  float b = cos(s * 1.5707963);

  // the noise sample drifts as a slowly turning Gaussian cloud
  vec3 E = rotY(-ph + sd.z * .2) * aEps * .62;
  E += .05 * vec3(sin(ph * 5. + sd.x * 40.), sin(ph * 4. + sd.y * 40.), sin(ph * 6. + sd.z * 40.));
  // Langevin jitter, strongest while noisy
  vec3 J = vec3(sin(ph * 23. + sd.w * 60.), sin(ph * 19. + sd.x * 60.), sin(ph * 29. + sd.y * 60.));
  vec3 P = a * X0 + b * E + J * (.035 * b * b);
  P += .004 * vec3(sin(ph * 7. + sd.x * 30.), sin(ph * 7. + sd.y * 30.), sin(ph * 7. + sd.z * 30.));

  // a pulse of activation sweeps through each figure while it is held
  float sweep = mix(-1.6, 1.6, clamp((u - 2.5) / 2.2, 0., 1.));
  float pulse = exp(-pow((X0.x - sweep) / .16, 2.)) * a * a;

  vec4 mv = modelViewMatrix * vec4(P, 1.);
  gl_Position = projectionMatrix * mv;
  float depth = -mv.z;
  float coc = abs(depth - uFocus) / uFocus;
  float base = (.0042 + .003 * sd.w) * uPxG / depth;
  float size = base * (1. + 3. * coc);
  gl_PointSize = clamp(size, 1., 9. * uPxG / 1000.);
  float shrink = min(1., size / 1.4);
  vA = uFade * (.34 + .22 * sd.w) / (1. + 6. * coc * coc) * shrink * mix(1.7, 1.25, a) * (1. + 2.2 * pulse);
  float g = clamp(.5 + .38 * X0.x + .3 * X0.y, 0., 1.);
  vec3 tint = mix(uCA[k], uCB[k], g);
  vec3 lit = mix(vec3(1., .98, .96), tint, .42);
  vec3 noise = mix(vec3(.5, .6, 1.), mix(uCA[k], uCB[k], sd.z), .45);
  vCol = mix(noise, lit, a * a) + tint * pulse * .9;
}
`;

const FRAG = /* glsl */ `
varying float vA;
varying vec3 vCol;
void main(){
  vec2 c = gl_PointCoord - .5;
  float d2 = dot(c, c) * 4.;
  float m = exp(-d2 * 7.) + .12 * exp(-d2 * 1.6);
  gl_FragColor = vec4(vCol * vA * m, 1.);
}
`;

/** Full-screen backdrop: near-black with a faint cool center and film grain (no banding in the encode). */
const BG_VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, .9999, 1.); }
`;
const BG_FRAG = /* glsl */ `
varying vec2 vUv;
uniform float uT;
uniform float uOrb;
uniform vec2 uRes;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 p = (vUv - .5) * vec2(uRes.x / uRes.y, 1.);
  float r = length(p);
  vec3 col = mix(vec3(.030, .034, .048), vec3(.006, .006, .009), smoothstep(0., .95, r));
  // a few deep colour spots, shifting against the orbit for a sense of depth
  vec3 spot = vec3(0.);
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    float o = uOrb * (.6 + .25 * fi) + fi * 1.7;
    vec2 c = vec2(.62 * sin(o), .26 * cos(o * .7 + fi)) * vec2(uRes.x / uRes.y, 1.) * .8;
    vec3 sc = i == 0 ? vec3(.16, .2, .75) : i == 1 ? vec3(.45, .15, .7) : i == 2 ? vec3(.05, .45, .55) : vec3(.6, .14, .4);
    float rr = .22 + .08 * fi;
    spot += sc * exp(-dot(p - c, p - c) / (rr * rr));
  }
  col += spot * .085;

  // static dither: breaks up banding without adding per-frame noise the encoder must pay for
  col += (h(gl_FragCoord.xy) - .5) * .008;
  gl_FragColor = vec4(col, 1.);
}
`;

/** A faint floor of dots under the figure, so the orbit reads as motion in space. */
const FLOOR_VERT = /* glsl */ `
varying vec3 vW;
void main(){ vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }
`;
const FLOOR_FRAG = /* glsl */ `
varying vec3 vW;
void main(){
  vec2 g = vW.xz / .25;
  vec2 f = abs(fract(g) - .5);
  vec2 w = fwidth(g);
  float dotm = 1. - smoothstep(.0, 1.2 * max(w.x, w.y) + .02, length(f - .5));
  float fade = exp(-dot(vW.xz, vW.xz) * .09);
  gl_FragColor = vec4(vec3(.6, .7, 1.) * dotm * .22 * fade, 1.);
}
`;

const N_DESK = 52000;
const N_MOB = 36000;

export function DiffusionScene({
  mobile,
  orbit,
  fade,
  rest = 0,
}: {
  mobile: boolean;
  /**
   * Seconds of pure noise that open every loop, before the first figure (live, the
   * intro writes the name over them each time round).
   */
  rest?: number;
  /** Particle opacity 0..1 (hidden while the intro writes the name). */
  fade: MutableRefObject<number>;
  /** Camera azimuth in radians, decoupled from the diffusion clock. */
  orbit: MutableRefObject<number>;
}) {
  const { camera, size, gl } = useThree();
  const uniforms = useMemo(
    () => ({
      uT: { value: 0 },
      uPxG: { value: 1000 },
      uFocus: { value: 6 },
      uFade: { value: 1 },
      uCA: { value: TINT_A.map((c) => new THREE.Vector3(...c)) },
      uCB: { value: TINT_B.map((c) => new THREE.Vector3(...c)) },
    }),
    [],
  );
  const bgU = useMemo(
    () => ({
      uT: { value: 0 },
      uOrb: { value: 0 },
      uRes: { value: new THREE.Vector2(16, 9) },
    }),
    [],
  );
  const n = mobile ? N_MOB : N_DESK;
  const geo = useMemo(() => {
    const r = rng(41);
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(n * 3), 3),
    );
    const sd = new Float32Array(n * 4);
    for (let i = 0; i < sd.length; i++) sd[i] = r();
    g.setAttribute("aSeed", new THREE.BufferAttribute(sd, 4));
    const eps = new Float32Array(n * 3);
    for (let i = 0; i < eps.length; i++) {
      // Box-Muller
      const u1 = Math.max(r(), 1e-6);
      eps[i] = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * r());
    }
    g.setAttribute("aEps", new THREE.BufferAttribute(eps, 3));
    for (let k = 0; k < N_FIG; k++)
      g.setAttribute(
        `aT${k}`,
        new THREE.BufferAttribute(sampleFigure(k, n, 51 + k), 3),
      );
    return g;
  }, [n]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: vert(rest),
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      }),
    [uniforms, rest],
  );
  const bgMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: bgU,
        vertexShader: BG_VERT,
        fragmentShader: BG_FRAG,
        depthWrite: false,
        depthTest: false,
      }),
    [bgU],
  );
  const floorMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: FLOOR_VERT,
        fragmentShader: FLOOR_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        extensions: { derivatives: true } as never,
      }),
    [],
  );
  const mobRef = useRef(mobile);
  mobRef.current = mobile;
  const orbitRef = useRef(orbit);
  orbitRef.current = orbit;
  const fadeRef = useRef(fade);
  fadeRef.current = fade;

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const L = loopT(rest);
    const fn = (t: number) => {
      const tt = ((t % L) + L) % L;
      const th = orbitRef.current.current;
      const mob = mobRef.current;
      const fov = mob ? 44 : 30;
      cam.fov = fov;
      cam.aspect = size.width / size.height;
      cam.near = 0.1;
      cam.far = 100;
      cam.updateProjectionMatrix();
      // a gentle rise and fall as it circles
      const R = mob ? 7.2 : 5.9;
      const el = 0.3 + 0.06 * Math.sin(2 * th + 0.6);
      cam.position.set(
        R * Math.cos(el) * Math.sin(th),
        R * Math.sin(el),
        R * Math.cos(el) * Math.cos(th),
      );
      cam.lookAt(0, -0.1, 0);
      // the intro projects its grains with this camera before the frame is rendered, so
      // its matrices must match this frame now (lookAt leaves them a frame behind)
      cam.updateMatrixWorld();
      uniforms.uT.value = tt;
      uniforms.uFocus.value = R;
      uniforms.uFade.value = fadeRef.current.current;
      const pr = gl.getPixelRatio();
      uniforms.uPxG.value =
        (size.height * pr) / (2 * Math.tan((fov * Math.PI) / 360));
      bgU.uT.value = tt;
      bgU.uOrb.value = th;
      bgU.uRes.value.set(size.width, size.height);
    };
    appliers.add(fn);
    return () => {
      appliers.delete(fn);
    };
  }, [camera, size, gl, uniforms, bgU, rest]);

  // publish where each particle is on screen right now, mirroring the vertex
  // shader exactly, so the intro can hand its particles over in motion
  const lastT = useRef(0);
  useEffect(() => {
    const L = loopT(rest);
    const fn = (t: number) => {
      lastT.current = ((t % L) + L) % L;
    };
    appliers.add(fn);
    return () => {
      appliers.delete(fn);
    };
  }, [rest]);
  useEffect(() => {
    const sd = geo.getAttribute("aSeed").array as Float32Array;
    const eps = geo.getAttribute("aEps").array as Float32Array;
    const tg = Array.from(
      { length: N_FIG },
      (_, k) => geo.getAttribute(`aT${k}`).array as Float32Array,
    );
    const v = new THREE.Vector3();
    const cl = (x: number) => Math.min(1, Math.max(0, x));
    const L = loopT(rest);
    bridge.count = n;
    bridge.project = (j, out) => {
      const t = lastT.current;
      const ph = (2 * Math.PI * t) / L;
      const tf = t - rest;
      const k = Math.min(Math.floor(Math.max(tf, 0) / SEG), N_FIG - 1);
      const u = tf - k * SEG;
      // read singly: this runs for every grain, every frame of the hand-off and re-form
      const sx = sd[j * 4];
      const sy = sd[j * 4 + 1];
      const sz = sd[j * 4 + 2];
      const sw = sd[j * 4 + 3];
      const sIn = cl((u - 0.15 - 0.45 * sx) / 2.6);
      const o = 4.35 + 0.55 * sy;
      const sOut = cl((u - o) / (SEG - o - 0.02));
      let q = sIn * (1 - sOut);
      q = q * q * (3 - 2 * q);
      const a = Math.sin((q * Math.PI) / 2);
      const b = Math.cos((q * Math.PI) / 2);
      const r = -ph + sz * 0.2;
      const c = Math.cos(r);
      const s = Math.sin(r);
      const ex = eps[j * 3] * 0.62;
      const ey = eps[j * 3 + 1] * 0.62;
      const ez = eps[j * 3 + 2] * 0.62;
      const jj = 0.035 * b * b;
      const X = tg[k];
      v.set(
        a * X[j * 3] +
          b * (c * ex + s * ez + 0.05 * Math.sin(ph * 5 + sx * 40)) +
          jj * Math.sin(ph * 23 + sw * 60) +
          0.004 * Math.sin(ph * 7 + sx * 30),
        a * X[j * 3 + 1] +
          b * (ey + 0.05 * Math.sin(ph * 4 + sy * 40)) +
          jj * Math.sin(ph * 19 + sx * 60) +
          0.004 * Math.sin(ph * 7 + sy * 30),
        a * X[j * 3 + 2] +
          b * (-s * ex + c * ez + 0.05 * Math.sin(ph * 6 + sz * 40)) +
          jj * Math.sin(ph * 29 + sy * 60) +
          0.004 * Math.sin(ph * 7 + sz * 30),
      );
      v.project(camera);
      if (v.z > 1) return false;
      out[0] = ((v.x + 1) / 2) * size.width;
      out[1] = ((1 - v.y) / 2) * size.height;
      return true;
    };
    return () => {
      bridge.project = null;
      bridge.count = 0;
    };
  }, [orbit, geo, n, camera, size, rest]);

  return (
    <>
      <mesh material={bgMat} renderOrder={-10} frustumCulled={false}>
        <planeGeometry args={[2, 2]} />
      </mesh>
      <mesh
        material={floorMat}
        rotation-x={-Math.PI / 2}
        position-y={-1.45}
        renderOrder={1}
      >
        <planeGeometry args={[14, 14]} />
      </mesh>
      <points
        geometry={geo}
        material={mat}
        frustumCulled={false}
        renderOrder={4}
      />
    </>
  );
}
