import {
	CosmosEngine,
	type CosmosThemeKey,
	type PhysicsMode,
} from "./cosmosEngine";
import type {
	SpaceAlbum,
	SpaceAnime,
	SpaceDiary,
	SpacePayload,
	SpacePost,
	SpaceProject,
} from "./data";

type OrbitTab = "posts" | "anime" | "albums" | "diary";

function escapeHtml(text: string): string {
	return text
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");
}

function initSpaceApp() {
	const dataEl = document.getElementById("space-payload");
	if (!dataEl?.textContent) return;
	const payload: SpacePayload = JSON.parse(dataEl.textContent);

	// 1. Mount Cinema 3D Cosmos Engine
	const canvas = document.getElementById(
		"cosmos-canvas",
	) as HTMLCanvasElement | null;
	let engine: CosmosEngine | null = null;
	const savedTheme =
		(localStorage.getItem("czspig-space-theme") as CosmosThemeKey | null) ||
		"killua";
	const savedEco = localStorage.getItem("czspig-space-eco") === "1";

	document.documentElement.setAttribute("data-cosmos-theme", savedTheme);

	if (canvas) {
		try {
			engine = new CosmosEngine(canvas, { eco: savedEco });
			engine.setTheme(savedTheme);
		} catch (err) {
			console.warn("[space] WebGL unavailable, running fallback mode:", err);
		}
	}

	const isEmbed =
		new URLSearchParams(window.location.search).get("embed") === "1";

	// In embed mode, clicking Hero CTAs or brand link opens the full /space/ page in top window
	if (isEmbed) {
		document
			.querySelectorAll<HTMLAnchorElement>(".act-hero a, .space-header a")
			.forEach((link) => {
				link.addEventListener("click", (e) => {
					e.preventDefault();
					const href = link.getAttribute("href") || "";
					const targetUrl = href.startsWith("#") ? `/space/${href}` : "/space/";
					try {
						if (window.top) {
							window.top.sessionStorage.setItem("czspig:classic-return", "/");
							window.top.location.href = targetUrl;
							return;
						}
					} catch {
						// fallback
					}
					window.location.href = targetUrl;
				});
			});
	}

	// 2. Preloader Count-Up
	const preloader = document.getElementById("preloader");
	const preloaderCount = document.getElementById("preloader-count");
	const preloaderFill = document.getElementById("preloader-fill");
	let pct = 0;
	const startTime = performance.now();
	const preloaderDuration = 540;

	if (isEmbed) {
		preloader?.remove();
	} else {
		function tickPreloader(now: number) {
			const t = Math.min((now - startTime) / preloaderDuration, 1);
			const eased = 1 - (1 - t) ** 3;
			pct = Math.round(eased * 100);
			if (preloaderCount)
				preloaderCount.textContent = String(pct).padStart(2, "0");
			if (preloaderFill) preloaderFill.style.width = `${pct}%`;
			if (t < 1) {
				requestAnimationFrame(tickPreloader);
			} else {
				setTimeout(() => {
					preloader?.classList.add("is-done");
					setTimeout(() => preloader?.remove(), 560);
				}, 60);
			}
		}
		requestAnimationFrame(tickPreloader);
	}

	// 3. Smooth Scroll Telemetry Loop -> Three.js
	let smoothY = window.scrollY;
	let lastSmoothY = smoothY;

	function scrollSyncLoop() {
		const targetY = window.scrollY;
		smoothY += (targetY - smoothY) * 0.11;
		const velocity = smoothY - lastSmoothY;
		lastSmoothY = smoothY;

		const maxScroll = Math.max(
			document.documentElement.scrollHeight - window.innerHeight,
			1,
		);
		const progress = Math.min(Math.max(smoothY / maxScroll, 0), 1);
		engine?.setScroll(progress, velocity);

		requestAnimationFrame(scrollSyncLoop);
	}
	requestAnimationFrame(scrollSyncLoop);

	// 4. Custom Magnetic Cosmic Cursor
	const cursorEl = document.getElementById("cosmos-cursor");
	const cursorDot = document.getElementById("cursor-dot");
	const cursorRing = document.getElementById("cursor-ring");
	const cursorLabel = document.getElementById("cursor-ring-label");

	let pointerX = window.innerWidth / 2;
	let pointerY = window.innerHeight / 2;
	let ringX = pointerX;
	let ringY = pointerY;
	let cursorVisible = false;

	window.addEventListener("pointermove", (e) => {
		pointerX = e.clientX;
		pointerY = e.clientY;
		engine?.setMouse(pointerX, pointerY);

		if (e.pointerType === "mouse" && cursorEl) {
			if (!cursorVisible) {
				cursorVisible = true;
				cursorEl.classList.add("is-visible");
			}
			const target = e.target as HTMLElement | null;
			const hoverTarget = target?.closest<HTMLElement>(
				"[data-cursor], a, button, .work-card",
			);
			if (hoverTarget) {
				cursorEl.classList.add("is-hover");
				if (cursorLabel) {
					cursorLabel.textContent =
						hoverTarget.getAttribute("data-cursor") || "VIEW";
				}
			} else {
				cursorEl.classList.remove("is-hover");
			}
		}
	});

	window.addEventListener("pointerleave", () => {
		cursorVisible = false;
		cursorEl?.classList.remove("is-visible");
	});

	function cursorLoop() {
		ringX += (pointerX - ringX) * 0.16;
		ringY += (pointerY - ringY) * 0.16;
		if (cursorDot) {
			cursorDot.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0)`;
		}
		if (cursorRing) {
			cursorRing.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
		}
		requestAnimationFrame(cursorLoop);
	}
	requestAnimationFrame(cursorLoop);

	// Background click -> Killua Lightning Shockwave Pulse
	window.addEventListener("click", (e) => {
		const target = e.target as HTMLElement | null;
		if (
			target?.closest(
				"a, button, input, .work-card, .orbit-card, .detail-drawer, .menu-overlay, .lightbox, .cosmic-console, .capsule-panel, .quote-box",
			)
		) {
			return;
		}
		engine?.triggerPulse(e.clientX, e.clientY);
	});

	// 5. Scroll Reveal & Left Rail Active Section Tracking
	const revealEls = document.querySelectorAll<HTMLElement>(".reveal");
	const revealObserver = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (entry.isIntersecting) {
					entry.target.classList.add("is-in");
				}
			}
		},
		{ threshold: 0.12 },
	);
	revealEls.forEach((el) => {
		revealObserver.observe(el);
	});

	const actEls = document.querySelectorAll<HTMLElement>("section[data-act]");
	const railDots = document.querySelectorAll<HTMLButtonElement>(".rail-dot");

	const actObserver = new IntersectionObserver(
		(entries) => {
			for (const entry of entries) {
				if (entry.isIntersecting) {
					const actId = entry.target.getAttribute("data-act");
					railDots.forEach((dot) => {
						dot.classList.toggle(
							"is-active",
							dot.getAttribute("data-target") === actId,
						);
					});
				}
			}
		},
		{ threshold: 0.35 },
	);
	actEls.forEach((el) => {
		actObserver.observe(el);
	});

	railDots.forEach((dot) => {
		dot.addEventListener("click", () => {
			const id = dot.getAttribute("data-target");
			if (id) {
				document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
			}
		});
	});

	// 6. Quote Cycler (Act 2)
	const quoteEl = document.getElementById("quote-text");
	const quoteNextBtn = document.getElementById("quote-next");
	let quoteIdx = 0;
	quoteNextBtn?.addEventListener("click", () => {
		if (!payload.profile.quotes.length || !quoteEl) return;
		quoteIdx = (quoteIdx + 1) % payload.profile.quotes.length;
		quoteEl.style.opacity = "0";
		setTimeout(() => {
			quoteEl.textContent = payload.profile.quotes[quoteIdx];
			quoteEl.style.opacity = "1";
		}, 160);
	});

	// 7. Featured Work Cards: 3D Perspective Tilt + Sheen + Drawer
	const drawerBackdrop = document.getElementById("drawer-backdrop");
	const detailDrawer = document.getElementById("detail-drawer");
	const drawerBody = document.getElementById("drawer-body");
	const drawerClose = document.getElementById("drawer-close");

	function openDrawer(html: string) {
		if (!drawerBody || !detailDrawer || !drawerBackdrop) return;
		drawerBody.innerHTML = html;
		drawerBackdrop.classList.add("is-open");
		detailDrawer.classList.add("is-open");
		detailDrawer.removeAttribute("aria-hidden");
		detailDrawer.inert = false;
		document.body.style.overflow = "hidden";
	}

	function closeDrawer() {
		drawerBackdrop?.classList.remove("is-open");
		detailDrawer?.classList.remove("is-open");
		detailDrawer?.setAttribute("aria-hidden", "true");
		if (detailDrawer) detailDrawer.inert = true;
		document.body.style.overflow = "";
	}
	if (detailDrawer) {
		detailDrawer.setAttribute("aria-hidden", "true");
		detailDrawer.inert = true;
	}

	drawerBackdrop?.addEventListener("click", closeDrawer);
	drawerClose?.addEventListener("click", closeDrawer);

	function openProjectDrawer(project: SpaceProject) {
		const tagsHtml = project.techStack
			.map((t) => `<span class="chip">${escapeHtml(t)}</span>`)
			.join("");
		const visitBtn = project.visitUrl
			? `<a class="lusion-pill lusion-pill--primary" href="${escapeHtml(project.visitUrl)}" target="_blank" rel="noopener noreferrer" data-cursor="OPEN"><span class="pill-dot"></span><span class="pill-slot"><span>${escapeHtml(project.visitLabel || "在线体验")}</span><span>${escapeHtml(project.visitLabel || "在线体验")}</span></span></a>`
			: "";
		const repoBtn = project.sourceCode
			? `<a class="lusion-pill" href="${escapeHtml(project.sourceCode)}" target="_blank" rel="noopener noreferrer" data-cursor="CODE"><span class="pill-slot"><span>GitHub 源码</span><span>GitHub 源码</span></span></a>`
			: "";

		openDrawer(`
			<div class="drawer-cover">
				<img src="${escapeHtml(project.image)}" alt="${escapeHtml(project.title)}" />
			</div>
			<div class="eyebrow" style="margin-top:1.35rem;margin-bottom:0.4rem;">${escapeHtml(project.startDate)} · ${escapeHtml(project.category.toUpperCase())}</div>
			<h3 class="drawer-title">${escapeHtml(project.title)}</h3>
			<div class="work-tags" style="margin:0.85rem 0 1.25rem;">${tagsHtml}</div>
			<p class="drawer-desc">${escapeHtml(project.description)}</p>
			<div class="drawer-actions">${visitBtn}${repoBtn}</div>
		`);
	}

	function openAnimeDrawer(item: SpaceAnime) {
		const genres = item.genre
			.map((g) => `<span class="chip">${escapeHtml(g)}</span>`)
			.join("");
		const linkBtn = item.link
			? `<a class="lusion-pill lusion-pill--primary" href="${escapeHtml(item.link)}" target="_blank" rel="noopener noreferrer" data-cursor="WATCH"><span class="pill-dot"></span><span class="pill-slot"><span>前往观看</span><span>前往观看</span></span></a>`
			: "";
		openDrawer(`
			<div class="drawer-cover">
				<img src="${escapeHtml(item.cover)}" alt="${escapeHtml(item.title)}" />
			</div>
			<div class="eyebrow" style="margin-top:1.35rem;margin-bottom:0.4rem;">★ ${item.rating.toFixed(1)} · ${escapeHtml(item.year)} · ${escapeHtml(item.studio || "ANIME")}</div>
			<h3 class="drawer-title">${escapeHtml(item.title)}</h3>
			<div class="work-tags" style="margin:0.85rem 0 1.25rem;">
				<span class="chip">${escapeHtml(item.episodes || `${item.totalEpisodes} 集`)}</span>
				${genres}
			</div>
			<p class="drawer-desc">${escapeHtml(item.description || "星海追番典藏")}</p>
			<div class="drawer-actions">${linkBtn}<a class="lusion-pill" href="/anime/" data-no-swup><span class="pill-slot"><span>经典追番页</span><span>经典追番页</span></span></a></div>
		`);
	}

	document.querySelectorAll<HTMLElement>(".work-card").forEach((card) => {
		const id = card.getAttribute("data-project-id");
		const project = payload.projects.find((p) => p.id === id);

		card.addEventListener("pointermove", (e) => {
			if (e.pointerType !== "mouse") return;
			const rect = card.getBoundingClientRect();
			const rx = (e.clientX - rect.left) / rect.width;
			const ry = (e.clientY - rect.top) / rect.height;
			card.style.setProperty("--mx", `${(rx * 100).toFixed(1)}%`);
			card.style.setProperty("--my", `${(ry * 100).toFixed(1)}%`);
			const tiltX = (0.5 - ry) * 7;
			const tiltY = (rx - 0.5) * 8;
			card.style.transform = `perspective(950px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg) translateY(-4px)`;
		});

		card.addEventListener("pointerleave", () => {
			card.style.transform = "";
		});

		card.addEventListener("click", () => {
			if (project) openProjectDrawer(project);
		});
	});

	// 8. Album Darkroom Lightbox
	const lightbox = document.getElementById("lightbox");
	const lightboxTitle = document.getElementById("lightbox-title");
	const lightboxCounter = document.getElementById("lightbox-counter");
	const lightboxImg = document.getElementById(
		"lightbox-img",
	) as HTMLImageElement | null;
	const lightboxThumbs = document.getElementById("lightbox-thumbs");
	const lightboxClose = document.getElementById("lightbox-close");
	const lightboxPrev = document.getElementById("lightbox-prev");
	const lightboxNext = document.getElementById("lightbox-next");

	let activeAlbum: SpaceAlbum | null = null;
	let activePhotoIdx = 0;

	function renderLightboxPhoto() {
		if (!activeAlbum || !lightboxImg) return;
		const photos = activeAlbum.photos.length
			? activeAlbum.photos
			: [{ src: activeAlbum.cover, alt: activeAlbum.title }];
		activePhotoIdx = (activePhotoIdx + photos.length) % photos.length;
		const photo = photos[activePhotoIdx];
		lightboxImg.src = photo.src;
		lightboxImg.alt = photo.alt;
		if (lightboxTitle) lightboxTitle.textContent = activeAlbum.title;
		if (lightboxCounter) {
			lightboxCounter.textContent = `${String(activePhotoIdx + 1).padStart(2, "0")} / ${String(photos.length).padStart(2, "0")}`;
		}
		lightboxThumbs?.querySelectorAll(".lightbox-thumb").forEach((el, idx) => {
			el.classList.toggle("is-active", idx === activePhotoIdx);
		});
	}

	function openAlbumLightbox(album: SpaceAlbum) {
		activeAlbum = album;
		activePhotoIdx = 0;
		const photos = album.photos.length
			? album.photos
			: [{ src: album.cover, alt: album.title }];
		if (lightboxThumbs) {
			lightboxThumbs.innerHTML = photos
				.map(
					(ph, idx) =>
						`<button type="button" class="lightbox-thumb ${idx === 0 ? "is-active" : ""}" data-photo-idx="${idx}"><img src="${escapeHtml(ph.src)}" alt="" loading="lazy" /></button>`,
				)
				.join("");
			lightboxThumbs
				.querySelectorAll<HTMLButtonElement>(".lightbox-thumb")
				.forEach((btn) => {
					btn.addEventListener("click", () => {
						activePhotoIdx = Number(btn.getAttribute("data-photo-idx") || 0);
						renderLightboxPhoto();
					});
				});
		}
		renderLightboxPhoto();
		lightbox?.classList.add("is-open");
		document.body.style.overflow = "hidden";
	}

	function closeLightbox() {
		lightbox?.classList.remove("is-open");
		document.body.style.overflow = "";
		activeAlbum = null;
	}

	lightboxClose?.addEventListener("click", closeLightbox);
	lightboxPrev?.addEventListener("click", () => {
		activePhotoIdx -= 1;
		renderLightboxPhoto();
	});
	lightboxNext?.addEventListener("click", () => {
		activePhotoIdx += 1;
		renderLightboxPhoto();
	});

	// 9. Act 4: 3D Orbital Archive Carousel
	const orbitStage = document.getElementById("orbit-stage");
	const orbitTrack = document.getElementById("orbit-track");
	const orbitStatus = document.getElementById("orbit-status");
	const orbitSearch = document.getElementById(
		"orbit-search",
	) as HTMLInputElement | null;
	const orbitPrevBtn = document.getElementById("orbit-prev");
	const orbitNextBtn = document.getElementById("orbit-next");
	const orbitTabBtns =
		document.querySelectorAll<HTMLButtonElement>(".orbit-tab");

	let activeTab: OrbitTab = "posts";
	let searchQuery = "";
	let orbitCards: HTMLElement[] = [];
	let orbitTarget = 0;
	let orbitCurrent = 0;
	let currentItems: (SpacePost | SpaceAnime | SpaceAlbum | SpaceDiary)[] = [];

	function getFilteredItems(): (
		| SpacePost
		| SpaceAnime
		| SpaceAlbum
		| SpaceDiary
	)[] {
		const q = searchQuery.trim().toLowerCase();
		if (activeTab === "posts") {
			return q
				? payload.posts.filter(
						(p) =>
							p.title.toLowerCase().includes(q) ||
							p.category.toLowerCase().includes(q) ||
							p.tags.some((t) => t.toLowerCase().includes(q)),
					)
				: payload.posts;
		}
		if (activeTab === "anime") {
			return q
				? payload.anime.filter(
						(a) =>
							a.title.toLowerCase().includes(q) ||
							a.studio.toLowerCase().includes(q) ||
							a.genre.some((g) => g.toLowerCase().includes(q)),
					)
				: payload.anime;
		}
		if (activeTab === "albums") {
			return q
				? payload.albums.filter(
						(a) =>
							a.title.toLowerCase().includes(q) ||
							a.description.toLowerCase().includes(q),
					)
				: payload.albums;
		}
		return q
			? payload.diary.filter((d) => d.content.toLowerCase().includes(q))
			: payload.diary;
	}

	function buildOrbitCard(
		item: SpacePost | SpaceAnime | SpaceAlbum | SpaceDiary,
		idx: number,
	): HTMLElement {
		const el = document.createElement("article");
		el.className = "orbit-card";
		el.setAttribute("data-cursor", activeTab === "posts" ? "READ" : "EXPLORE");

		if (activeTab === "posts") {
			const post = item as SpacePost;
			const coverHtml = post.image
				? `<div class="orbit-card-cover"><img src="${escapeHtml(post.image)}" alt="${escapeHtml(post.title)}" loading="lazy" /><span class="orbit-card-badge">${escapeHtml(post.category)}</span></div>`
				: `<div class="orbit-card-cover orbit-card-cover--typo">
						<span class="chip" style="align-self:flex-start;">${escapeHtml(post.category)}</span>
						<div style="font-family:ui-monospace,monospace;font-size:2.4rem;font-weight:300;opacity:0.25;letter-spacing:-0.05em;">${String(idx + 1).padStart(2, "0")}</div>
				   </div>`;
			el.innerHTML = `
				${coverHtml}
				<div class="orbit-card-body">
					<div class="orbit-card-meta">${escapeHtml(post.date)}${post.pinned ? " · PINNED" : ""}</div>
					<h4 class="orbit-card-title">${escapeHtml(post.title)}</h4>
					<p class="orbit-card-desc">${escapeHtml(post.description)}</p>
					<div class="orbit-card-foot"><span>阅读全文</span><span>↗</span></div>
				</div>
			`;
			el.addEventListener("click", () => {
				if (wasDragged) return;
				if (Math.abs(idx - Math.round(orbitTarget)) > 0) {
					orbitTarget = idx;
					return;
				}
				window.location.href = post.url;
			});
		} else if (activeTab === "anime") {
			const anime = item as SpaceAnime;
			el.innerHTML = `
				<div class="orbit-card-cover">
					<img src="${escapeHtml(anime.cover)}" alt="${escapeHtml(anime.title)}" loading="lazy" />
					<span class="orbit-card-badge">★ ${anime.rating.toFixed(1)}</span>
				</div>
				<div class="orbit-card-body">
					<div class="orbit-card-meta">${escapeHtml(anime.year)} · ${escapeHtml(anime.studio || anime.episodes)}</div>
					<h4 class="orbit-card-title">${escapeHtml(anime.title)}</h4>
					<p class="orbit-card-desc">${escapeHtml(anime.description || anime.genre.join(" / "))}</p>
					<div class="orbit-card-foot"><span>${escapeHtml(anime.episodes || `${anime.totalEpisodes} 集`)}</span><span>详情 →</span></div>
				</div>
			`;
			el.addEventListener("click", () => {
				if (wasDragged) return;
				if (Math.abs(idx - Math.round(orbitTarget)) > 0) {
					orbitTarget = idx;
					return;
				}
				openAnimeDrawer(anime);
			});
		} else if (activeTab === "albums") {
			const album = item as SpaceAlbum;
			el.innerHTML = `
				<div class="orbit-card-cover">
					<img src="${escapeHtml(album.cover)}" alt="${escapeHtml(album.title)}" loading="lazy" />
					<span class="orbit-card-badge">${album.photoCount} 张</span>
				</div>
				<div class="orbit-card-body">
					<div class="orbit-card-meta">${escapeHtml(album.date)}</div>
					<h4 class="orbit-card-title">${escapeHtml(album.title)}</h4>
					<p class="orbit-card-desc">${escapeHtml(album.description)}</p>
					<div class="orbit-card-foot"><span>进入光影暗房</span><span>✦</span></div>
				</div>
			`;
			el.addEventListener("click", () => {
				if (wasDragged) return;
				if (Math.abs(idx - Math.round(orbitTarget)) > 0) {
					orbitTarget = idx;
					return;
				}
				openAlbumLightbox(album);
			});
		} else {
			const diary = item as SpaceDiary;
			const firstImg = diary.images[0];
			const coverHtml = firstImg
				? `<div class="orbit-card-cover"><img src="${escapeHtml(firstImg)}" alt="" loading="lazy" />${diary.mood ? `<span class="orbit-card-badge">${escapeHtml(diary.mood)}</span>` : ""}</div>`
				: `<div class="orbit-card-cover orbit-card-cover--typo"><span class="chip" style="align-self:flex-start;">${escapeHtml(diary.mood || "随记")}</span></div>`;
			el.innerHTML = `
				${coverHtml}
				<div class="orbit-card-body">
					<div class="orbit-card-meta">${escapeHtml(diary.date)}${diary.location ? ` · ${escapeHtml(diary.location)}` : ""}</div>
					<p class="orbit-card-desc" style="-webkit-line-clamp:5;color:var(--c-text);">${escapeHtml(diary.content)}</p>
					<div class="orbit-card-foot"><span>${escapeHtml(diary.tags.map((t) => `#${t}`).join(" "))}</span><span><a href="/diary/" data-no-swup>全部日记 ↗</a></span></div>
				</div>
			`;
			el.addEventListener("click", () => {
				if (wasDragged) return;
				orbitTarget = idx;
			});
		}

		return el;
	}

	function rebuildOrbit() {
		if (!orbitTrack) return;
		currentItems = getFilteredItems();
		orbitTrack.innerHTML = "";
		orbitCards = [];
		orbitTarget = 0;
		orbitCurrent = 0;

		if (currentItems.length === 0) {
			orbitTrack.innerHTML = `<div style="position:absolute;inset:0;display:grid;place-items:center;color:var(--c-muted);">星轨中未检索到匹配内容</div>`;
			if (orbitStatus) orbitStatus.textContent = "00 / 00";
			return;
		}

		currentItems.forEach((item, idx) => {
			const card = buildOrbitCard(item, idx);
			orbitTrack.appendChild(card);
			orbitCards.push(card);
		});
	}

	function orbitAnimateLoop() {
		if (orbitCards.length > 0) {
			orbitTarget = Math.max(0, Math.min(orbitCards.length - 1, orbitTarget));
			orbitCurrent += (orbitTarget - orbitCurrent) * 0.12;
			const spacing = window.innerWidth < 640 ? 255 : 315;
			const centerIdx = Math.round(orbitCurrent);

			for (let i = 0; i < orbitCards.length; i++) {
				const offset = i - orbitCurrent;
				const abs = Math.abs(offset);
				const card = orbitCards[i];
				if (abs > 3.6) {
					card.style.opacity = "0";
					card.style.pointerEvents = "none";
					continue;
				}
				const x = offset * spacing;
				const y = abs * abs * 7;
				const z = 110 - abs * 175;
				const rotY = Math.max(-52, Math.min(52, -offset * 21));
				const scale = Math.max(0.72, 1 - abs * 0.085);
				const opacity = Math.max(0, 1 - abs * 0.3);

				card.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${rotY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
				card.style.opacity = opacity.toFixed(3);
				card.style.zIndex = String(100 - Math.round(abs * 10));
				card.style.pointerEvents = abs < 2.4 ? "auto" : "none";
				card.classList.toggle("is-center", i === centerIdx);
			}

			if (orbitStatus) {
				orbitStatus.textContent = `${String(centerIdx + 1).padStart(2, "0")} / ${String(orbitCards.length).padStart(2, "0")}  ·  拖拽或点击切换星轨`;
			}
		}
		requestAnimationFrame(orbitAnimateLoop);
	}

	// Pointer Drag for 3D Orbital Carousel
	let isDragging = false;
	let wasDragged = false;
	let dragStartX = 0;
	let dragStartTarget = 0;

	orbitStage?.addEventListener("pointerdown", (e) => {
		if ((e.target as HTMLElement)?.closest("a, button, input")) return;
		isDragging = true;
		wasDragged = false;
		dragStartX = e.clientX;
		dragStartTarget = orbitTarget;
		orbitStage.setPointerCapture(e.pointerId);
	});

	orbitStage?.addEventListener("pointermove", (e) => {
		if (!isDragging) return;
		const dx = e.clientX - dragStartX;
		if (Math.abs(dx) > 6) wasDragged = true;
		orbitTarget = dragStartTarget - dx / 250;
	});

	const endDrag = () => {
		if (!isDragging) return;
		isDragging = false;
		orbitTarget = Math.round(orbitTarget);
		setTimeout(() => {
			wasDragged = false;
		}, 60);
	};
	orbitStage?.addEventListener("pointerup", endDrag);
	orbitStage?.addEventListener("pointercancel", endDrag);

	orbitPrevBtn?.addEventListener("click", () => {
		orbitTarget = Math.max(0, Math.round(orbitTarget) - 1);
	});
	orbitNextBtn?.addEventListener("click", () => {
		orbitTarget = Math.min(orbitCards.length - 1, Math.round(orbitTarget) + 1);
	});

	orbitTabBtns.forEach((btn) => {
		btn.addEventListener("click", () => {
			const tab = btn.getAttribute("data-orbit-tab") as OrbitTab;
			if (!tab || tab === activeTab) return;
			activeTab = tab;
			orbitTabBtns.forEach((b) => {
				b.classList.toggle("is-active", b === btn);
			});
			rebuildOrbit();
		});
	});

	orbitSearch?.addEventListener("input", () => {
		searchQuery = orbitSearch.value;
		rebuildOrbit();
	});

	rebuildOrbit();
	requestAnimationFrame(orbitAnimateLoop);

	// 10. Fullscreen Menu Toggle
	const menuBtn = document.getElementById("menu-toggle-btn");
	const menuOverlay = document.getElementById("menu-overlay");
	const menuCloseBtn = document.getElementById("menu-close-btn");

	function setMenuOpen(open: boolean) {
		menuOverlay?.classList.toggle("is-open", open);
		document.body.style.overflow = open ? "hidden" : "";
	}
	menuBtn?.addEventListener("click", () => setMenuOpen(true));
	menuCloseBtn?.addEventListener("click", () => setMenuOpen(false));
	menuOverlay
		?.querySelectorAll<HTMLAnchorElement>("a[href^='#']")
		.forEach((a) => {
			a.addEventListener("click", () => setMenuOpen(false));
		});

	// 11. Cosmic Console (Theme, Physics Mode, Eco Toggle)
	const themeBtns =
		document.querySelectorAll<HTMLButtonElement>("[data-set-theme]");
	const physicsBtns =
		document.querySelectorAll<HTMLButtonElement>("[data-set-physics]");
	const ecoBtn = document.getElementById("toggle-eco-btn");

	function syncThemeButtons(theme: CosmosThemeKey) {
		themeBtns.forEach((b) => {
			b.classList.toggle(
				"is-active",
				b.getAttribute("data-set-theme") === theme,
			);
		});
	}
	syncThemeButtons(savedTheme);

	themeBtns.forEach((btn) => {
		btn.addEventListener("click", () => {
			const theme = btn.getAttribute("data-set-theme") as CosmosThemeKey;
			if (!theme) return;
			document.documentElement.setAttribute("data-cosmos-theme", theme);
			localStorage.setItem("czspig-space-theme", theme);
			engine?.setTheme(theme);
			syncThemeButtons(theme);
		});
	});

	physicsBtns.forEach((btn) => {
		btn.addEventListener("click", () => {
			const mode = btn.getAttribute("data-set-physics") as PhysicsMode;
			if (!mode) return;
			engine?.setPhysicsMode(mode);
			physicsBtns.forEach((b) => {
				b.classList.toggle("is-active", b === btn);
			});
		});
	});

	let ecoEnabled = savedEco;
	if (ecoBtn) {
		ecoBtn.classList.toggle("is-active", ecoEnabled);
		ecoBtn.textContent = ecoEnabled ? "省电档：已开启" : "省电档：关闭";
		ecoBtn.addEventListener("click", () => {
			ecoEnabled = !ecoEnabled;
			localStorage.setItem("czspig-space-eco", ecoEnabled ? "1" : "0");
			engine?.setEcoMode(ecoEnabled);
			ecoBtn.classList.toggle("is-active", ecoEnabled);
			ecoBtn.textContent = ecoEnabled ? "省电档：已开启" : "省电档：关闭";
		});
	}

	// 12. Time Capsule Countdown
	const countdownEl = document.getElementById("capsule-countdown");
	if (countdownEl) {
		const openDate = new Date(payload.capsule.openAt.replaceAll(".", "-"));
		const diffDays = Math.ceil((openDate.getTime() - Date.now()) / 86400000);
		countdownEl.textContent =
			diffDays > 0 ? `距离启封还有 ${diffDays} 天` : "已到达启封时间线";
	}

	// 13. Return to Classic Blog Button
	const returnBtn = document.getElementById("return-classic-btn");
	returnBtn?.addEventListener("click", () => {
		let target = "/";
		try {
			const saved = sessionStorage.getItem("czspig:classic-return");
			if (saved?.startsWith("/") && !saved.startsWith("/space")) {
				target = saved;
			}
		} catch {
			// ignore storage errors
		}
		window.location.href = target;
	});

	// Keyboard shortcuts (Esc / Left / Right)
	window.addEventListener("keydown", (e) => {
		if (e.key === "Escape") {
			closeLightbox();
			closeDrawer();
			setMenuOpen(false);
		} else if (activeAlbum && e.key === "ArrowLeft") {
			activePhotoIdx -= 1;
			renderLightboxPhoto();
		} else if (activeAlbum && e.key === "ArrowRight") {
			activePhotoIdx += 1;
			renderLightboxPhoto();
		}
	});
}

if (document.readyState === "loading") {
	document.addEventListener("DOMContentLoaded", initSpaceApp, { once: true });
} else {
	initSpaceApp();
}
