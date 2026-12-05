import * as THREE from "three";
import {
	LIQUID_CORE_FRAGMENT,
	LIQUID_CORE_VERTEX,
	NEBULA_FRAGMENT,
	NEBULA_VERTEX,
	PULSE_RING_FRAGMENT,
	PULSE_RING_VERTEX,
	STAR_FRAGMENT,
	STAR_VERTEX,
} from "./shaders";

export type CosmosThemeKey = "killua" | "steins" | "aurora";
export type PhysicsMode = "repulse" | "attract";

interface ThemePalette {
	deep: THREE.Color;
	mid: THREE.Color;
	accent: THREE.Color;
	glow: THREE.Color;
	lightA: THREE.Color;
	lightB: THREE.Color;
	crystal: THREE.Color;
}

const THEMES: Record<CosmosThemeKey, ThemePalette> = {
	killua: {
		deep: new THREE.Color("#030510"),
		mid: new THREE.Color("#0b1335"),
		accent: new THREE.Color("#2952ff"),
		glow: new THREE.Color("#7ce8ff"),
		lightA: new THREE.Color("#4f7dff"),
		lightB: new THREE.Color("#9b5cff"),
		crystal: new THREE.Color("#1f3ec9"),
	},
	steins: {
		deep: new THREE.Color("#090504"),
		mid: new THREE.Color("#241109"),
		accent: new THREE.Color("#e8631a"),
		glow: new THREE.Color("#ffd07b"),
		lightA: new THREE.Color("#ff8a3d"),
		lightB: new THREE.Color("#c94624"),
		crystal: new THREE.Color("#9c3e12"),
	},
	aurora: {
		deep: new THREE.Color("#040911"),
		mid: new THREE.Color("#0b2230"),
		accent: new THREE.Color("#2dd4bf"),
		glow: new THREE.Color("#d8f3ff"),
		lightA: new THREE.Color("#74f5e0"),
		lightB: new THREE.Color("#7aa7ff"),
		crystal: new THREE.Color("#1d6f7a"),
	},
};

interface SculptureBody {
	mesh: THREE.Object3D;
	home: THREE.Vector3;
	pos: THREE.Vector3;
	vel: THREE.Vector3;
	rotVel: THREE.Vector3;
	radius: number;
	phase: number;
	orbitSpeed: number;
	baseScale: number;
}

interface PulseRing {
	mesh: THREE.Mesh;
	material: THREE.ShaderMaterial;
	age: number;
	duration: number;
}

export class CosmosEngine {
	private renderer: THREE.WebGLRenderer;
	private scene: THREE.Scene;
	private camera: THREE.PerspectiveCamera;
	private pmremTexture: THREE.Texture | null = null;

	// Background nebula quad
	private nebulaMesh: THREE.Mesh;
	private nebulaUniforms: Record<string, THREE.IUniform>;

	// Deep starfield
	private starPoints: THREE.Points;
	private starUniforms: Record<string, THREE.IUniform>;

	// Shooting comet
	private cometMesh: THREE.Mesh;
	private cometMat: THREE.MeshBasicMaterial;
	private cometState = {
		active: false,
		timer: 2.8,
		age: 0,
		duration: 1.4,
		start: new THREE.Vector3(),
		dir: new THREE.Vector3(),
	};

	// Act 1: Lusion sculptural physics cluster
	private heroGroup = new THREE.Group();
	private bodies: SculptureBody[] = [];
	private heroMaterials: {
		chrome: THREE.MeshPhysicalMaterial;
		crystal: THREE.MeshPhysicalMaterial;
		electric: THREE.MeshPhysicalMaterial;
	};

	// Act 2: Liquid nebula core
	private coreGroup = new THREE.Group();
	private coreUniforms: Record<string, THREE.IUniform>;
	private coreRingA: THREE.Mesh;
	private coreRingB: THREE.Mesh;

	// Act 3/4: Distant constellation lattice
	private constellationGroup = new THREE.Group();
	private constellationLineMat: THREE.LineBasicMaterial;
	private constellationNodeMat: THREE.PointsMaterial;

	// Act 5: Time Capsule artifact
	private capsuleGroup = new THREE.Group();
	private capsuleRings: THREE.Mesh[] = [];
	private capsuleCoreMat: THREE.MeshPhysicalMaterial;
	private capsuleShards: {
		mesh: THREE.Mesh;
		angle: number;
		radius: number;
		y: number;
		speed: number;
	}[] = [];

	// Interactive lights & shockwave pulses
	private keyLight: THREE.DirectionalLight;
	private rimLight: THREE.PointLight;
	private cursorLight: THREE.PointLight;
	private pulses: PulseRing[] = [];
	private pulseGeo: THREE.PlaneGeometry;

	// State
	private rafId = 0;
	private clock = new THREE.Clock();
	private elapsed = 0;
	private isDisposed = false;
	private isPaused = false;
	private isEco = false;
	private isMobile = false;
	private physicsMode: PhysicsMode = "repulse";
	private targetTheme: ThemePalette = THEMES.killua;
	private currentTheme: ThemePalette = {
		deep: THEMES.killua.deep.clone(),
		mid: THEMES.killua.mid.clone(),
		accent: THEMES.killua.accent.clone(),
		glow: THEMES.killua.glow.clone(),
		lightA: THEMES.killua.lightA.clone(),
		lightB: THEMES.killua.lightB.clone(),
		crystal: THEMES.killua.crystal.clone(),
	};

	private scrollProgress = 0;
	private scrollVelocity = 0;
	private warpAmount = 0;
	private mouseNdc = new THREE.Vector2(0, 0);
	private mouseSmooth = new THREE.Vector2(0, 0);
	private mouseWorld = new THREE.Vector3(999, 999, 0);
	private prevMouseWorld = new THREE.Vector3(999, 999, 0);
	private mouseSpeed = 0;
	private mouseActive = false;
	private raycaster = new THREE.Raycaster();
	private interactionPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

	constructor(canvas: HTMLCanvasElement, options?: { eco?: boolean }) {
		this.isMobile = window.innerWidth < 768;
		this.isEco = Boolean(options?.eco) || this.isMobile;

		this.renderer = new THREE.WebGLRenderer({
			canvas,
			antialias: !this.isEco,
			alpha: false,
			powerPreference: "high-performance",
		});
		this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
		this.renderer.toneMappingExposure = 1.18;
		this.renderer.outputColorSpace = THREE.SRGBColorSpace;
		this.applyPixelRatio();
		this.renderer.setSize(window.innerWidth, window.innerHeight, false);

		this.scene = new THREE.Scene();
		this.camera = new THREE.PerspectiveCamera(
			48,
			window.innerWidth / Math.max(window.innerHeight, 1),
			0.1,
			120,
		);
		this.camera.position.set(0, 0, 11.5);

		// Studio-cosmos PMREM environment reflections
		this.pmremTexture = this.createCosmicEnvMap();
		this.scene.environment = this.pmremTexture;

		// Cinema 3-point lighting
		const ambient = new THREE.AmbientLight("#2c3a6e", 0.95);
		this.scene.add(ambient);
		const hemi = new THREE.HemisphereLight("#8cb8ff", "#1a1038", 0.65);
		this.scene.add(hemi);

		this.keyLight = new THREE.DirectionalLight(this.currentTheme.lightA, 2.4);
		this.keyLight.position.set(6, 7, 8);
		this.scene.add(this.keyLight);

		this.rimLight = new THREE.PointLight(this.currentTheme.lightB, 34, 28, 1.6);
		this.rimLight.position.set(-7, -3, 4);
		this.scene.add(this.rimLight);

		this.cursorLight = new THREE.PointLight(
			this.currentTheme.glow,
			14,
			14,
			1.8,
		);
		this.cursorLight.position.set(0, 0, 3.5);
		this.scene.add(this.cursorLight);

		// 1. Volumetric Nebula Backdrop
		this.nebulaUniforms = {
			uTime: { value: 0 },
			uScroll: { value: 0 },
			uMouse: { value: new THREE.Vector2(0, 0) },
			uResolution: {
				value: new THREE.Vector2(window.innerWidth, window.innerHeight),
			},
			uColorDeep: { value: this.currentTheme.deep.clone() },
			uColorMid: { value: this.currentTheme.mid.clone() },
			uColorAccent: { value: this.currentTheme.accent.clone() },
			uColorGlow: { value: this.currentTheme.glow.clone() },
			uWarp: { value: 0 },
		};
		const nebulaGeo = new THREE.PlaneGeometry(2, 2);
		const nebulaMat = new THREE.ShaderMaterial({
			vertexShader: NEBULA_VERTEX,
			fragmentShader: NEBULA_FRAGMENT,
			uniforms: this.nebulaUniforms,
			depthWrite: false,
			depthTest: false,
		});
		this.nebulaMesh = new THREE.Mesh(nebulaGeo, nebulaMat);
		this.nebulaMesh.frustumCulled = false;
		this.nebulaMesh.renderOrder = -100;
		this.scene.add(this.nebulaMesh);

		// 2. Deep Multi-Layer GPU Starfield
		const { points, uniforms } = this.createStarfield(this.isEco ? 1200 : 2600);
		this.starPoints = points;
		this.starUniforms = uniforms;
		this.scene.add(this.starPoints);

		// 3. Shooting Star / Comet
		const cometGeo = new THREE.PlaneGeometry(3.8, 0.045);
		this.cometMat = new THREE.MeshBasicMaterial({
			color: "#cfe9ff",
			transparent: true,
			opacity: 0,
			blending: THREE.AdditiveBlending,
			depthWrite: false,
		});
		this.cometMesh = new THREE.Mesh(cometGeo, this.cometMat);
		this.scene.add(this.cometMesh);

		// 4. Act 1: Hero Lusion Sculptural Physics Cluster
		this.heroMaterials = {
			chrome: new THREE.MeshPhysicalMaterial({
				color: new THREE.Color("#263257"),
				metalness: 0.92,
				roughness: 0.14,
				clearcoat: 1.0,
				clearcoatRoughness: 0.08,
				envMapIntensity: 2.35,
			}),
			crystal: new THREE.MeshPhysicalMaterial({
				color: this.currentTheme.crystal.clone(),
				metalness: 0.25,
				roughness: 0.12,
				clearcoat: 1.0,
				clearcoatRoughness: 0.06,
				iridescence: 0.9,
				iridescenceIOR: 1.45,
				envMapIntensity: 2.1,
			}),
			electric: new THREE.MeshPhysicalMaterial({
				color: new THREE.Color("#101a42"),
				emissive: this.currentTheme.accent.clone(),
				emissiveIntensity: 0.42,
				metalness: 0.82,
				roughness: 0.16,
				clearcoat: 0.9,
				envMapIntensity: 1.7,
			}),
		};
		this.buildHeroCluster();
		this.scene.add(this.heroGroup);

		// 5. Act 2: Living Liquid Nebula Core
		this.coreUniforms = {
			uTime: { value: 0 },
			uActivity: { value: 0.5 },
			uMouse: { value: new THREE.Vector2(0, 0) },
			uColorDeep: { value: this.currentTheme.deep.clone() },
			uColorAccent: { value: this.currentTheme.accent.clone() },
			uColorGlow: { value: this.currentTheme.glow.clone() },
			uOpacity: { value: 0 },
		};
		const { ringA, ringB } = this.buildLiquidCore();
		this.coreRingA = ringA;
		this.coreRingB = ringB;
		this.coreGroup.visible = false;
		this.scene.add(this.coreGroup);

		// 6. Act 3/4: Celestial Constellation Lattice
		const { lineMat, nodeMat } = this.buildConstellation();
		this.constellationLineMat = lineMat;
		this.constellationNodeMat = nodeMat;
		this.scene.add(this.constellationGroup);

		// 7. Act 5: Time Capsule Satellite
		this.capsuleCoreMat = new THREE.MeshPhysicalMaterial({
			color: this.currentTheme.glow.clone(),
			emissive: this.currentTheme.accent.clone(),
			emissiveIntensity: 1.6,
			roughness: 0.15,
			metalness: 0.2,
		});
		this.buildTimeCapsule();
		this.capsuleGroup.visible = false;
		this.scene.add(this.capsuleGroup);

		// Shockwave pulse shared geometry
		this.pulseGeo = new THREE.PlaneGeometry(1, 1);

		// Bind lifecycle listeners
		window.addEventListener("resize", this.handleResize);
		document.addEventListener("visibilitychange", this.handleVisibility);

		this.clock.start();
		this.loop();
	}

	private applyPixelRatio() {
		const cap = this.isEco ? 1.25 : 1.75;
		this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
	}

	private createCosmicEnvMap(): THREE.Texture {
		const w = 256;
		const h = 128;
		const c = document.createElement("canvas");
		c.width = w;
		c.height = h;
		const ctx = c.getContext("2d");
		if (ctx) {
			const grad = ctx.createLinearGradient(0, 0, 0, h);
			grad.addColorStop(0.0, "#101a4a");
			grad.addColorStop(0.35, "#060918");
			grad.addColorStop(0.65, "#150e33");
			grad.addColorStop(1.0, "#050712");
			ctx.fillStyle = grad;
			ctx.fillRect(0, 0, w, h);

			// Studio-like luminous softbox reflections for luxury specular highlights
			const spots = [
				{ x: w * 0.24, y: h * 0.26, r: 42, color: "rgba(130, 210, 255, 0.92)" },
				{ x: w * 0.72, y: h * 0.34, r: 48, color: "rgba(95, 130, 255, 0.82)" },
				{ x: w * 0.52, y: h * 0.72, r: 40, color: "rgba(175, 110, 255, 0.78)" },
				{ x: w * 0.88, y: h * 0.18, r: 22, color: "rgba(255, 255, 255, 0.95)" },
			];
			for (const s of spots) {
				const rg = ctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, s.r);
				rg.addColorStop(0, s.color);
				rg.addColorStop(1, "rgba(0,0,0,0)");
				ctx.fillStyle = rg;
				ctx.fillRect(0, 0, w, h);
			}
		}

		const equirect = new THREE.CanvasTexture(c);
		equirect.mapping = THREE.EquirectangularReflectionMapping;
		equirect.colorSpace = THREE.SRGBColorSpace;
		const pmrem = new THREE.PMREMGenerator(this.renderer);
		const rt = pmrem.fromEquirectangular(equirect);
		equirect.dispose();
		pmrem.dispose();
		return rt.texture;
	}

	private createStarfield(count: number) {
		const geo = new THREE.BufferGeometry();
		const positions = new Float32Array(count * 3);
		const sizes = new Float32Array(count);
		const phases = new Float32Array(count);
		const colors = new Float32Array(count * 3);
		const layers = new Float32Array(count);

		const palette = [
			new THREE.Color("#ffffff"),
			new THREE.Color("#cde4ff"),
			new THREE.Color("#8ab4ff"),
			new THREE.Color("#c5b3ff"),
			new THREE.Color("#ffe7c2"),
		];

		for (let i = 0; i < count; i++) {
			const i3 = i * 3;
			const spreadX = (Math.random() - 0.5) * 58;
			const spreadY = (Math.random() - 0.5) * 42;
			const z = Math.random() * 72 - 56;
			positions[i3] = spreadX;
			positions[i3 + 1] = spreadY;
			positions[i3 + 2] = z;

			const bright = Math.random() > 0.92;
			sizes[i] = bright ? 2.4 + Math.random() * 2.8 : 0.7 + Math.random() * 1.6;
			phases[i] = Math.random() * Math.PI * 2;
			layers[i] = Math.random();

			const col = palette[Math.floor(Math.random() * palette.length)];
			colors[i3] = col.r;
			colors[i3 + 1] = col.g;
			colors[i3 + 2] = col.b;
		}

		geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
		geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
		geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
		geo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
		geo.setAttribute("aLayer", new THREE.BufferAttribute(layers, 1));

		const uniforms: Record<string, THREE.IUniform> = {
			uTime: { value: 0 },
			uPixelRatio: { value: this.renderer.getPixelRatio() },
			uScroll: { value: 0 },
			uWarp: { value: 0 },
			uMouse: { value: new THREE.Vector2(0, 0) },
		};

		const mat = new THREE.ShaderMaterial({
			vertexShader: STAR_VERTEX,
			fragmentShader: STAR_FRAGMENT,
			uniforms,
			transparent: true,
			depthWrite: false,
			blending: THREE.AdditiveBlending,
		});

		const points = new THREE.Points(geo, mat);
		points.frustumCulled = false;
		return { points, uniforms };
	}

	private createCrossSculpture(mat: THREE.Material): THREE.Group {
		const g = new THREE.Group();
		const armGeo = new THREE.CapsuleGeometry(0.18, 0.74, 8, 16);
		const a = new THREE.Mesh(armGeo, mat);
		const b = new THREE.Mesh(armGeo, mat);
		b.rotation.z = Math.PI / 2;
		const c = new THREE.Mesh(armGeo, mat);
		c.rotation.x = Math.PI / 2;
		g.add(a, b, c);
		return g;
	}

	private buildHeroCluster() {
		const count = this.isEco ? 14 : 24;
		const mats = [
			this.heroMaterials.chrome,
			this.heroMaterials.crystal,
			this.heroMaterials.electric,
		];
		const sharedGeos = {
			torusKnot: new THREE.TorusKnotGeometry(0.42, 0.13, 64, 14),
			octa: new THREE.OctahedronGeometry(0.56, 0),
			torus: new THREE.TorusGeometry(0.48, 0.14, 18, 42),
			sphere: new THREE.SphereGeometry(0.44, 28, 28),
			ico: new THREE.IcosahedronGeometry(0.5, 1),
		};

		for (let i = 0; i < count; i++) {
			const mat = mats[i % mats.length];
			const kind = i % 6;
			let obj: THREE.Object3D;

			if (kind === 0 || kind === 3) {
				obj = this.createCrossSculpture(mat);
			} else if (kind === 1) {
				obj = new THREE.Mesh(sharedGeos.torusKnot, mat);
			} else if (kind === 2) {
				obj = new THREE.Mesh(sharedGeos.octa, mat);
			} else if (kind === 4) {
				obj = new THREE.Mesh(sharedGeos.torus, mat);
			} else {
				obj = new THREE.Mesh(
					i % 2 === 0 ? sharedGeos.sphere : sharedGeos.ico,
					mat,
				);
			}

			// Frame around the center hero title like an elliptical zero-G halo
			const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
			const ringRadiusX =
				(this.isMobile ? 2.6 : 4.6) +
				Math.random() * (this.isMobile ? 1.8 : 3.2);
			const ringRadiusY = (this.isMobile ? 2.2 : 2.7) + Math.random() * 2.1;
			const z = (Math.random() - 0.5) * 4.5 - 0.8;

			const home = new THREE.Vector3(
				Math.cos(angle) * ringRadiusX,
				Math.sin(angle) * ringRadiusY,
				z,
			);

			const scale = (this.isMobile ? 0.62 : 0.72) + Math.random() * 0.62;
			obj.scale.setScalar(scale);
			obj.position.copy(home);
			obj.rotation.set(
				Math.random() * Math.PI,
				Math.random() * Math.PI,
				Math.random() * Math.PI,
			);

			this.heroGroup.add(obj);
			this.bodies.push({
				mesh: obj,
				home,
				pos: home.clone(),
				vel: new THREE.Vector3(),
				rotVel: new THREE.Vector3(
					(Math.random() - 0.5) * 0.45,
					(Math.random() - 0.5) * 0.45,
					(Math.random() - 0.5) * 0.35,
				),
				radius: 0.62 * scale,
				phase: Math.random() * Math.PI * 2,
				orbitSpeed: 0.16 + Math.random() * 0.2,
				baseScale: scale,
			});
		}
	}

	private buildLiquidCore() {
		const coreGeo = new THREE.IcosahedronGeometry(1.85, this.isEco ? 4 : 5);
		const coreMat = new THREE.ShaderMaterial({
			vertexShader: LIQUID_CORE_VERTEX,
			fragmentShader: LIQUID_CORE_FRAGMENT,
			uniforms: this.coreUniforms,
			transparent: true,
		});
		const coreMesh = new THREE.Mesh(coreGeo, coreMat);
		this.coreGroup.add(coreMesh);

		const ringMat = new THREE.MeshPhysicalMaterial({
			color: new THREE.Color("#dce8ff"),
			emissive: this.currentTheme.accent.clone(),
			emissiveIntensity: 0.5,
			metalness: 0.95,
			roughness: 0.12,
			transparent: true,
			opacity: 0.72,
		});

		const ringA = new THREE.Mesh(
			new THREE.TorusGeometry(2.75, 0.016, 12, 120),
			ringMat,
		);
		ringA.rotation.set(1.15, 0.35, 0);
		const ringB = new THREE.Mesh(
			new THREE.TorusGeometry(3.25, 0.012, 12, 120),
			ringMat,
		);
		ringB.rotation.set(-0.85, 0.7, 0.4);

		this.coreGroup.add(ringA, ringB);
		this.coreGroup.position.set(this.isMobile ? 0 : 2.9, 0, -1.5);
		return { ringA, ringB };
	}

	private buildConstellation() {
		const nodeCount = this.isEco ? 22 : 40;
		const pts: THREE.Vector3[] = [];
		for (let i = 0; i < nodeCount; i++) {
			pts.push(
				new THREE.Vector3(
					(Math.random() - 0.5) * 28,
					(Math.random() - 0.5) * 18,
					-8 - Math.random() * 10,
				),
			);
		}

		const linePositions: number[] = [];
		for (let i = 0; i < nodeCount; i++) {
			for (let j = i + 1; j < nodeCount; j++) {
				if (pts[i].distanceTo(pts[j]) < 6.4) {
					linePositions.push(pts[i].x, pts[i].y, pts[i].z);
					linePositions.push(pts[j].x, pts[j].y, pts[j].z);
				}
			}
		}

		const lineGeo = new THREE.BufferGeometry();
		lineGeo.setAttribute(
			"position",
			new THREE.Float32BufferAttribute(linePositions, 3),
		);
		const lineMat = new THREE.LineBasicMaterial({
			color: this.currentTheme.accent.clone(),
			transparent: true,
			opacity: 0.16,
			blending: THREE.AdditiveBlending,
		});
		this.constellationGroup.add(new THREE.LineSegments(lineGeo, lineMat));

		const nodeGeo = new THREE.BufferGeometry().setFromPoints(pts);
		const nodeMat = new THREE.PointsMaterial({
			color: this.currentTheme.glow.clone(),
			size: 0.12,
			transparent: true,
			opacity: 0.55,
			blending: THREE.AdditiveBlending,
		});
		this.constellationGroup.add(new THREE.Points(nodeGeo, nodeMat));

		return { lineMat, nodeMat };
	}

	private buildTimeCapsule() {
		const bodyMat = new THREE.MeshPhysicalMaterial({
			color: new THREE.Color("#141b35"),
			metalness: 0.94,
			roughness: 0.14,
			clearcoat: 1.0,
		});
		const glassMat = new THREE.MeshPhysicalMaterial({
			color: new THREE.Color("#9cc9ff"),
			metalness: 0.1,
			roughness: 0.08,
			transparent: true,
			opacity: 0.34,
			clearcoat: 1.0,
		});

		const innerCore = new THREE.Mesh(
			new THREE.CapsuleGeometry(0.32, 0.95, 10, 20),
			this.capsuleCoreMat,
		);
		const outerGlass = new THREE.Mesh(
			new THREE.CylinderGeometry(0.56, 0.56, 1.55, 28, 1, true),
			glassMat,
		);
		const capTop = new THREE.Mesh(
			new THREE.CylinderGeometry(0.5, 0.6, 0.34, 28),
			bodyMat,
		);
		capTop.position.y = 0.92;
		const capBot = new THREE.Mesh(
			new THREE.CylinderGeometry(0.6, 0.5, 0.34, 28),
			bodyMat,
		);
		capBot.position.y = -0.92;

		const artifact = new THREE.Group();
		artifact.add(innerCore, outerGlass, capTop, capBot);
		artifact.rotation.z = 0.24;
		this.capsuleGroup.add(artifact);

		// 3 gyroscopic Worldline rings
		const ringRadii = [1.55, 2.05, 2.55];
		ringRadii.forEach((r, idx) => {
			const ring = new THREE.Mesh(
				new THREE.TorusGeometry(r, 0.018 - idx * 0.003, 12, 96),
				new THREE.MeshPhysicalMaterial({
					color: "#e6f0ff",
					emissive: this.currentTheme.accent.clone(),
					emissiveIntensity: 0.65 - idx * 0.12,
					metalness: 0.9,
					roughness: 0.15,
					transparent: true,
					opacity: 0.8,
				}),
			);
			ring.rotation.set(0.6 + idx * 0.7, idx * 0.9, idx * 0.4);
			this.capsuleRings.push(ring);
			this.capsuleGroup.add(ring);
		});

		// Orbiting data shards
		const shardGeo = new THREE.OctahedronGeometry(0.085, 0);
		for (let i = 0; i < 12; i++) {
			const shard = new THREE.Mesh(shardGeo, this.heroMaterials.crystal);
			this.capsuleGroup.add(shard);
			this.capsuleShards.push({
				mesh: shard,
				angle: (i / 12) * Math.PI * 2,
				radius: 1.8 + (i % 3) * 0.48,
				y: (Math.random() - 0.5) * 1.4,
				speed: 0.35 + Math.random() * 0.35,
			});
		}

		this.capsuleGroup.position.set(this.isMobile ? 0 : 2.7, -0.2, 0.2);
	}

	public setScroll(progress: number, velocity: number) {
		this.scrollProgress = THREE.MathUtils.clamp(progress, 0, 1);
		this.scrollVelocity = velocity;
	}

	public setMouse(clientX: number, clientY: number) {
		this.mouseNdc.x = (clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
		this.mouseNdc.y = -(clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
		this.mouseActive = true;
	}

	public setTheme(key: CosmosThemeKey) {
		this.targetTheme = THEMES[key] || THEMES.killua;
	}

	public setPhysicsMode(mode: PhysicsMode) {
		this.physicsMode = mode;
	}

	public setEcoMode(eco: boolean) {
		this.isEco = eco;
		this.applyPixelRatio();
		this.starUniforms.uPixelRatio.value = this.renderer.getPixelRatio();
	}

	public triggerPulse(clientX: number, clientY: number) {
		const ndc = new THREE.Vector2(
			(clientX / Math.max(window.innerWidth, 1)) * 2 - 1,
			-(clientY / Math.max(window.innerHeight, 1)) * 2 + 1,
		);
		this.raycaster.setFromCamera(ndc, this.camera);
		const hit = new THREE.Vector3();
		this.raycaster.ray.intersectPlane(this.interactionPlane, hit);

		// Radial Killua lightning shockwave impulse on sculptures
		for (const body of this.bodies) {
			const diff = body.pos.clone().sub(hit);
			const dist = Math.max(diff.length(), 0.4);
			if (dist < 8.5) {
				const strength = (1 - dist / 8.5) * 14.0;
				diff.normalize().multiplyScalar(strength);
				body.vel.add(diff);
				body.rotVel.add(
					new THREE.Vector3(
						(Math.random() - 0.5) * 4.5,
						(Math.random() - 0.5) * 4.5,
						(Math.random() - 0.5) * 4.5,
					),
				);
			}
		}

		// Visual expanding energy ring
		const mat = new THREE.ShaderMaterial({
			vertexShader: PULSE_RING_VERTEX,
			fragmentShader: PULSE_RING_FRAGMENT,
			uniforms: {
				uProgress: { value: 0 },
				uColor: { value: this.currentTheme.glow.clone() },
			},
			transparent: true,
			depthWrite: false,
			blending: THREE.AdditiveBlending,
		});
		const mesh = new THREE.Mesh(this.pulseGeo, mat);
		mesh.position.copy(hit);
		mesh.position.z = 0.6;
		mesh.scale.setScalar(6.2);
		this.scene.add(mesh);
		this.pulses.push({ mesh, material: mat, age: 0, duration: 0.85 });
	}

	private updateThemeLerp(dt: number) {
		const k = 1 - Math.exp(-dt * 3.5);
		this.currentTheme.deep.lerp(this.targetTheme.deep, k);
		this.currentTheme.mid.lerp(this.targetTheme.mid, k);
		this.currentTheme.accent.lerp(this.targetTheme.accent, k);
		this.currentTheme.glow.lerp(this.targetTheme.glow, k);
		this.currentTheme.lightA.lerp(this.targetTheme.lightA, k);
		this.currentTheme.lightB.lerp(this.targetTheme.lightB, k);
		this.currentTheme.crystal.lerp(this.targetTheme.crystal, k);

		this.nebulaUniforms.uColorDeep.value.copy(this.currentTheme.deep);
		this.nebulaUniforms.uColorMid.value.copy(this.currentTheme.mid);
		this.nebulaUniforms.uColorAccent.value.copy(this.currentTheme.accent);
		this.nebulaUniforms.uColorGlow.value.copy(this.currentTheme.glow);

		this.coreUniforms.uColorDeep.value.copy(this.currentTheme.deep);
		this.coreUniforms.uColorAccent.value.copy(this.currentTheme.accent);
		this.coreUniforms.uColorGlow.value.copy(this.currentTheme.glow);

		this.keyLight.color.copy(this.currentTheme.lightA);
		this.rimLight.color.copy(this.currentTheme.lightB);
		this.cursorLight.color.copy(this.currentTheme.glow);

		this.heroMaterials.crystal.color.copy(this.currentTheme.crystal);
		this.heroMaterials.electric.emissive.copy(this.currentTheme.accent);
		this.constellationLineMat.color.copy(this.currentTheme.accent);
		this.constellationNodeMat.color.copy(this.currentTheme.glow);
		this.capsuleCoreMat.color.copy(this.currentTheme.glow);
		this.capsuleCoreMat.emissive.copy(this.currentTheme.accent);
		for (const ring of this.capsuleRings) {
			(ring.material as THREE.MeshPhysicalMaterial).emissive.copy(
				this.currentTheme.accent,
			);
		}
	}

	private updateHeroPhysics(dt: number, heroFactor: number) {
		this.heroGroup.visible = heroFactor > 0.01;
		if (!this.heroGroup.visible) return;

		// Spread outward gracefully as we leave Act 1
		const disperse = 1 - heroFactor;
		const pushRadius = this.physicsMode === "attract" ? 6.5 : 3.2;

		for (let i = 0; i < this.bodies.length; i++) {
			const b = this.bodies[i];
			const targetX =
				b.home.x * (1 + disperse * 1.35) +
				Math.cos(this.elapsed * b.orbitSpeed + b.phase) * 0.45;
			const targetY =
				b.home.y * (1 + disperse * 1.15) +
				Math.sin(this.elapsed * (b.orbitSpeed * 1.2) + b.phase) * 0.38 +
				disperse * 2.5;
			const targetZ = b.home.z - disperse * 6.5;

			// Spring toward target
			b.vel.x += (targetX - b.pos.x) * 2.4 * dt;
			b.vel.y += (targetY - b.pos.y) * 2.4 * dt;
			b.vel.z += (targetZ - b.pos.z) * 2.2 * dt;

			// Cursor force field
			if (this.mouseActive) {
				const dx = b.pos.x - this.mouseWorld.x;
				const dy = b.pos.y - this.mouseWorld.y;
				const dz = (b.pos.z - 0) * 0.35;
				const distSq = dx * dx + dy * dy + dz * dz;
				if (distSq < pushRadius * pushRadius && distSq > 0.001) {
					const dist = Math.sqrt(distSq);
					const falloff = 1 - dist / pushRadius;
					if (this.physicsMode === "repulse") {
						const force =
							falloff * falloff * (14.5 + this.mouseSpeed * 18.0) * dt;
						b.vel.x += (dx / dist) * force;
						b.vel.y += (dy / dist) * force;
						b.vel.z += (dz / dist) * force * 0.4;
						b.rotVel.x += (dy / dist) * falloff * 1.8 * dt;
						b.rotVel.y -= (dx / dist) * falloff * 1.8 * dt;
					} else {
						// Swirling cosmic vortex attraction
						const pull = falloff * 13.0 * dt;
						const swirl = falloff * 7.5 * dt;
						b.vel.x += (-dx / dist) * pull - (dy / dist) * swirl;
						b.vel.y += (-dy / dist) * pull + (dx / dist) * swirl;
						b.rotVel.z += falloff * 2.4 * dt;
					}
				}
			}

			// Soft pairwise collisions
			for (let j = i + 1; j < this.bodies.length; j++) {
				const o = this.bodies[j];
				const dx = b.pos.x - o.pos.x;
				const dy = b.pos.y - o.pos.y;
				const dz = b.pos.z - o.pos.z;
				const minDist = b.radius + o.radius;
				const dSq = dx * dx + dy * dy + dz * dz;
				if (dSq < minDist * minDist && dSq > 0.0001) {
					const d = Math.sqrt(dSq);
					const overlap = (minDist - d) * 4.5 * dt;
					const nx = dx / d;
					const ny = dy / d;
					const nz = dz / d;
					b.vel.x += nx * overlap;
					b.vel.y += ny * overlap;
					b.vel.z += nz * overlap;
					o.vel.x -= nx * overlap;
					o.vel.y -= ny * overlap;
					o.vel.z -= nz * overlap;
				}
			}

			// Damping
			const damp = Math.exp(-dt * 2.8);
			b.vel.multiplyScalar(damp);
			b.pos.addScaledVector(b.vel, dt);

			b.mesh.position.copy(b.pos);
			b.mesh.rotation.x += b.rotVel.x * dt;
			b.mesh.rotation.y += b.rotVel.y * dt;
			b.mesh.rotation.z += b.rotVel.z * dt;
			b.rotVel.multiplyScalar(Math.exp(-dt * 0.7));
			// Maintain gentle zero-G drift spin
			b.rotVel.x += (Math.sin(b.phase) * 0.25 - b.rotVel.x) * dt * 0.4;
			b.rotVel.y += (Math.cos(b.phase) * 0.28 - b.rotVel.y) * dt * 0.4;

			const scaleFactor =
				b.baseScale * THREE.MathUtils.lerp(0.25, 1, heroFactor);
			b.mesh.scale.setScalar(scaleFactor);
		}
	}

	private updateComet(dt: number) {
		if (!this.cometState.active) {
			this.cometState.timer -= dt;
			if (this.cometState.timer <= 0) {
				this.cometState.active = true;
				this.cometState.age = 0;
				this.cometState.duration = 1.15 + Math.random() * 0.55;
				const fromLeft = Math.random() > 0.5;
				this.cometState.start.set(
					fromLeft ? -16 : 16,
					4 + Math.random() * 6,
					-18 - Math.random() * 10,
				);
				this.cometState.dir
					.set(fromLeft ? 22 : -22, -9 - Math.random() * 4, 0)
					.normalize();
				const angle = Math.atan2(this.cometState.dir.y, this.cometState.dir.x);
				this.cometMesh.rotation.z = angle;
			}
			return;
		}

		this.cometState.age += dt;
		const p = this.cometState.age / this.cometState.duration;
		if (p >= 1) {
			this.cometState.active = false;
			this.cometState.timer = 4.5 + Math.random() * 5.5;
			this.cometMat.opacity = 0;
			return;
		}
		this.cometMesh.position
			.copy(this.cometState.start)
			.addScaledVector(this.cometState.dir, p * 34);
		this.cometMat.opacity = Math.sin(p * Math.PI) * 0.78;
	}

	private updatePulses(dt: number) {
		for (let i = this.pulses.length - 1; i >= 0; i--) {
			const p = this.pulses[i];
			p.age += dt;
			const progress = p.age / p.duration;
			if (progress >= 1) {
				this.scene.remove(p.mesh);
				p.material.dispose();
				this.pulses.splice(i, 1);
				continue;
			}
			p.material.uniforms.uProgress.value = 1 - (1 - progress) ** 3;
		}
	}

	private loop = () => {
		if (this.isDisposed) return;
		this.rafId = requestAnimationFrame(this.loop);
		if (this.isPaused) return;

		const dt = Math.min(this.clock.getDelta(), 0.05);
		this.elapsed += dt;

		// Smooth mouse & world raycast
		this.mouseSmooth.lerp(this.mouseNdc, 1 - Math.exp(-dt * 8));
		if (this.mouseActive) {
			this.prevMouseWorld.copy(this.mouseWorld);
			this.raycaster.setFromCamera(this.mouseSmooth, this.camera);
			this.raycaster.ray.intersectPlane(this.interactionPlane, this.mouseWorld);
			this.mouseSpeed = THREE.MathUtils.clamp(
				(this.mouseWorld.distanceTo(this.prevMouseWorld) /
					Math.max(dt, 0.008)) *
					0.05,
				0,
				1.6,
			);
			this.cursorLight.position.x = THREE.MathUtils.lerp(
				this.cursorLight.position.x,
				this.mouseWorld.x,
				0.12,
			);
			this.cursorLight.position.y = THREE.MathUtils.lerp(
				this.cursorLight.position.y,
				this.mouseWorld.y,
				0.12,
			);
		}

		// Warp streak & subtle cinema FOV kick on fast scroll
		const targetWarp = THREE.MathUtils.clamp(
			Math.abs(this.scrollVelocity) * 0.018,
			0,
			1,
		);
		this.warpAmount = THREE.MathUtils.lerp(
			this.warpAmount,
			targetWarp,
			1 - Math.exp(-dt * 6),
		);
		const targetFov = 48 + this.warpAmount * 6.5;
		if (Math.abs(this.camera.fov - targetFov) > 0.02) {
			this.camera.fov = targetFov;
			this.camera.updateProjectionMatrix();
		}

		// Subtle cinematic camera breathing + mouse parallax
		this.camera.position.x = THREE.MathUtils.lerp(
			this.camera.position.x,
			this.mouseSmooth.x * 0.72,
			0.06,
		);
		this.camera.position.y = THREE.MathUtils.lerp(
			this.camera.position.y,
			this.mouseSmooth.y * 0.45,
			0.06,
		);
		this.camera.lookAt(0, 0, 0);

		// Theme transition
		this.updateThemeLerp(dt);

		// Background nebula + starfield
		this.nebulaUniforms.uTime.value = this.elapsed;
		this.nebulaUniforms.uScroll.value = this.scrollProgress;
		this.nebulaUniforms.uMouse.value.copy(this.mouseSmooth);
		this.nebulaUniforms.uWarp.value = this.warpAmount;

		this.starUniforms.uTime.value = this.elapsed;
		this.starUniforms.uScroll.value = this.scrollProgress;
		this.starUniforms.uWarp.value = this.warpAmount;
		this.starUniforms.uMouse.value.copy(this.mouseSmooth);

		this.updateComet(dt);
		this.updatePulses(dt);

		// Act 1 visibility window: 0.0 -> 0.25
		const heroFactor = THREE.MathUtils.clamp(
			1 - (this.scrollProgress - 0.04) / 0.22,
			0,
			1,
		);
		this.updateHeroPhysics(dt, heroFactor);

		// Act 2 Liquid Nebula Core window: 0.12 -> 0.46
		const coreIn = THREE.MathUtils.smoothstep(this.scrollProgress, 0.08, 0.2);
		const coreOut =
			1 - THREE.MathUtils.smoothstep(this.scrollProgress, 0.34, 0.48);
		const coreFactor = coreIn * coreOut;
		this.coreGroup.visible = coreFactor > 0.01;
		if (this.coreGroup.visible) {
			this.coreUniforms.uTime.value = this.elapsed;
			this.coreUniforms.uMouse.value.copy(this.mouseSmooth);
			this.coreUniforms.uActivity.value = 0.45 + this.warpAmount * 0.65;
			this.coreUniforms.uOpacity.value = coreFactor * 0.96;
			this.coreGroup.scale.setScalar(
				THREE.MathUtils.lerp(0.65, 1.0, coreFactor),
			);
			this.coreGroup.rotation.y =
				this.elapsed * 0.14 + this.mouseSmooth.x * 0.45;
			this.coreGroup.rotation.x =
				Math.sin(this.elapsed * 0.25) * 0.14 - this.mouseSmooth.y * 0.3;
			this.coreRingA.rotation.z = this.elapsed * 0.24;
			this.coreRingB.rotation.z = -this.elapsed * 0.18;
		}

		// Act 3/4 Constellation drift
		this.constellationGroup.rotation.y =
			this.elapsed * 0.018 + this.mouseSmooth.x * 0.08;
		this.constellationGroup.rotation.x = this.mouseSmooth.y * 0.06;
		this.constellationGroup.position.y = (this.scrollProgress - 0.5) * 4.5;

		// Act 5 Time Capsule Artifact window: 0.74 -> 1.0
		const capsuleFactor = THREE.MathUtils.smoothstep(
			this.scrollProgress,
			0.72,
			0.88,
		);
		this.capsuleGroup.visible = capsuleFactor > 0.01;
		if (this.capsuleGroup.visible) {
			this.capsuleGroup.scale.setScalar(
				THREE.MathUtils.lerp(0.45, 1.0, capsuleFactor),
			);
			this.capsuleGroup.position.y = -0.2 + Math.sin(this.elapsed * 1.1) * 0.18;
			this.capsuleGroup.rotation.y =
				this.elapsed * 0.22 + this.mouseSmooth.x * 0.35;
			this.capsuleRings.forEach((ring, idx) => {
				ring.rotation.x += dt * (0.28 + idx * 0.12) * (idx % 2 === 0 ? 1 : -1);
				ring.rotation.y += dt * (0.22 + idx * 0.08);
			});
			for (const s of this.capsuleShards) {
				s.angle += dt * s.speed;
				s.mesh.position.set(
					Math.cos(s.angle) * s.radius,
					s.y + Math.sin(this.elapsed * 1.6 + s.angle) * 0.14,
					Math.sin(s.angle) * s.radius,
				);
				s.mesh.rotation.x += dt * 1.2;
				s.mesh.rotation.y += dt * 0.9;
			}
		}

		this.renderer.render(this.scene, this.camera);
	};

	private handleResize = () => {
		this.isMobile = window.innerWidth < 768;
		this.camera.aspect = window.innerWidth / Math.max(window.innerHeight, 1);
		this.camera.updateProjectionMatrix();
		this.applyPixelRatio();
		this.renderer.setSize(window.innerWidth, window.innerHeight, false);
		this.nebulaUniforms.uResolution.value.set(
			window.innerWidth,
			window.innerHeight,
		);
		this.starUniforms.uPixelRatio.value = this.renderer.getPixelRatio();
		this.coreGroup.position.x = this.isMobile ? 0 : 2.9;
		this.capsuleGroup.position.x = this.isMobile ? 0 : 2.7;
	};

	private handleVisibility = () => {
		this.isPaused = document.hidden;
		if (!this.isPaused) {
			this.clock.getDelta();
		}
	};

	public dispose() {
		this.isDisposed = true;
		cancelAnimationFrame(this.rafId);
		window.removeEventListener("resize", this.handleResize);
		document.removeEventListener("visibilitychange", this.handleVisibility);
		this.pmremTexture?.dispose();
		this.renderer.dispose();
	}
}
