import {
  Color,
  MathUtils,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
} from "three";

import type { Planet } from "./background-timeline";

const SKY_COLORS = {
  night: { top: "#050817", horizon: "#0c1435" },
  day: { top: "#c9daf5", horizon: "#f3f6fc" },
};
const PLANET_MIDDLE = 0.12;
const NOISE_LAYERS = 5;
const NOISE_LAYERS_SIMPLIFIED = 3;

const VERTEX_SHADER = `
  varying vec2 place;
  void main() {
    place = uv;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }
`;

// Distances are in window heights, from the bottom middle of the window.
const FRAGMENT_SHADER = `
  varying vec2 place;
  uniform vec2 windowSize;
  uniform float seconds, travelled, daylight, sunrise, radius;
  uniform vec2 planetMiddle;
  uniform vec3 topColor, horizonColor;

  const vec3 NIGHT_AIR = vec3(0.28, 0.47, 1.0);
  const vec3 DAY_AIR = vec3(0.45, 0.68, 1.0);
  const vec3 DAWN = vec3(1.0, 0.62, 0.38);

  float random(vec3 p) {
    p = fract(p * 0.3183 + 0.1) * 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 p) {
    vec3 cell = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    vec2 e = vec2(0.0, 1.0);
    return mix(
      mix(mix(random(cell), random(cell + e.yxx), f.x),
          mix(random(cell + e.xyx), random(cell + e.yyx), f.x), f.y),
      mix(mix(random(cell + e.xxy), random(cell + e.yxy), f.x),
          mix(random(cell + e.xyy), random(cell + e.yyy), f.x), f.y),
      f.z);
  }

  float clouds(vec3 p) {
    float strength = 0.5;
    float total = 0.0;
    for (int layer = 0; layer < NOISE_LAYERS; layer++) {
      total += strength * noise(p);
      p = p * 2.03 + 7.1;
      strength *= 0.5;
    }
    return total;
  }

  mat2 turn(float angle) {
    return mat2(cos(angle), -sin(angle), sin(angle), cos(angle));
  }

  vec3 planetSurface(vec3 facing, vec3 air, float towardsSun) {
    vec3 ground = facing;
    ground.yz = turn(0.55) * ground.yz;
    ground.xz = turn(seconds * 0.012 + travelled * 0.36) * ground.xz;
    float detail = radius * 2.6;
    float land = smoothstep(0.49, 0.56, clouds(ground * detail * 0.8 + 3.0));
    float cloud = smoothstep(0.5, 0.78,
      clouds(ground * detail * 1.3 + vec3(seconds * 0.012, 0.0, 9.0)));

    float cities = smoothstep(0.74, 0.92, noise(ground * detail * 70.0))
      * smoothstep(0.5, 0.75, noise(ground * detail * 6.0)) * land * (1.0 - cloud);
    vec3 night = mix(vec3(0.012, 0.022, 0.065), vec3(0.03, 0.042, 0.095), land)
      + vec3(1.0, 0.72, 0.42) * cities * 1.1
      + vec3(0.035, 0.05, 0.1) * cloud;
    vec3 day = mix(vec3(0.42, 0.61, 0.88), vec3(0.62, 0.74, 0.86), land);
    day = mix(day, vec3(0.95, 0.97, 1.0), cloud * 0.85);

    float edge = pow(1.0 - facing.z, 3.0);
    vec3 edgeLight = mix(air, DAWN, sunrise * towardsSun * 0.7);
    return mix(night, day, daylight)
      + edgeLight * edge * (0.35 + 1.5 * towardsSun) * mix(1.0, 0.3, daylight);
  }

  void main() {
    vec2 point = vec2((place.x - 0.5) * windowSize.x / windowSize.y, place.y);
    vec3 color = mix(horizonColor, topColor, smoothstep(0.0, 1.0, place.y));

    float nebula = smoothstep(0.42, 0.8,
      clouds(vec3(point * 1.5 - vec2(0.0, travelled * 1.5), 2.0 + seconds * 0.006)));
    color += mix(vec3(0.042, 0.054, 0.144), vec3(0.1, 0.09, 0.05), daylight) * nebula;

    vec2 fromMiddle = point - planetMiddle;
    float distanceToMiddle = length(fromMiddle);
    float towardsSun = pow(
      max(dot(fromMiddle / distanceToMiddle, normalize(vec2(0.38, 1.0))), 0.0),
      mix(18.0, 40.0, sunrise));
    vec3 air = mix(NIGHT_AIR, DAY_AIR, daylight);
    float height = max(distanceToMiddle - radius, 0.0);
    float glow = exp(-height * mix(20.0, 8.0, sunrise)) * (0.2 + 0.5 * towardsSun)
      + exp(-height * 110.0) * (0.4 + towardsSun);
    color += mix(air, DAWN, sunrise * towardsSun * 0.85) * glow * mix(1.0, 0.35, daylight);

    float pixel = 1.0 / windowSize.y;
    if (distanceToMiddle < radius + 2.0 * pixel) {
      vec2 across = fromMiddle / radius;
      vec3 facing = vec3(across, sqrt(max(1.0 - dot(across, across), 0.0)));
      color = mix(color, planetSurface(facing, air, towardsSun),
        smoothstep(radius + pixel, radius - 2.5 * pixel, distanceToMiddle));
    }

    // A little grain hides the steps between dark shades.
    color += (random(vec3(gl_FragCoord.xy, 1.0)) - 0.5) / 180.0;
    gl_FragColor = vec4(color, 1.0);
  }
`;

export type SkyView = {
  seconds: number;
  /** How far down the page the visitor is, from 0 to 1. */
  progress: number;
  planet: Planet;
  /** 0 at night, 1 by day. */
  daylight: number;
};

export type Sky = {
  mesh: Mesh;
  resize: (width: number, height: number) => void;
  update: (view: SkyView) => void;
};

/** The planet's middle, in window heights from the bottom middle of the window. */
export function planetMiddle({ horizon, radius }: Planet) {
  return { x: PLANET_MIDDLE, y: horizon - radius };
}

/** The sky and the planet, drawn over the whole window behind everything else. */
export function createSky(isSimplified: boolean): Sky {
  const [nightTop, nightHorizon, dayTop, dayHorizon] = [
    SKY_COLORS.night.top,
    SKY_COLORS.night.horizon,
    SKY_COLORS.day.top,
    SKY_COLORS.day.horizon,
    // The shader writes screen colours directly, so these skip three.js's conversion.
  ].map((color) => new Color(color).convertLinearToSRGB());
  const uniforms = {
    windowSize: { value: new Vector2(1, 1) },
    seconds: { value: 0 },
    travelled: { value: 0 },
    daylight: { value: 0 },
    sunrise: { value: 0 },
    radius: { value: 2 },
    planetMiddle: { value: new Vector2() },
    topColor: { value: new Color() },
    horizonColor: { value: new Color() },
  };
  const mesh = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms,
      defines: {
        NOISE_LAYERS: isSimplified ? NOISE_LAYERS_SIMPLIFIED : NOISE_LAYERS,
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;

  return {
    mesh,
    resize: (width, height) => uniforms.windowSize.value.set(width, height),
    update: ({ seconds, progress, planet, daylight }) => {
      const { x, y } = planetMiddle(planet);
      uniforms.seconds.value = seconds;
      uniforms.travelled.value = progress;
      uniforms.daylight.value = MathUtils.clamp(daylight, 0, 1);
      uniforms.sunrise.value = planet.sunrise;
      uniforms.radius.value = planet.radius;
      uniforms.planetMiddle.value.set(x, y);
      uniforms.topColor.value.lerpColors(nightTop, dayTop, daylight);
      uniforms.horizonColor.value.lerpColors(
        nightHorizon,
        dayHorizon,
        daylight,
      );
    },
  };
}
