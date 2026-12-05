export const NEBULA_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
	vUv = uv;
	gl_Position = vec4(position.xy, 0.9999, 1.0);
}
`;

export const NEBULA_FRAGMENT = /* glsl */ `
precision highp float;

varying vec2 vUv;

uniform float uTime;
uniform float uScroll;
uniform vec2 uMouse;
uniform vec2 uResolution;
uniform vec3 uColorDeep;
uniform vec3 uColorMid;
uniform vec3 uColorAccent;
uniform vec3 uColorGlow;
uniform float uWarp;

float hash(vec2 p) {
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float noise(vec2 p) {
	vec2 i = floor(p);
	vec2 f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	float a = hash(i);
	float b = hash(i + vec2(1.0, 0.0));
	float c = hash(i + vec2(0.0, 1.0));
	float d = hash(i + vec2(1.0, 1.0));
	return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
	float v = 0.0;
	float a = 0.5;
	mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
	for (int i = 0; i < 5; i++) {
		v += a * noise(p);
		p = rot * p * 2.02 + vec2(17.3, 9.2);
		a *= 0.5;
	}
	return v;
}

void main() {
	vec2 uv = vUv;
	float aspect = uResolution.x / max(uResolution.y, 1.0);
	vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

	// Subtle parallax with mouse and scroll depth
	vec2 parallax = p + uMouse * 0.06 + vec2(0.0, -uScroll * 0.35);

	float t = uTime * 0.045;
	vec2 q = vec2(
		fbm(parallax * 1.45 + vec2(t, -t * 0.5)),
		fbm(parallax * 1.45 + vec2(-t * 0.6, t * 0.8) + 4.2)
	);
	float f = fbm(parallax * 1.85 + q * 1.35 + vec2(0.0, uScroll * 0.25));

	// Milky-way diagonal band
	float band = exp(-pow((p.y * 0.85 - p.x * 0.32 + sin(p.x * 1.6 + uScroll * 1.8) * 0.22), 2.0) * 3.8);
	float nebula = smoothstep(0.28, 0.88, f) * (0.45 + 0.85 * band);

	// Secondary luminous filament
	float filament = pow(smoothstep(0.54, 0.96, fbm(parallax * 2.7 - q * 1.5 - t)), 2.2) * band;

	vec3 col = mix(uColorDeep, uColorMid, clamp(nebula * 0.95, 0.0, 1.0));
	col += uColorAccent * smoothstep(0.35, 0.95, nebula) * 0.42;
	col += uColorGlow * filament * 0.58;

	// Soft atmospheric glow near center-top / scroll-reactive bloom
	float radial = exp(-length(p - uMouse * 0.14) * 1.85);
	col += uColorAccent * radial * (0.12 + uWarp * 0.18);

	// Subtle distant micro-dust shimmer
	vec2 dustCell = floor(uv * uResolution * 0.38);
	float dust = step(0.9965, hash(dustCell)) * (0.4 + 0.6 * sin(uTime * 1.5 + hash(dustCell + 7.1) * 6.2831));
	col += mix(vec3(0.75, 0.85, 1.0), uColorGlow, 0.4) * dust * 0.22;

	// Cinema vignette
	float vig = smoothstep(1.38, 0.28, length(p * vec2(0.82, 1.05)));
	col *= mix(0.42, 1.0, vig);

	// Ultra-fine film grain for cinema texture
	float grain = (hash(uv * uResolution + fract(uTime) * 100.0) - 0.5) * 0.022;
	col += grain;

	gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`;

export const STAR_VERTEX = /* glsl */ `
attribute float aSize;
attribute float aPhase;
attribute vec3 aColor;
attribute float aLayer;

varying vec3 vColor;
varying float vAlpha;
varying float vWarp;

uniform float uTime;
uniform float uPixelRatio;
uniform float uScroll;
uniform float uWarp;
uniform vec2 uMouse;

void main() {
	vec3 pos = position;

	// Endless depth travel along Z driven by scroll + gentle ambient drift
	float depthSpan = 72.0;
	float zTravel = mod(pos.z + uScroll * 28.0 + uTime * (0.18 + aLayer * 0.22) + 56.0, depthSpan) - 56.0;
	pos.z = zTravel;

	// Subtle orbital parallax from mouse
	pos.x += uMouse.x * (0.35 + aLayer * 1.1);
	pos.y += uMouse.y * (0.25 + aLayer * 0.85);

	vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
	float dist = max(-mvPosition.z, 1.0);

	// Twinkle + depth fade near camera & far clip
	float twinkle = 0.68 + 0.32 * sin(uTime * (1.2 + aLayer * 1.6) + aPhase);
	float nearFade = smoothstep(1.8, 7.0, dist);
	float farFade = 1.0 - smoothstep(42.0, 56.0, dist);

	vColor = aColor;
	vAlpha = twinkle * nearFade * farFade;
	vWarp = clamp(uWarp * (0.4 + aLayer * 0.9), 0.0, 1.0);

	float pointSize = aSize * uPixelRatio * (52.0 / dist) * (1.0 + vWarp * 0.55);
	gl_PointSize = clamp(pointSize, 1.0, 42.0);
	gl_Position = projectionMatrix * mvPosition;
}
`;

export const STAR_FRAGMENT = /* glsl */ `
precision highp float;

varying vec3 vColor;
varying float vAlpha;
varying float vWarp;

void main() {
	vec2 uv = gl_PointCoord - 0.5;

	// Stretch slightly on high scroll velocity for subtle hyperdrive streak
	uv.y *= mix(1.0, 0.52, vWarp);
	float d = length(uv);
	if (d > 0.5) discard;

	// Crisp bright core + soft cinematic bokeh halo
	float core = exp(-d * d * 48.0);
	float halo = exp(-d * 6.5) * 0.55;
	// Delicate diffraction cross on brightest stars
	float crossFlare = (exp(-abs(uv.x) * 28.0) * exp(-abs(uv.y) * 7.5) +
		exp(-abs(uv.y) * 28.0) * exp(-abs(uv.x) * 7.5)) * 0.16;

	float intensity = core + halo + crossFlare;
	vec3 col = mix(vColor, vec3(1.0), core * 0.72);
	float alpha = clamp(intensity * vAlpha, 0.0, 1.0);

	gl_FragColor = vec4(col, alpha);
}
`;

export const LIQUID_CORE_VERTEX = /* glsl */ `
varying vec3 vNormal;
varying vec3 vWorldPos;
varying float vDisp;

uniform float uTime;
uniform float uActivity;
uniform vec2 uMouse;

// Compact 3D value noise for smooth organic liquid displacement
float hash3(vec3 p) {
	p = fract(p * 0.3183099 + 0.1);
	p *= 17.0;
	return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float noise3(vec3 x) {
	vec3 i = floor(x);
	vec3 f = fract(x);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(
			mix(hash3(i + vec3(0,0,0)), hash3(i + vec3(1,0,0)), f.x),
			mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x),
			f.y
		),
		mix(
			mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x),
			mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x),
			f.y
		),
		f.z
	);
}

float fbm3(vec3 p) {
	float v = 0.0;
	float a = 0.52;
	for (int i = 0; i < 4; i++) {
		v += a * noise3(p);
		p = p * 2.05 + vec3(3.1, 1.7, 2.4);
		a *= 0.48;
	}
	return v;
}

float evalDisp(vec3 dir) {
	float t = uTime * 0.48;
	vec3 samplePos = dir * 1.65 + vec3(t * 0.55, -t * 0.38, t * 0.42);
	float n = fbm3(samplePos) - 0.5;
	float ripple = sin(dir.y * 5.0 - uTime * 1.4 + uMouse.x * 2.0) * 0.045;
	return (n * 0.46 + ripple) * (0.75 + uActivity * 0.45);
}

void main() {
	vec3 dir = normalize(position);
	float d = evalDisp(dir);
	vec3 displaced = position + normal * d;

	// Approximate perturbed normal using tangent finite differences
	vec3 up = abs(dir.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
	vec3 tangent = normalize(cross(up, dir));
	vec3 bitangent = normalize(cross(dir, tangent));
	float eps = 0.025;
	vec3 p1 = normalize(dir + tangent * eps);
	vec3 p2 = normalize(dir + bitangent * eps);
	vec3 dp1 = (p1 + p1 * evalDisp(p1)) - displaced;
	vec3 dp2 = (p2 + p2 * evalDisp(p2)) - displaced;
	vec3 newNormal = normalize(cross(dp1, dp2));
	if (dot(newNormal, normal) < 0.0) newNormal = -newNormal;

	vDisp = d;
	vNormal = normalize(normalMatrix * newNormal);
	vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
	vWorldPos = worldPos.xyz;
	gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

export const LIQUID_CORE_FRAGMENT = /* glsl */ `
precision highp float;

varying vec3 vNormal;
varying vec3 vWorldPos;
varying float vDisp;

uniform float uTime;
uniform vec3 uColorDeep;
uniform vec3 uColorAccent;
uniform vec3 uColorGlow;
uniform float uOpacity;

void main() {
	vec3 N = normalize(vNormal);
	vec3 V = normalize(cameraPosition - vWorldPos);
	float ndv = clamp(dot(N, V), 0.0, 1.0);
	float fresnel = pow(1.0 - ndv, 2.8);

	// Dual cinema key/rim lights
	vec3 L1 = normalize(vec3(0.65, 0.85, 0.55));
	vec3 L2 = normalize(vec3(-0.85, -0.35, 0.45));
	float diff1 = max(dot(N, L1), 0.0);
	float spec1 = pow(max(dot(reflect(-L1, N), V), 0.0), 42.0);
	float spec2 = pow(max(dot(reflect(-L2, N), V), 0.0), 18.0);

	// Iridescent phase shift across liquid ridges
	float irid = 0.5 + 0.5 * sin(vDisp * 14.0 + fresnel * 4.5 - uTime * 0.8);
	vec3 base = mix(uColorDeep * 1.4, uColorAccent, smoothstep(-0.14, 0.18, vDisp) * 0.72 + diff1 * 0.35);
	vec3 rimCol = mix(uColorAccent, uColorGlow, irid);

	vec3 col = base;
	col += rimCol * fresnel * 1.45;
	col += vec3(0.92, 0.96, 1.0) * spec1 * 0.95;
	col += uColorGlow * spec2 * 0.55;

	// Subtle electric contour lines
	float contour = smoothstep(0.92, 0.985, abs(sin(vDisp * 32.0 + uTime * 0.9)));
	col += uColorGlow * contour * fresnel * 0.7;

	gl_FragColor = vec4(col, uOpacity);
}
`;

export const PULSE_RING_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
	vUv = uv;
	gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const PULSE_RING_FRAGMENT = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uProgress;
uniform vec3 uColor;

void main() {
	vec2 p = vUv - 0.5;
	float r = length(p) * 2.0;
	float radius = mix(0.06, 0.96, uProgress);
	float thickness = mix(0.06, 0.015, uProgress);
	float ring = exp(-pow((r - radius) / thickness, 2.0));
	float fade = (1.0 - uProgress) * (1.0 - uProgress);
	float alpha = ring * fade * 0.92;
	if (alpha < 0.005) discard;
	gl_FragColor = vec4(uColor * 1.6, alpha);
}
`;
