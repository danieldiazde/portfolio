"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { MutableRefObject } from "react";
import {
  PARTICLE_FRAG,
  PARTICLE_VERT,
  DRIFT_FRAG,
  DRIFT_VERT,
  SKY_FRAG,
  SKY_VERT,
  TERRAIN_FRAG,
  TERRAIN_VERT,
} from "./shaders";

/** Mutable knobs the loaders drive each frame. tod: 0 = deep dusk, 1 = golden hour. */
export type DesertControls = { tod: number; exposure: number };

type Props = {
  controls: MutableRefObject<DesertControls>;
  onReady?: () => void;
  className?: string;
  /** Render a single static frame (debug stills). */
  still?: boolean;
  /** Debug: fix the scene clock (seconds) for deterministic stills. */
  time?: number;
};

const ORIGIN = new THREE.Vector2(140, -420);
const SUN_AZ = new THREE.Vector2(0.36, -0.93).normalize();
const FAR = 1500;

function buildTerrain(nx: number, nz: number) {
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
  const SEG = 12;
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
        inst[o++] = (c + Math.random() * 0.8) / sub;
        inst[o++] = Math.random();
      }
    }
  }
  g.setAttribute("aInst", new THREE.InstancedBufferAttribute(inst, 4));
  g.instanceCount = n;
  return g;
}

function World({
  controls,
  onReady,
  mobile,
  reduced,
  time,
}: {
  controls: MutableRefObject<DesertControls>;
  onReady?: () => void;
  mobile: boolean;
  reduced: boolean;
  time?: number;
}) {
  const { camera, size, gl, invalidate } = useThree();
  const frames = useRef(0);
  const readyRef = useRef(onReady);
  useEffect(() => {
    readyRef.current = onReady;
  }, [onReady]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOff: { value: new THREE.Vector2().copy(ORIGIN) },
      uSunDir: { value: new THREE.Vector3(0.5, 0.15, -0.8) },
      uExposure: { value: 1 },
      uPx: { value: 1000 },
      uInvProj: { value: new THREE.Matrix4() },
      uCamWorld: { value: new THREE.Matrix4() },
    }),
    [],
  );

  const terrainGeo = useMemo(
    () => (mobile ? buildTerrain(130, 170) : buildTerrain(300, 300)),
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
  const skyGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.BufferAttribute(
        new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]),
        3,
      ),
    );
    return g;
  }, []);
  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
        depthTest: false,
        depthWrite: false,
      }),
    [uniforms],
  );
  const particleGeo = useMemo(() => {
    const n = mobile ? 600 : 1500;
    const seed = new Float32Array(n * 4);
    for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(n * 3), 3),
    );
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
    return g;
  }, [mobile]);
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
  const driftGeo = useMemo(() => buildDrift(mobile ? 1 : 3), [mobile]);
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

  useEffect(
    () => () => {
      [
        terrainGeo,
        skyGeo,
        particleGeo,
        driftGeo,
        terrainMat,
        skyMat,
        particleMat,
        driftMat,
      ].forEach((d) => d.dispose());
    },
    [
      terrainGeo,
      skyGeo,
      particleGeo,
      driftGeo,
      terrainMat,
      skyMat,
      particleMat,
      driftMat,
    ],
  );

  useEffect(() => {
    invalidate();
  }, [size, invalidate]);

  useFrame((state) => {
    // Everything is a pure function of time: constant-velocity, frame-rate independent.
    const t = time ?? (reduced ? 6 : state.clock.elapsedTime + 6);
    const c = controls.current;

    uniforms.uTime.value = t;
    // forward crane move at constant speed, plus a slow smooth lateral sway (no linear segments)
    uniforms.uOff.value.set(
      ORIGIN.x +
        t * 0.3 +
        3.2 * Math.sin(t * 0.047) +
        1.4 * Math.sin(t * 0.083 + 1.1),
      ORIGIN.y - t * 0.9,
    );
    uniforms.uExposure.value = c.exposure;
    const e = -0.17 + 0.27 * c.tod;
    const ce = Math.cos(e);
    uniforms.uSunDir.value
      .set(SUN_AZ.x * ce, Math.sin(e), SUN_AZ.y * ce)
      .normalize();

    const cam = camera as THREE.PerspectiveCamera;
    const fov = mobile ? 52 : 38;
    if (cam.fov !== fov || cam.aspect !== size.width / size.height) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    const sway = Math.sin(t * 0.031) * 0.9 + Math.sin(t * 0.057 + 1) * 0.4;
    cam.position.set(
      sway,
      12.4 + Math.sin(t * 0.05) * 0.4 + Math.sin(t * 0.083 + 2) * 0.22,
      0,
    );
    cam.rotation.set(
      (mobile ? 0.01 : -0.075) +
        Math.sin(t * 0.037 + 0.4) * 0.011 +
        Math.sin(t * 0.061) * 0.006,
      (mobile ? -0.27 : -0.04) +
        Math.sin(t * 0.043) * 0.02 +
        Math.sin(t * 0.071 + 1.3) * 0.011,
      Math.sin(t * 0.029) * 0.004,
      "YXZ",
    );
    cam.updateMatrixWorld();
    uniforms.uInvProj.value.copy(cam.projectionMatrixInverse);
    uniforms.uCamWorld.value.copy(cam.matrixWorld);
    uniforms.uPx.value =
      (size.height * gl.getPixelRatio()) /
      (2 * Math.tan((fov * Math.PI) / 360));

    frames.current += 1;
    if (frames.current === 1 && reduced) invalidate();
    if (frames.current === 2) readyRef.current?.();
  });

  return (
    <>
      <mesh
        geometry={skyGeo}
        material={skyMat}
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

export function DesertScene({
  controls,
  onReady,
  className,
  still,
  time,
}: Props) {
  const reduced = !!useReducedMotion() || !!still;
  const [mobile] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 767px)").matches,
  );
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [tabOn, setTabOn] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([en]) => setVisible(en.isIntersecting),
      {
        threshold: 0,
      },
    );
    io.observe(el);
    const vis = () => setTabOn(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", vis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  const frameloop =
    !visible || !tabOn ? "never" : reduced ? "demand" : "always";

  return (
    <div
      ref={ref}
      className={className}
      style={{ position: "absolute", inset: 0 }}
    >
      <Canvas
        frameloop={frameloop}
        dpr={[1, mobile ? 1.25 : 1.75]}
        flat
        gl={{
          antialias: !mobile,
          alpha: false,
          powerPreference: "high-performance",
        }}
        camera={{
          fov: mobile ? 52 : 38,
          near: 0.3,
          far: 4000,
          position: [0, 12.4, 0],
        }}
      >
        <World
          controls={controls}
          onReady={onReady}
          mobile={mobile}
          reduced={reduced}
          time={time}
        />
      </Canvas>
    </div>
  );
}
