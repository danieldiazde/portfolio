"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { appliers, phase, rng } from "@/components/capture/loop";
import {
  DRIFT_FRAG,
  DRIFT_VERT,
  PARTICLE_FRAG,
  PARTICLE_VERT,
  SKY_FRAG,
  SKY_VERT,
  TERRAIN_FRAG,
  TERRAIN_VERT,
} from "./shaders";

const ORIGIN = new THREE.Vector2(140, -420);
export const SUN_AZ = new THREE.Vector2(0.36, -0.93).normalize();
const FAR = 1500;

export function buildTerrain(nx: number, nz: number) {
  const pos = new Float32Array((nx + 1) * (nz + 1) * 3);
  let o = 0;
  for (let j = 0; j <= nz; j++) {
    const s = j / nz;
    const dist = -14 + (FAR + 14) * (0.12 * s + 0.88 * s * s * s);
    const hw = 16 + Math.max(dist, 0) * 1.15;
    for (let i = 0; i <= nx; i++) {
      pos[o++] = (i / nx) * 2 * hw - hw;
      pos[o++] = 0;
      pos[o++] = -dist;
    }
  }
  const idx = new Uint32Array(nx * nz * 6);
  let q = 0;
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      const b = a + 1;
      const c = a + nx + 1;
      const d = c + 1;
      idx[q++] = a;
      idx[q++] = c;
      idx[q++] = b;
      idx[q++] = b;
      idx[q++] = c;
      idx[q++] = d;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

const DRIFT_NN = 8;
const DRIFT_NM = 14;

function buildDrift(sub: number) {
  const rand = rng(11);
  const SEG = 16;
  const pos = new Float32Array((SEG + 1) * 2 * 3);
  for (let i = 0; i <= SEG; i++) {
    for (let j = 0; j < 2; j++) {
      const o = (i * 2 + j) * 3;
      pos[o] = i / SEG;
      pos[o + 1] = j === 0 ? -1 : 1;
    }
  }
  const idx: number[] = [];
  for (let i = 0; i < SEG; i++) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  const n = DRIFT_NN * DRIFT_NM * sub;
  const inst = new Float32Array(n * 4);
  let o = 0;
  for (let a = 0; a < DRIFT_NN; a++) {
    for (let b = 0; b < DRIFT_NM; b++) {
      for (let c = 0; c < sub; c++) {
        inst[o++] = a;
        inst[o++] = b;
        inst[o++] = (c + rand() * 0.8) / sub;
        inst[o++] = rand();
      }
    }
  }
  g.setAttribute("aInst", new THREE.InstancedBufferAttribute(inst, 4));
  g.instanceCount = n;
  return g;
}

export type DesertUniforms = ReturnType<typeof makeDesertUniforms>;

export function makeDesertUniforms(amp = 1) {
  return {
    uPh: { value: 0 },
    uAmp: { value: amp },
    uDith: { value: 0.03 },
    uOff: { value: new THREE.Vector2().copy(ORIGIN) },
    uSunDir: { value: new THREE.Vector3(0.5, 0.15, -0.8) },
    uExposure: { value: 1 },
    uPx: { value: 1000 },
    uInvProj: { value: new THREE.Matrix4() },
    uCamWorld: { value: new THREE.Matrix4() },
  };
}

/** Golden-hour final state: sun elevation for tod = 1. */
const E = -0.17 + 0.27;

/** Sets the sun + per-frame uniforms that are pure functions of loop time. */
export function applyShared(
  u: DesertUniforms,
  t: number,
  cam: THREE.PerspectiveCamera,
  height: number,
  pixelRatio: number,
) {
  const th = phase(t);
  u.uPh.value = th;
  u.uExposure.value = 1;
  const ce = Math.cos(E);
  u.uSunDir.value.set(SUN_AZ.x * ce, Math.sin(E), SUN_AZ.y * ce).normalize();
  cam.updateMatrixWorld();
  u.uInvProj.value.copy(cam.projectionMatrixInverse);
  u.uCamWorld.value.copy(cam.matrixWorld);
  u.uPx.value =
    (height * pixelRatio) / (2 * Math.tan((cam.fov * Math.PI) / 360));
}

export function makeSky(u: DesertUniforms) {
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    "position",
    new THREE.BufferAttribute(
      new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]),
      3,
    ),
  );
  const m = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    depthTest: false,
    depthWrite: false,
  });
  return { g, m };
}

/**
 * The desert (terrain, sky, ground grains, crest spindrift). Everything is a
 * pure function of t with period T, so frame(t) == frame(t + T).
 */
export function DesertGround({
  uniforms,
  mobile,
  calm = false,
  ownCamera = true,
  particles = 7000,
}: {
  uniforms: DesertUniforms;
  mobile: boolean;
  calm?: boolean;
  ownCamera?: boolean;
  particles?: number;
}) {
  const { camera, size, gl } = useThree();
  const stateRef = useRef({ mobile, ownCamera });
  stateRef.current = { mobile, ownCamera };

  const terrainGeo = useMemo(
    () => (mobile ? buildTerrain(420, 560) : buildTerrain(640, 560)),
    [mobile],
  );
  const terrainMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: TERRAIN_VERT,
        fragmentShader: TERRAIN_FRAG,
        side: THREE.DoubleSide,
      }),
    [uniforms],
  );
  const sky = useMemo(() => makeSky(uniforms), [uniforms]);
  const particleGeo = useMemo(() => {
    const rand = rng(5);
    const seed = new Float32Array(particles * 4);
    for (let i = 0; i < seed.length; i++) seed[i] = rand();
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(particles * 3), 3),
    );
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
    return g;
  }, [particles]);
  const particleMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: PARTICLE_VERT,
        fragmentShader: PARTICLE_FRAG,
        transparent: true,
        depthWrite: false,
      }),
    [uniforms],
  );
  const driftGeo = useMemo(() => buildDrift(mobile ? 3 : 5), [mobile]);
  const driftMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: DRIFT_VERT,
        fragmentShader: DRIFT_FRAG,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        defines: { NN: `${DRIFT_NN}.0`, NM: `${DRIFT_NM}.0`, CELL: "36.0" },
      }),
    [uniforms],
  );

  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const fn = (t: number) => {
      const th = phase(t);
      const mob = stateRef.current.mobile;
      uniforms.uAmp.value = calm ? 0.55 : 1;
      // the world slides under the camera on a small closed loop
      uniforms.uOff.value.set(
        ORIGIN.x + 0.9 * Math.sin(th + 1) + 0.5 * Math.sin(2 * th + 0.3),
        ORIGIN.y - 2.4 * Math.sin(th),
      );
      if (stateRef.current.ownCamera) {
        const fov = mob ? 52 : 38;
        cam.fov = fov;
        cam.aspect = size.width / size.height;
        cam.near = 0.3;
        cam.far = 4000;
        cam.updateProjectionMatrix();
        cam.position.set(
          0.7 * Math.sin(th + 0.4) + 0.25 * Math.sin(2 * th + 1),
          12.4 + 0.35 * Math.sin(th + 0.9) + 0.15 * Math.sin(2 * th + 2),
          0,
        );
        cam.rotation.set(
          (mob ? 0.01 : -0.075) +
            0.008 * Math.sin(th + 0.4) +
            0.004 * Math.sin(2 * th),
          (mob ? -0.27 : -0.04) +
            0.016 * Math.sin(th + 1.1) +
            0.008 * Math.sin(2 * th + 0.3),
          0.003 * Math.sin(th),
          "YXZ",
        );
      }
      applyShared(uniforms, t, cam, size.height, gl.getPixelRatio());
    };
    appliers.add(fn);
    return () => {
      appliers.delete(fn);
    };
  }, [camera, size, gl, uniforms, calm]);

  return (
    <>
      <mesh
        geometry={sky.g}
        material={sky.m}
        frustumCulled={false}
        renderOrder={-2}
      />
      <mesh
        geometry={terrainGeo}
        material={terrainMat}
        frustumCulled={false}
        renderOrder={-1}
      />
      <points
        geometry={particleGeo}
        material={particleMat}
        frustumCulled={false}
        renderOrder={1}
      />
      <mesh
        geometry={driftGeo}
        material={driftMat}
        frustumCulled={false}
        renderOrder={2}
      />
    </>
  );
}
