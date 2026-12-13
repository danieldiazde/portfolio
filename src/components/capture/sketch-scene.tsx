"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { COMMON, SKY } from "@/components/desert/shaders";
import {
  DesertGround,
  applyShared,
  makeDesertUniforms,
} from "@/components/desert/desert-scene";
import { appliers, phase, rng } from "./loop";
import { sampleShape } from "./sketch-shapes";

const VERT = /* glsl */ `
${COMMON}
attribute vec4 aSeed;
attribute vec3 aT0;
attribute vec3 aT1;
attribute vec3 aT2;
uniform float uT;
uniform float uPxG;
uniform float uFocus;
uniform vec3 uC;
uniform float uS;
varying float vA;
varying float vGlow;

vec3 tgt(int k){ return k == 0 ? aT0 : (k == 1 ? aT1 : aT2); }
float arriveT(int k, float s){ return 4.*float(k) + .25 + 1.0*s; }
float leaveT(int k, float s){ return 4.*float(k) + 3.25 + .6*s; }

vec3 curl(float f, vec4 sd){
  float a = f*6.2831853;
  return vec3(sin(a*1.0 + sd.x*40.), cos(a*1.0 + sd.y*40.)*.6, sin(a*1.0 + sd.z*40. + 1.3));
}

void main(){
  vec4 sd = aSeed;
  float t = uT;
  float arr0 = arriveT(0, sd.x);
  float tt = t < arr0 ? t + 12. : t;
  vec3 wind = normalize(vec3(-.92, .12, .38));
  vec3 P = tgt(0);
  float fl = 0.;
  for(int k = 0; k < 3; k++){
    int kn = k == 2 ? 0 : k + 1;
    float sk = clamp(.5 + tgt(k).x*.28 + (sd.y-.5)*.5, 0., 1.);
    float sa = sd.x;
    float a0 = arriveT(k, sa), l0 = leaveT(k, sk);
    float a1 = (k == 2 ? 12. : 0.) + arriveT(kn, sa);
    if(tt >= a0 && tt <= l0){ P = tgt(k); fl = 0.; }
    else if(tt > l0 && tt < a1){
      float f = (tt - l0)/(a1 - l0);
      vec3 X = tgt(k), Y = tgt(kn);
      float D = 1.3 + 1.7*sd.w;
      vec3 m0 = wind*D, m1 = wind*D;
      float f2 = f*f, f3 = f2*f;
      P = (2.*f3 - 3.*f2 + 1.)*X + (f3 - 2.*f2 + f)*m0 + (-2.*f3 + 3.*f2)*Y + (f3 - f2)*m1;
      float bump = sin(f*3.14159265);
      P += curl(f, sd) * bump * (.2 + .3*sd.w);
      fl = bump;
    }
  }
  float th = uPh;
  P += .012*vec3(sin(th*3. + sd.x*40.), sin(th*3. + sd.y*40.), sin(th*3. + sd.z*40.)) * (1. - fl);
  vec3 wp = uC + P*uS;
  vec4 mv = viewMatrix * vec4(wp, 1.);
  gl_Position = projectionMatrix * mv;
  float depth = -mv.z;
  float coc = abs(depth - uFocus)/uFocus;
  float base = (.052 + .034*sd.w) * uPxG / depth;
  float size = base * (1. + 3.2*coc) * (1. + .3*fl);
  gl_PointSize = clamp(size, 1.2, 14.*uPxG/1000.);
  vA = (.8 + .35*sd.w) / (1. + 5.*coc*coc) * (1. - .1*fl) * min(1., size/1.2);
  vec3 V = normalize(cameraPosition - wp);
  vGlow = pow(max(dot(-V, normalize(uSunDir)), 0.), 3.);
}
`;

const FRAG = /* glsl */ `
${COMMON}
${SKY}
varying float vA;
varying float vGlow;
void main(){
  vec2 c = gl_PointCoord - .5;
  float d = length(c)*2.;
  float m = exp(-d*d*2.2);
  vec3 col = vec3(1., .90, .70) * (1.05 + 1.1*vGlow) + vec3(.6,.2,.02)*.15;
  gl_FragColor = vec4(finish(col*.9), vA * m);
}
`;

const N_DESK = 15000;
const N_MOB = 10500;

export function SketchScene({ mobile }: { mobile: boolean }) {
  const { camera, size, gl } = useThree();
  const uniforms = useMemo(
    () => ({
      ...makeDesertUniforms(0.55),
      uDith: { value: 0 },
      uT: { value: 0 },
      uPxG: { value: 1000 },
      uFocus: { value: 40 },
      uC: { value: new THREE.Vector3(3, 16.6, -36) },
      uS: { value: 8.5 },
    }),
    [],
  );
  const n = mobile ? N_MOB : N_DESK;
  const geo = useMemo(() => {
    const r = rng(21);
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(n * 3), 3),
    );
    const sd = new Float32Array(n * 4);
    for (let i = 0; i < sd.length; i++) sd[i] = r();
    g.setAttribute("aSeed", new THREE.BufferAttribute(sd, 4));
    // each structure is sampled once; grain i keeps its own target in each
    g.setAttribute("aT0", new THREE.BufferAttribute(sampleShape(0, n, 31), 3));
    g.setAttribute("aT1", new THREE.BufferAttribute(sampleShape(1, n, 32), 3));
    g.setAttribute("aT2", new THREE.BufferAttribute(sampleShape(2, n, 33), 3));
    return g;
  }, [n]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
      }),
    [uniforms],
  );
  const mobRef = useRef(mobile);
  mobRef.current = mobile;

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const look = new THREE.Vector3();
    const fn = (t: number) => {
      const th = phase(t);
      const mob = mobRef.current;
      const fov = mob ? 50 : 38;
      cam.fov = fov;
      cam.aspect = size.width / size.height;
      cam.near = 0.3;
      cam.far = 4000;
      cam.updateProjectionMatrix();
      const C = uniforms.uC.value;
      // slow orbit around the structures
      const phi = 0.24 * Math.sin(th + 0.3) + 0.05 * Math.sin(2 * th + 1);
      const R = 36;
      cam.position.set(
        C.x + R * Math.sin(phi) + (mob ? 0 : 0),
        12 + 0.5 * Math.sin(th + 1.2),
        C.z + R * Math.cos(phi),
      );
      look.set(C.x - (mob ? 0 : 6.5), C.y - 1.0, C.z);
      cam.lookAt(look);
      uniforms.uT.value = ((t % 12) + 12) % 12;
      uniforms.uFocus.value = R;
      uniforms.uS.value = mob ? 6.2 : 8.5;
      const pr = gl.getPixelRatio();
      uniforms.uPxG.value =
        (size.height * pr) / (2 * Math.tan((fov * Math.PI) / 360));
      applyShared(uniforms, t, cam, size.height, pr);
    };
    appliers.add(fn);
    return () => {
      appliers.delete(fn);
    };
  }, [camera, size, gl, uniforms]);

  return (
    <>
      <DesertGround
        uniforms={uniforms}
        mobile={mobile}
        calm
        ownCamera={false}
        particles={1500}
      />
      <points
        geometry={geo}
        material={mat}
        frustumCulled={false}
        renderOrder={4}
      />
    </>
  );
}
