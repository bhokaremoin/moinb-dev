import {
  AdditiveBlending,
  CatmullRomCurve3,
  Group,
  MathUtils,
  Mesh,
  NormalBlending,
  ShaderMaterial,
  TubeGeometry,
  Vector3,
} from "three";

import { mergeMeshes } from "../scene-kit/merge-meshes";
import { glowing, metal, roundedBox } from "../scene-kit/mesh-builders";

const CORE_RADIUS = 0.013;
const GLOW_RADIUS = 0.11;
const PIECES_PER_UNIT = 12;
const HEIGHT_SAMPLES = 400;
const POD_COUNT = 7;
const POD_LAPS_PER_SECOND = 0.011;
const FORWARD = new Vector3(1, 0, 0);

const VERTEX_SHADER = `
  varying float along;
  varying float facing;
  void main() {
    along = uv.x;
    facing = max(normalize(normalMatrix * normal).z, 0.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  varying float along;
  varying float facing;
  uniform float seconds, reached, daylight, cableLength;
  void main() {
    float lit = smoothstep(reached + 0.012, reached - 0.01, along);
    float beat = fract(along * cableLength * 0.16 - seconds * 0.16);
    float pulse = smoothstep(0.86, 0.95, beat) * smoothstep(1.0, 0.95, beat) * lit;
    float fromTip = (along - reached) * cableLength * 1.4;
    float tip = exp(-fromTip * fromTip);
    #ifdef IS_GLOW
      float strength = lit * 0.1 + pulse * 0.4 + tip * 0.5;
      gl_FragColor = vec4(mix(vec3(0.42, 0.55, 1.0), vec3(0.75, 0.92, 1.0), max(pulse, tip)),
        pow(facing, 2.5) * strength * (1.0 - daylight * 0.7));
    #else
      vec3 unlit = mix(vec3(0.2, 0.26, 0.5), vec3(0.62, 0.69, 0.86), daylight);
      vec3 on = mix(vec3(0.42, 0.55, 1.0), vec3(0.2, 0.32, 0.86), daylight);
      vec3 bright = mix(vec3(0.75, 0.92, 1.0), vec3(0.1, 0.55, 0.95), daylight);
      gl_FragColor = vec4(mix(mix(unlit, on, lit), bright, max(pulse, tip)), mix(0.5, 1.0, lit));
    #endif
  }
`;

export type Cable = {
  group: Group;
  lay: (route: Vector3[]) => void;
  /** How far along the cable (0 to 1) it comes down to this height. */
  shareAtHeight: (height: number) => number;
  update: (seconds: number, reached: number, daylight: number) => void;
};

function createPod(): Group {
  const pod = new Group();
  pod.add(
    roundedBox([0.17, 0.075, 0.075], 0.03, metal("#c6cfe4", 0.3), [0, 0, 0]),
    roundedBox([0.05, 0.08, 0.08], 0.02, glowing("#4cc4ff", 1), [0.03, 0, 0]),
  );
  return mergeMeshes(pod);
}

/** The line that joins every station. It is lit as far as the visitor has read. */
export function createCable(): Cable {
  const uniforms = {
    seconds: { value: 0 },
    reached: { value: 0 },
    daylight: { value: 0 },
    cableLength: { value: 1 },
  };
  const material = (isGlow: boolean) =>
    new ShaderMaterial({
      uniforms,
      defines: isGlow ? { IS_GLOW: "" } : {},
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: isGlow ? AdditiveBlending : NormalBlending,
    });
  const core = new Mesh(new TubeGeometry(), material(false));
  const glow = new Mesh(new TubeGeometry(), material(true));
  const pods = Array.from({ length: POD_COUNT }, createPod);
  const group = new Group();
  group.add(core, glow, ...pods);

  let curve = new CatmullRomCurve3([new Vector3(), new Vector3(0, -1, 0)]);
  let heights: number[] = [];

  return {
    group,
    lay: (route) => {
      curve = new CatmullRomCurve3(route, false, "centripetal");
      const length = curve.getLength();
      const pieces = Math.round(length * PIECES_PER_UNIT);
      core.geometry.dispose();
      glow.geometry.dispose();
      core.geometry = new TubeGeometry(curve, pieces, CORE_RADIUS, 6);
      glow.geometry = new TubeGeometry(curve, pieces, GLOW_RADIUS, 10);
      uniforms.cableLength.value = length;
      heights = curve.getSpacedPoints(HEIGHT_SAMPLES).map((point) => point.y);
    },
    shareAtHeight: (height) => {
      const sample = heights.findIndex((sampled) => sampled <= height);
      return sample === -1 ? 1 : sample / HEIGHT_SAMPLES;
    },
    update: (seconds, reached, daylight) => {
      uniforms.seconds.value = seconds;
      // Past both ends, so the bright tip is hidden before the start and after the end.
      uniforms.reached.value = MathUtils.lerp(-0.01, 1.02, reached);
      uniforms.daylight.value = daylight;
      pods.forEach((pod, index) => {
        const along = (seconds * POD_LAPS_PER_SECOND + index / POD_COUNT) % 1;
        pod.visible = along < reached;
        if (!pod.visible) return;
        pod.position.copy(curve.getPointAt(along));
        pod.quaternion.setFromUnitVectors(FORWARD, curve.getTangentAt(along));
      });
    },
  };
}
