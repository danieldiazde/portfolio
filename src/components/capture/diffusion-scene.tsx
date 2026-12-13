"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { MutableRefObject } from "react";
import * as THREE from "three";
import { bridge } from "./bridge";
import {
  sampleFigure,
  sampleProjectFigure,
  colorProjectFigure,
  PROJECT_GLOW,
  type ProjectFigure,
} from "./diffusion-shapes";
import { appliers, rng } from "./loop";

/** Figures the model "generates", one per segment. */
const N_FIG = 6;
const SEG = 6;
/** Seconds per loop: every figure once. */
export const DIFFUSION_T = N_FIG * SEG;
/** Seconds per camera revolution at 1x. */
export const ORBIT_T = 18;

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

const VERT = /* glsl */ `
attribute vec4 aSeed;
attribute vec3 aEps;
attribute vec3 aT0;
attribute vec3 aT1;
attribute vec3 aT2;
attribute vec3 aT3;
attribute vec3 aT4;
attribute vec3 aT5;
attribute vec3 aCol;
uniform float uCol;
uniform float uT;
uniform vec3 uCA[${N_FIG}];
uniform vec3 uCB[${N_FIG}];
uniform float uPxG;
uniform float uFocus;
uniform float uFade;
varying float vA;
varying vec3 vCol;

const float TAU = 6.2831853;
const float LOOP = ${DIFFUSION_T.toFixed(1)};
const float SEG = ${SEG.toFixed(1)};

vec3 tgt(int k){
  if (k == 0) return aT0; if (k == 1) return aT1; if (k == 2) return aT2;
  if (k == 3) return aT3; if (k == 4) return aT4; return aT5;
}
mat3 rotY(float a){ float c = cos(a), s = sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }

void main(){
  vec4 sd = aSeed;
  float t = uT;
  float ph = TAU * t / LOOP;
  int k = min(int(floor(t / SEG)), ${N_FIG - 1});
  float u = t - float(k) * SEG;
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
  // project figures carry their own colour per point, held much more saturated
  if (uCol > .5) { tint = aCol; lit = mix(vec3(1.), aCol, .82); vA *= 1.6; }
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
// project banners: their own two glow colours, much stronger than the hero's spots
uniform float uProj;
uniform vec3 uPA;
uniform vec3 uPB;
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
  col += spot * .085 * (1. - uProj);
  if (uProj > .5) {
    // project banners: a hazy daylight grade (warm sky, muted olive ground), with the
    // project's two colours washed through it, like an aerial shot at golden hour
    float y = vUv.y;
    float ar = uRes.x / uRes.y;
    // deep steel-blue water below, misty mauve horizon, warm peach haze above
    vec3 ground = vec3(.09, .13, .18), horizon = vec3(.40, .37, .41), sky = vec3(.66, .55, .51);
    col = mix(ground, horizon, smoothstep(.0, .6, y));
    col = mix(col, sky, smoothstep(.6, 1., y));
    // a soft sun glow breaking through the mist, top centre
    vec2 sp = p - vec2(.05 * ar, .42);
    col += vec3(.38, .30, .24) * exp(-dot(sp, sp) / .09);
    vec2 ca = vec2(-.42 * ar, .12), cb = vec2(.40 * ar, -.15);
    col += uPA * exp(-dot(p - ca, p - ca) / .35) * .3;
    col += uPB * exp(-dot(p - cb, p - cb) / .38) * .28;
    col *= 1. - .32 * dot(p / vec2(ar, 1.), p / vec2(ar, 1.)) * 2.2;
  }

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
uniform float uGrid;
void main(){
  vec2 g = vW.xz / .25;
  vec2 f = abs(fract(g) - .5);
  vec2 w = fwidth(g);
  float dotm = 1. - smoothstep(.0, 1.2 * max(w.x, w.y) + .02, length(f - .5));
  float fade = exp(-dot(vW.xz, vW.xz) * .09);
  // project banners: a faint survey grid under the figure, for a grounded, rendered look
  vec2 gl = abs(fract(vW.xz / .5) - .5) / fwidth(vW.xz / .5);
  float line = (1. - min(min(gl.x, gl.y), 1.)) * uGrid;
  gl_FragColor = vec4(vec3(.6, .7, 1.) * (dotm * .22 + line * .1) * fade, 1.);
}
`;

const N_DESK = 52000;
const N_MOB = 36000;

export function DiffusionScene({
  mobile,
  orbit,
  fade,
  backdrop = true,
  figure,
}: {
  mobile: boolean;
  /** Generate this project figure in every segment instead of the hero's six. */
  figure?: ProjectFigure;
  /** Draw the gradient + colour-spot backdrop (off for bakes: the site draws it natively). */
  backdrop?: boolean;
  /** Live mode: particle opacity 0..1 (hidden while the intro writes the name). */
  fade?: MutableRefObject<number>;
  /** Live mode: camera azimuth in radians, decoupled from the diffusion clock. */
  orbit?: MutableRefObject<number>;
}) {
  const { camera, size, gl } = useThree();
  const uniforms = useMemo(
    () => ({
      uT: { value: 0 },
      uPxG: { value: 1000 },
      uFocus: { value: 6 },
      uFade: { value: 1 },
      uCol: { value: figure ? 1 : 0 },
      uCA: { value: TINT_A.map((c) => new THREE.Vector3(...c)) },
      uCB: { value: TINT_B.map((c) => new THREE.Vector3(...c)) },
    }),
    [figure],
  );
  const bgU = useMemo(
    () => ({
      uT: { value: 0 },
      uOrb: { value: 0 },
      uRes: { value: new THREE.Vector2(16, 9) },
      uProj: { value: figure ? 1 : 0 },
      uPA: {
        value: new THREE.Vector3(
          ...(figure ? PROJECT_GLOW[figure][0] : [0, 0, 0]),
        ),
      },
      uPB: {
        value: new THREE.Vector3(
          ...(figure ? PROJECT_GLOW[figure][1] : [0, 0, 0]),
        ),
      },
    }),
    [figure],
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
        new THREE.BufferAttribute(
          figure
            ? sampleProjectFigure(figure, n, 51)
            : sampleFigure(k, n, 51 + k),
          3,
        ),
      );
    g.setAttribute(
      "aCol",
      new THREE.BufferAttribute(
        figure
          ? colorProjectFigure(
              figure,
              g.getAttribute("aT0").array as Float32Array,
            )
          : new Float32Array(n * 3),
        3,
      ),
    );
    return g;
  }, [n, figure]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      }),
    [uniforms],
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
        uniforms: { uGrid: { value: figure ? 1 : 0 } },
        vertexShader: FLOOR_VERT,
        fragmentShader: FLOOR_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        extensions: { derivatives: true } as never,
      }),
    [figure],
  );
  const mobRef = useRef(mobile);
  mobRef.current = mobile;
  const orbitRef = useRef(orbit);
  orbitRef.current = orbit;
  const fadeRef = useRef(fade);
  fadeRef.current = fade;

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const fn = (t: number) => {
      const tt = ((t % DIFFUSION_T) + DIFFUSION_T) % DIFFUSION_T;
      // baked loops make whole revolutions; live mode drives the azimuth itself
      // project banners hold a near-frontal three-quarter view, so wide figures read
      const th = figure
        ? 0.3
        : (orbitRef.current?.current ??
          (2 * Math.PI * Math.round(DIFFUSION_T / ORBIT_T) * tt) / DIFFUSION_T);
      const mob = mobRef.current;
      const fov = mob ? 44 : 30;
      cam.fov = fov;
      cam.aspect = size.width / size.height;
      cam.near = 0.1;
      cam.far = 100;
      cam.updateProjectionMatrix();
      // a gentle rise and fall as it circles
      const R = figure ? 5.4 : mob ? 7.2 : 5.9;
      const el = figure ? 0.24 : 0.3 + 0.06 * Math.sin(2 * th + 0.6);
      cam.position.set(
        R * Math.cos(el) * Math.sin(th),
        R * Math.sin(el),
        R * Math.cos(el) * Math.cos(th),
      );
      cam.lookAt(0, -0.1, 0);
      uniforms.uT.value = tt;
      uniforms.uFocus.value = R;
      uniforms.uFade.value = fadeRef.current?.current ?? 1;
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
  }, [camera, size, gl, uniforms, bgU, figure]);

  // live mode: publish where each particle is on screen right now, mirroring the vertex
  // shader exactly, so the intro can hand its particles over in motion
  const lastT = useRef(0);
  useEffect(() => {
    const fn = (t: number) => {
      lastT.current = ((t % DIFFUSION_T) + DIFFUSION_T) % DIFFUSION_T;
    };
    appliers.add(fn);
    return () => {
      appliers.delete(fn);
    };
  }, []);
  useEffect(() => {
    if (!orbit) return;
    const sd = geo.getAttribute("aSeed").array as Float32Array;
    const eps = geo.getAttribute("aEps").array as Float32Array;
    const tg = Array.from(
      { length: N_FIG },
      (_, k) => geo.getAttribute(`aT${k}`).array as Float32Array,
    );
    const v = new THREE.Vector3();
    const cl = (x: number) => Math.min(1, Math.max(0, x));
    bridge.count = n;
    bridge.project = (j, out) => {
      const t = lastT.current;
      const ph = (2 * Math.PI * t) / DIFFUSION_T;
      const k = Math.min(Math.floor(t / SEG), N_FIG - 1);
      const u = t - k * SEG;
      const [sx, sy, sz, sw] = [
        sd[j * 4],
        sd[j * 4 + 1],
        sd[j * 4 + 2],
        sd[j * 4 + 3],
      ];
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
  }, [orbit, geo, n, camera, size]);

  return (
    <>
      {backdrop && (
        <mesh material={bgMat} renderOrder={-10} frustumCulled={false}>
          <planeGeometry args={[2, 2]} />
        </mesh>
      )}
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
