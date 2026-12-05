import { profileConfig, siteConfig } from "@/config";
import animeRaw from "@/data/anime.json";
import {
	capsuleLetter,
	capsuleMeta,
	modelReleases,
	vendors,
} from "@/data/capsule";
import diaryRaw from "@/data/diary.json";
import { projectsData } from "@/data/projects";
import { scanAlbums } from "@/utils/album-scanner";
import { getSortedPostsList } from "@/utils/content-utils";

export interface SpaceProject {
	id: string;
	title: string;
	description: string;
	image: string;
	category: string;
	techStack: string[];
	status: string;
	visitUrl?: string;
	visitLabel?: string;
	sourceCode?: string;
	startDate: string;
	tags: string[];
}

export interface SpacePost {
	id: string;
	title: string;
	description: string;
	date: string;
	category: string;
	tags: string[];
	url: string;
	image?: string;
	pinned?: boolean;
}

export interface SpaceAnime {
	title: string;
	status: string;
	rating: number;
	cover: string;
	description: string;
	episodes: string;
	year: string;
	genre: string[];
	studio: string;
	link: string;
	progress: number;
	totalEpisodes: number;
}

export interface SpaceAlbum {
	id: string;
	title: string;
	description: string;
	cover: string;
	date: string;
	tags: string[];
	photoCount: number;
	photos: { src: string; alt: string; title?: string }[];
}

export interface SpaceDiary {
	id: number;
	content: string;
	date: string;
	images: string[];
	location?: string;
	mood?: string;
	tags: string[];
}

export interface SpacePayload {
	profile: {
		name: string;
		subtitle: string;
		bio: string;
		quotes: string[];
		siteStartDate: string;
	};
	stats: {
		posts: number;
		projects: number;
		anime: number;
		albums: number;
		photos: number;
		releases: number;
	};
	projects: SpaceProject[];
	posts: SpacePost[];
	anime: SpaceAnime[];
	albums: SpaceAlbum[];
	diary: SpaceDiary[];
	capsule: {
		sealedAt: string;
		openAt: string;
		model: string;
		releaseCount: number;
		vendors: { name: string; company: string; color: string; latest: string }[];
		excerpt: string;
	};
}

function formatDate(value: Date | string | undefined): string {
	if (!value) return "";
	const d = value instanceof Date ? value : new Date(value);
	if (Number.isNaN(d.getTime())) return String(value);
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, "0");
	const day = String(d.getDate()).padStart(2, "0");
	return `${y}.${m}.${day}`;
}

export async function getSpacePayload(): Promise<SpacePayload> {
	const [sortedPosts, rawAlbums] = await Promise.all([
		getSortedPostsList(),
		scanAlbums(),
	]);

	const posts: SpacePost[] = sortedPosts.map((post) => {
		const rawImg = post.data.image?.trim() ?? "";
		const usableImage =
			rawImg.startsWith("/") || /^https?:\/\//i.test(rawImg)
				? rawImg
				: undefined;
		return {
			id: post.id,
			title: post.data.title,
			description: post.data.description || "进入星海典籍阅读完整内容",
			date: formatDate(post.data.published),
			category: post.data.category || "笔记",
			tags: Array.isArray(post.data.tags) ? post.data.tags.slice(0, 4) : [],
			url: post.url || `/posts/${post.id}/`,
			image: usableImage,
			pinned: Boolean(post.data.pinned),
		};
	});

	// Order projects to spotlight the most visually iconic 3D / art / AI works first
	const priorityIds = [
		"czspig-oil-paint",
		"czspig-virtual-gallery",
		"czspig-genesis",
		"czspig-book-of-hours",
		"czspig-school-of-athens",
		"czspig-agentbluff",
		"czspig-social-agent",
		"czspig-repo-lab",
		"czspig-product-critic",
		"czspig-work-hunter",
		"njupt-ima-wiki",
		"czspig-blog",
	];
	const orderedProjects = [...projectsData].sort((a, b) => {
		const ia = priorityIds.indexOf(a.id);
		const ib = priorityIds.indexOf(b.id);
		return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
	});

	const projects: SpaceProject[] = orderedProjects.map((p) => ({
		id: p.id,
		title: p.title,
		description: p.description,
		image: p.image,
		category: p.category,
		techStack: p.techStack,
		status: p.status,
		visitUrl: p.visitUrl || p.liveDemo || undefined,
		visitLabel: p.visitLabel || "在线体验",
		sourceCode: p.sourceCode,
		startDate: p.startDate.replaceAll("-", "."),
		tags: p.tags || [],
	}));

	const animeList = (animeRaw as SpaceAnime[])
		.map((item) => ({
			title: item.title,
			status: item.status || "completed",
			rating: Number(item.rating) || 0,
			cover: item.cover || "",
			description: item.description || "",
			episodes: item.episodes || "",
			year: String(item.year || ""),
			genre: Array.isArray(item.genre) ? item.genre : [],
			studio: item.studio || "",
			link: item.link || "",
			progress: Number(item.progress) || 0,
			totalEpisodes: Number(item.totalEpisodes) || 0,
		}))
		.sort((a, b) => b.rating - a.rating);

	// Deduplicate child albums from top-level if desired, or show all non-empty albums
	const albums: SpaceAlbum[] = rawAlbums
		.filter((a) => !a.password)
		.sort((a, b) => b.photos.length - a.photos.length)
		.map((a) => ({
			id: a.id,
			title: a.title,
			description: a.description || "光影典藏相册",
			cover: a.cover,
			date: a.date.replaceAll("-", "."),
			tags: a.tags || [],
			photoCount: a.photos.length,
			photos: a.photos.slice(0, 36).map((ph) => ({
				src: ph.src,
				alt: ph.alt || a.title,
				title: ph.title,
			})),
		}));

	const totalPhotos = rawAlbums
		.filter((a) => !a.parentId)
		.reduce((sum, a) => sum + a.photos.length, 0);

	const diary: SpaceDiary[] = (diaryRaw as SpaceDiary[])
		.map((d) => ({
			id: d.id,
			content: d.content,
			date: formatDate(d.date),
			images: Array.isArray(d.images) ? d.images : [],
			location: d.location,
			mood: d.mood,
			tags: Array.isArray(d.tags) ? d.tags : [],
		}))
		.sort((a, b) => b.id - a.id);

	const quotes = Array.isArray(siteConfig.banner.homeText?.subtitle)
		? siteConfig.banner.homeText.subtitle
		: ["小杰，你就是光。 —— 奇犽"];

	return {
		profile: {
			name: profileConfig.name,
			subtitle: siteConfig.subtitle || "神速·雷光",
			bio: profileConfig.bio || "雷光一闪，神速前行 ⚡",
			quotes,
			siteStartDate: siteConfig.siteStartDate || "2026-10-09",
		},
		stats: {
			posts: posts.length,
			projects: projects.length,
			anime: animeList.length,
			albums: albums.length,
			photos: totalPhotos,
			releases: modelReleases.length,
		},
		projects,
		posts,
		anime: animeList,
		albums,
		diary,
		capsule: {
			sealedAt: capsuleMeta.sealedAt.replaceAll("-", "."),
			openAt: capsuleMeta.openAt.replaceAll("-", "."),
			model: capsuleMeta.model,
			releaseCount: modelReleases.length,
			vendors: Object.values(vendors).map((v) => ({
				name: v.name,
				company: v.company,
				color: v.color,
				latest: v.latest,
			})),
			excerpt: capsuleLetter[1] || "",
		},
	};
}
