import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  Points,
  ShaderMaterial,
  Vector3,
} from "three";

import type { Planet } from "./background-timeline";
import { planetMiddle } from "./sky";

const NEAREST = 8;
const DEPTH = 110;

const VERTEX_SHADER = `
  attribute float size;
  uniform float seconds, pixelRatio;
  varying float brightness;
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = size * pixelRatio;
    brightness = (0.35 + 0.65 * fract(size * 7.3)) * (0.8 + 0.2 * sin(seconds * 0.8 + size * 90.0));
  }
`;

const FRAGMENT_SHADER = `
  varying float brightness;
  uniform float strength, canvasHeight, canvasWidth;
  uniform vec3 planet;
  void main() {
    vec2 place = vec2(gl_FragCoord.x - canvasWidth / 2.0, gl_FragCoord.y) / canvasHeight;
    if (distance(place, planet.xy) < planet.z) discard;
    float fromMiddle = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(0.8, 0.87, 1.0, smoothstep(0.5, 0.1, fromMiddle) * brightness * strength);
  }
`;

/** What the camera can see over the whole page, in scene units. */
export type StarField = {
  width: number;
  height: number;
  pageHeight: number;
  cameraDistance: number;
};

export type Stars = {
  points: Points;
  scatter: (field: StarField) => void;
  resize: (width: number, height: number, pixelRatio: number) => void;
  update: (seconds: number, planet: Planet, daylight: number) => void;
};

/** Always the same numbers, so the stars stay where they are when the window is resized. */
function createRandom() {
  let seed = 3;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/** Stars at many depths: the camera moves past the near ones faster than the far ones. */
export function createStars(count: number): Stars {
  const uniforms = {
    seconds: { value: 0 },
    pixelRatio: { value: 1 },
    strength: { value: 1 },
    canvasHeight: { value: 1 },
    canvasWidth: { value: 1 },
    planet: { value: new Vector3() },
  };
  const points = new Points(
    new BufferGeometry(),
    new ShaderMaterial({
      uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  points.frustumCulled = false;

  return {
    points,
    scatter: ({ width, height, pageHeight, cameraDistance }) => {
      const random = createRandom();
      const positions: number[] = [];
      const sizes: number[] = [];
      for (let star = 0; star < count; star++) {
        const depth = NEAREST + random() ** 0.7 * DEPTH;
        const spread = (cameraDistance + depth) / cameraDistance;
        const overlap = ((spread - 1) * height) / 2;
        positions.push(
          (random() - 0.5) * width * spread * 1.1,
          overlap - random() * (pageHeight + overlap * 2),
          -depth,
        );
        sizes.push(1.1 + random() ** 7 * 3.4);
      }
      points.geometry.setAttribute(
        "position",
        new Float32BufferAttribute(positions, 3),
      );
      points.geometry.setAttribute(
        "size",
        new Float32BufferAttribute(sizes, 1),
      );
    },
    resize: (width, height, pixelRatio) => {
      uniforms.canvasWidth.value = width * pixelRatio;
      uniforms.canvasHeight.value = height * pixelRatio;
      uniforms.pixelRatio.value = pixelRatio;
    },
    update: (seconds, planet, daylight) => {
      const { x, y } = planetMiddle(planet);
      uniforms.seconds.value = seconds;
      uniforms.strength.value = 1 - daylight;
      uniforms.planet.value.set(x, y, planet.radius);
      points.visible = daylight < 1;
    },
  };
}
