// GLSL for the holographic sticker. World space: the sticker is the square
// [-1, 1] on z = 0, the backing sheet sits under it.

const common = /* glsl */ `
#define PI 3.14159265
uniform vec2 uA;        // where the peel started (on the sticker's edge)
uniform vec2 uD;        // direction of the peel, unit length
uniform float uSf;      // fold line: distance from uA along uD
uniform float uR;       // curl radius
uniform float uPeel;    // 1 while peeling
uniform vec2 uBendDir;
uniform float uBend;
uniform sampler2D uMaskBlur;
uniform float uBlurSpan;
uniform float uFade;    // 1 while the sticker is on, fades to 0 as it flies off

const float LIFT = 0.32;          // angle the peeled flap rises at, radians
const vec2 SHADOW_DIR = vec2(0.22, -0.3);

float bendZ(vec2 p) { float t = dot(p, uBendDir); return uBend * t * t; }
vec2 bendGrad(vec2 p) { float t = dot(p, uBendDir); return 2.0 * uBend * t * uBendDir; }

float softMask(vec2 p) { return texture2D(uMaskBlur, p / (2.0 * uBlurSpan) + 0.5).a; }

// Shadow the lifted flap throws onto the flat surface at p.
float flapShadow(vec2 p) {
  if (uPeel < 0.5) return 0.0;
  float R = max(uR, 1e-4);
  float thMax = PI - LIFT;
  float s = dot(p - uA, uD);
  float sh = 0.0;
  // Soft contact shadow hugging the curl.
  vec2 onFold = p + (uSf - s) * uD;
  float k = s < uSf ? (uSf - s) / (R * 0.9 + 0.035) : (s - uSf) / (R * 2.5 + 0.05);
  sh = max(sh, exp(-k) * 0.42 * softMask(onFold));
  // The flap itself, offset by the light and softened by its height.
  float a = (s - uSf + R * sin(LIFT)) / cos(LIFT) + thMax * R;
  float h = R * (1.0 + cos(LIFT)) + max(a - thMax * R, 0.0) * sin(LIFT);
  vec2 q = p - SHADOW_DIR * h;
  float sq = dot(q - uA, uD);
  if (sq > uSf - R) {
    float aq = sq >= uSf - R * sin(LIFT) ? (sq - uSf + R * sin(LIFT)) / cos(LIFT) + thMax * R : thMax * R * 0.5;
    vec2 orig = q + ((uSf - aq) - sq) * uD;
    sh = max(sh, softMask(orig) * 0.34 / (1.0 + h * 1.2));
  }
  return sh * uFade;
}
`;

export const stickerVertex = /* glsl */ `
${common}
varying vec2 vP;
varying float vS;
varying vec3 vN;
varying vec3 vW;
varying vec3 vT;

void main() {
  vec2 p = position.xy;
  vec3 pos = vec3(p, 0.0);
  vec3 n = vec3(0.0, 0.0, 1.0);
  float s = dot(p - uA, uD);
  if (uPeel > 0.5 && s < uSf) {
    float R = max(uR, 1e-4);
    float a = uSf - s;
    vec2 base = p - s * uD;
    float thMax = PI - LIFT;
    if (a < thMax * R) {
      float th = a / R;
      pos = vec3(base + (uSf - R * sin(th)) * uD, R * (1.0 - cos(th)));
      n = vec3(sin(th) * uD, cos(th));
    } else {
      float l = a - thMax * R;
      pos = vec3(base + (uSf - R * sin(thMax) + l * cos(LIFT)) * uD, R * (1.0 - cos(thMax)) + l * sin(LIFT));
      n = vec3(sin(thMax) * uD, cos(thMax));
    }
  }
  pos.z += bendZ(pos.xy);
  n = normalize(n + vec3(-bendGrad(pos.xy) * n.z, 0.0));
  vP = p;
  vS = s;
  vN = normalize(mat3(modelMatrix) * n);
  vT = normalize(mat3(modelMatrix) * vec3(1.0, 0.0, 0.0));
  vec4 w = modelMatrix * vec4(pos, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export const stickerFragment = /* glsl */ `
${common}
uniform sampler2D uArt;
uniform sampler2D uFoil;
uniform sampler2D uGems;
uniform float uTime;
varying vec2 vP;
varying float vS;
varying vec3 vN;
varying vec3 vW;
varying vec3 vT;

vec3 hsv(vec3 c) {
  vec3 p = abs(fract(c.xxx + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0);
  return c.z * mix(vec3(1.0), clamp(p - 1.0, 0.0, 1.0), c.y);
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main() {
  vec2 uv = vP * 0.5 + 0.5;
  vec4 art = texture2D(uArt, uv);
  if (art.a < 0.02) discard;

  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vW);
  vec3 L = normalize(vec3(-0.45, 0.6, 1.0));
  vec3 L2 = normalize(vec3(0.7, -0.3, 0.8));
  vec3 H = normalize(L + V);
  float lambert = max(dot(N, L), 0.0);
  vec3 col;

  if (gl_FrontFacing) {
    vec3 Tm = normalize(vT);
    vec3 T = normalize(Tm - N * dot(Tm, N));
    vec3 B = cross(N, T);
    vec2 tilt = vec2(dot(V, T), dot(V, B));

    // Holographic foil: hue drifts with position and with the viewing angle.
    float foil = texture2D(uFoil, uv).r;
    float hue = fract(uv.x * 0.85 - uv.y * 0.55 + tilt.x * 1.6 + tilt.y * 1.25 + uTime * 0.012);
    vec3 rainbow = hsv(vec3(hue, 0.6, 1.0));
    col = art.rgb;
    col = mix(col, col * 0.45 + rainbow * 0.8, foil * 0.85);
    col += rainbow * 0.05;

    // Fine glitter that flickers as the angle changes, only on foil.
    vec2 cell = floor(uv * 340.0);
    float g = hash(cell);
    float glint = pow(max(0.0, sin(g * 80.0 + tilt.x * 34.0 - tilt.y * 29.0)), 60.0) * step(0.55, g);
    col += glint * foil * 0.9;

    // Rhinestones: faceted, each with its own sparkle and dispersion.
    vec4 gm = texture2D(uGems, uv);
    if (gm.a > 0.5) {
      vec2 l = gm.rg * 2.0 - 1.0;
      float r = length(l);
      float seed = gm.b;
      float facets = 8.0;
      float ang = atan(l.y, l.x) / (2.0 * PI) + seed;
      float fa = (floor(ang * facets) + 0.5) / facets * 2.0 * PI;
      vec3 fn = r < 0.42 ? vec3(0.0, 0.0, 1.0) : normalize(vec3(cos(fa) * 0.75, sin(fa) * 0.75, 1.0));
      vec3 G = normalize(T * fn.x + B * fn.y + N * fn.z);
      vec3 Rv = reflect(-V, G);
      float sp = pow(max(dot(Rv, L), 0.0), 40.0) + pow(max(dot(Rv, L2), 0.0), 60.0) * 0.7;
      vec3 disp = hsv(vec3(fract(seed * 3.7 + dot(G, V) * 5.0 + fa * 0.21 + tilt.x * 2.0), 0.7, 1.0));
      float facetShade = 0.35 + 0.65 * fract(seed * 7.3 + floor(ang * facets) * 0.37);
      vec3 stone = vec3(0.72, 0.74, 0.82) * facetShade + disp * 0.45 + sp * 2.6;
      stone = mix(stone, vec3(0.55, 0.55, 0.6), smoothstep(0.82, 1.0, r)); // metal setting
      col = mix(col, stone, gm.a);
    }

    col *= 0.62 + 0.38 * lambert;
    // Gloss laminate: tight highlight plus a broad sheen.
    float spec = pow(max(dot(N, H), 0.0), 90.0) * 0.55 + pow(max(dot(N, H), 0.0), 12.0) * 0.08;
    col += spec;

    if (vS >= uSf) col *= 1.0 - flapShadow(vP);
  } else {
    // Back of the vinyl: plain white paper with a little grain.
    float grain = hash(floor(uv * 512.0)) * 0.03;
    col = vec3(0.97, 0.965, 0.955) * (0.8 + 0.2 * lambert) - grain;
    col += pow(max(dot(N, H), 0.0), 20.0) * 0.06;
  }
  gl_FragColor = vec4(col, art.a * uFade);
}
`;

// The backing sheet: printed twin inside the die-cut, soft shadows outside it.
export const sheetVertex = /* glsl */ `
${common}
varying vec2 vP;
void main() {
  vP = position.xy;
  vec3 pos = vec3(position.xy, bendZ(position.xy) - 0.002);
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(pos, 1.0);
}
`;

export const sheetFragment = /* glsl */ `
${common}
uniform sampler2D uArt;
uniform sampler2D uPrint;
varying vec2 vP;
void main() {
  vec2 uv = vP * 0.5 + 0.5;
  bool inside = all(greaterThanEqual(uv, vec2(0.0))) && all(lessThanEqual(uv, vec2(1.0)));
  float m = inside ? texture2D(uArt, uv).a : 0.0;
  float sh = flapShadow(vP);
  if (m > 0.5) {
    gl_FragColor = vec4(texture2D(uPrint, uv).rgb * (1.0 - sh), 1.0);
  } else {
    float drop = softMask(vP - vec2(0.014, -0.026)) * 0.13;
    float a = 1.0 - (1.0 - drop) * (1.0 - sh);
    gl_FragColor = vec4(0.0, 0.0, 0.0, a);
  }
}
`;
