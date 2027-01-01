precision highp float;

/** @resolution */
uniform vec2 u_resolution;

/**
 * @label Paper
 * @color
 * @default #F3EEE3
 */
uniform vec3 u_color;

/**
 * @label Fibres
 * @default 0.5
 * @range 0, 1
 */
uniform float u_fibres;

/**
 * @label Mottle
 * @default 0.4
 * @range 0, 1
 */
uniform float u_mottle;

/**
 * @label Scale
 * @default 1
 * @range 0.3, 4
 */
uniform float u_scale;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

void main() {
  vec2 p = gl_FragCoord.xy / u_scale;
  float mottle = noise(p / 180.0) * 0.6 + noise(p / 60.0) * 0.4 - 0.5;
  float fibreA = noise(vec2(p.x / 46.0, p.y / 2.2));
  float fibreB = noise(vec2(p.x / 2.6, p.y / 58.0) + 31.0);
  float fibres = smoothstep(0.72, 0.98, fibreA) + smoothstep(0.76, 0.98, fibreB);
  float tooth = hash(floor(p)) - 0.5;
  float shade = mottle * 0.07 * u_mottle - fibres * 0.05 * u_fibres + tooth * 0.03;
  gl_FragColor = vec4(u_color + shade, 1.0);
}
