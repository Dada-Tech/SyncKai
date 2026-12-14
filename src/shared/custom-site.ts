import { isRecord } from './guards';
import { releasedEpisodes } from './released-episodes';
import type { WatchingEntry } from './watching.types';

// Site personnel (Réglages › Plateformes) : « Ouvrir » cherche la série sur ce site. Le modèle d'URL de recherche
// contient `{title}`, remplacé par le titre encodé. Fonctions pures.

/** Repère du titre dans le modèle d'URL */
export const TITLE_TOKEN = '{title}';

/** Titre cherché : anglais (souvent repris tel quel par ces sites) ou romaji */
export type CustomSiteTitle = 'english' | 'romaji';
export const CUSTOM_SITE_TITLES: readonly CustomSiteTitle[] = ['english', 'romaji'];

/** Modèle d'URL de recherche valide (https, contient `{title}`), espaces retirés ; null sinon */
export function normalizeSearchTemplate(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const template = raw.trim();
  if (!template.includes(TITLE_TOKEN)) return null;
  try {
    return new URL(template.replaceAll(TITLE_TOKEN, 'x')).protocol === 'https:' ? template : null;
  } catch {
    return null;
  }
}

/** Nom affiché du site (« anikototv.bz ») : hôte du modèle sans « www. » ; null si le modèle est invalide */
export function customSiteName(template: string): string | null {
  const valid = normalizeSearchTemplate(template);
  return valid === null ? null : new URL(valid.replaceAll(TITLE_TOKEN, 'x')).hostname.replace(/^www\./, '');
}

/** Page de recherche du site pour un titre */
export function customSearchUrl(template: string, title: string): string {
  return template.replaceAll(TITLE_TOKEN, encodeURIComponent(title.trim()));
}

/** Titre à chercher : celui choisi s'il est connu, sinon l'autre, sinon le titre affiché */
export function customSearchTitle(entry: Pick<WatchingEntry, 'title' | 'titleEnglish' | 'titleRomaji'>, choice: CustomSiteTitle): string {
  const english = entry.titleEnglish ?? null;
  const romaji = entry.titleRomaji ?? null;
  return (choice === 'english' ? (english ?? romaji) : (romaji ?? english)) ?? entry.title;
}

// ─── Liens appris en regardant (modèle d'URL d'épisode : `{slug}` et `{episode}`) ─────────────

/** Repères du modèle d'URL d'épisode : partie propre à la série (« romelia-war-chronicle-afb94 ») et numéro */
export const SLUG_TOKEN = '{slug}';
export const EPISODE_TOKEN = '{episode}';

/** Modèle d'URL d'épisode valide (https, contient `{slug}` puis `{episode}`), espaces retirés ; null sinon */
export function normalizeEpisodeTemplate(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const template = raw.trim();
  const slugAt = template.indexOf(SLUG_TOKEN);
  // `{slug}` dans le chemin uniquement (jamais dans l'hôte), `{episode}` après lui
  const pathAt = template.indexOf('/', template.indexOf('://') + 3);
  if (slugAt < 0 || pathAt < 0 || slugAt < pathAt || template.indexOf(EPISODE_TOKEN) < slugAt) return null;
  try {
    return new URL(template.replace(SLUG_TOKEN, 'x').replace(EPISODE_TOKEN, '1')).protocol === 'https:' ? template : null;
  } catch {
    return null;
  }
}

/** Hôte du modèle d'épisode (« anikototv.bz »), null s'il est invalide */
export function episodeTemplateHost(template: string): string | null {
  const valid = normalizeEpisodeTemplate(template);
  return valid === null ? null : new URL(valid.replace(SLUG_TOKEN, 'x').replace(EPISODE_TOKEN, '1')).hostname;
}

/** Page d'un épisode : `{slug}` et `{episode}` remplacés */
export function customEpisodeUrl(template: string, slug: string, episode: number): string {
  return template.replace(SLUG_TOKEN, encodeURIComponent(slug)).replace(EPISODE_TOKEN, String(episode));
}

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Slug lu dans une adresse du site : tout ce qui précède `{slug}` dans le modèle, puis un segment de chemin. Couvre la
 * page d'épisode comme la page de la série (`/watch/{slug}` seul). null si l'adresse ne suit pas le modèle.
 */
export function slugFromUrl(template: string, url: string): string | null {
  const valid = normalizeEpisodeTemplate(template);
  if (valid === null) return null;
  const prefix = valid.slice(0, valid.indexOf(SLUG_TOKEN));
  const match = new RegExp(`^${escapeRegExp(prefix)}([^/?#]+)(?:[/?#]|$)`, 'i').exec(url);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]).toLowerCase();
  } catch {
    return null;
  }
}

/** Titre → slug (« Frieren: Beyond Journey’s End » → « frieren-beyond-journeys-end ») */
export function slugify(title: string, apostrophe: '' | '-' = ''): string {
  return title
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/['’]/g, apostrophe)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Slugs possibles d'un titre : apostrophe retirée (journeys) ou changée en tiret (journey-s), selon le site */
function titleSlugs(title: string | null | undefined): string[] {
  if (!title) return [];
  const dropped = slugify(title);
  const dashed = slugify(title, '-');
  return dashed === dropped ? [dropped] : [dropped, dashed];
}

/** Code ajouté par certains sites après le titre (« -afb94 ») : un seul segment court */
const SITE_CODE = /^-[a-z0-9]{2,10}$/;

/**
 * Série de la liste dont un titre (anglais, romaji ou affiché) donne le slug : égalité, ou titre suivi d'un seul code
 * court du site. Le titre le plus long l'emporte (« frieren-season-2 » plutôt que « frieren ») ; ex æquo entre deux
 * séries → null (rien n'est deviné).
 */
export function matchSlug<T extends Pick<WatchingEntry, 'mediaId' | 'title' | 'titleEnglish' | 'titleRomaji'>>(slug: string, entries: readonly T[]): T | null {
  let best: { entry: T; length: number } | null = null;
  let tied = false;
  for (const entry of entries) {
    if (entry.mediaId === null) continue;
    for (const base of [entry.titleEnglish, entry.titleRomaji, entry.title].flatMap(titleSlugs)) {
      if (base.length < 2 || !(slug === base || (slug.startsWith(base) && SITE_CODE.test(slug.slice(base.length))))) continue;
      if (best === null || base.length > best.length) {
        best = { entry, length: base.length };
        tied = false;
      } else if (base.length === best.length && best.entry.mediaId !== entry.mediaId) {
        tied = true;
      }
    }
  }
  return best !== null && !tied ? best.entry : null;
}

/** Site personnel vu par l'agenda : modèles valides (null si absents) et slugs appris de ce site, par fiche AniList */
export interface CustomAgendaSite {
  searchTemplate: string | null;
  episodeTemplate: string | null;
  slugs: Readonly<Record<string, string>>;
}

/**
 * « Ouvrir » d'une ligne de l'agenda sur le site personnel : épisode de la ligne s'il est diffusé (heure japonaise), sinon
 * le précédent (jamais un épisode pas encore sorti) ; sans lien appris, recherche du titre ; null sans site configuré.
 */
export function customAgendaOpen(
  row: { mediaId: number; episode: number; airingAt: number; title: string },
  site: CustomAgendaSite,
  now: number,
): { kind: 'episode' | 'search'; url: string } | null {
  const slug = site.slugs[String(row.mediaId)];
  if (site.episodeTemplate !== null && slug !== undefined) {
    const episode = row.airingAt * 1000 <= now ? row.episode : Math.max(1, row.episode - 1);
    return { kind: 'episode', url: customEpisodeUrl(site.episodeTemplate, slug, episode) };
  }
  return site.searchTemplate === null ? null : { kind: 'search', url: customSearchUrl(site.searchTemplate, row.title) };
}

/**
 * Épisode ouvert par « Ouvrir » : le suivant, sans dépasser le dernier sorti à `now` (série en diffusion à jour : le
 * dernier sorti, jamais un épisode annoncé) ni le dernier de la série ; au moins le premier.
 */
export function nextEpisodeNumber(entry: WatchingEntry, now: number): number {
  let episode = entry.progress + 1;
  if (entry.totalEpisodes !== null && entry.totalEpisodes > 0) episode = Math.min(episode, entry.totalEpisodes);
  const released = releasedEpisodes(entry, now);
  if (released !== null && released > 0) episode = Math.min(episode, released);
  return Math.max(1, episode);
}

/** Liens appris pour le site : hôte du modèle (changer de site repart de zéro) et slug par fiche AniList */
export interface CustomSiteLinks {
  host: string;
  slugs: Record<string, { slug: string; at: number }>;
}

/** Fiches mémorisées au plus (les moins récentes oubliées) */
export const MAX_CUSTOM_SITE_LINKS = 500;

/** Liens mémorisés de tous les sites, par hôte (forme du stockage) */
export type CustomSiteSlugs = Record<string, CustomSiteLinks['slugs']>;

const HOST = /^[a-z0-9.-]{1,253}$/;

/** Slugs valides d'un site (entrées illisibles ignorées) */
function parseSlugs(value: unknown): CustomSiteLinks['slugs'] {
  const slugs: CustomSiteLinks['slugs'] = {};
  if (!isRecord(value)) return slugs;
  for (const [key, item] of Object.entries(value)) {
    if (!/^[1-9]\d{0,9}$/.test(key) || !isRecord(item)) continue;
    const { slug, at } = item;
    if (typeof slug === 'string' && /^[^/?#\s]{1,200}$/.test(slug) && typeof at === 'number') slugs[key] = { slug, at };
  }
  return slugs;
}

/** Valeur du stockage → liens par site. Ancien format (`{ host, slugs }`, un seul site) repris pour ce site. */
export function parseCustomSiteSlugs(value: unknown): CustomSiteSlugs {
  if (!isRecord(value)) return {};
  if (typeof value.host === 'string') return HOST.test(value.host) ? { [value.host]: parseSlugs(value.slugs) } : {};
  const sites: CustomSiteSlugs = {};
  for (const [host, slugs] of Object.entries(value)) if (HOST.test(host)) sites[host] = parseSlugs(slugs);
  return sites;
}

/** Liens du site `host` (vides s'il n'en a aucun) */
export function linksForSite(sites: CustomSiteSlugs, host: string): CustomSiteLinks {
  return { host, slugs: sites[host] ?? {} };
}

/**
 * Mémorise le slug d'une fiche pour le site `host` ; null si rien ne change (pas d'écriture). Au-delà du maximum (tous
 * sites confondus), les liens les plus anciens partent ; un site sans lien disparaît.
 */
export function rememberCustomSlug(sites: CustomSiteSlugs, host: string, mediaId: number, slug: string, now: number, max = MAX_CUSTOM_SITE_LINKS): CustomSiteSlugs | null {
  const key = String(mediaId);
  if (sites[host]?.[key]?.slug === slug) return null;
  const next: CustomSiteSlugs = Object.fromEntries(Object.entries(sites).map(([site, slugs]) => [site, { ...slugs }]));
  next[host] = { ...next[host], [key]: { slug, at: now } };
  const all = Object.entries(next).flatMap(([site, slugs]) => Object.entries(slugs).map(([id, item]) => ({ site, id, at: item.at })));
  if (all.length > max) {
    const oldest = all.filter((item) => !(item.site === host && item.id === key)).sort((a, b) => a.at - b.at);
    for (const stale of oldest.slice(0, all.length - max)) delete next[stale.site][stale.id];
  }
  for (const site of Object.keys(next)) if (Object.keys(next[site]).length === 0) delete next[site];
  return next;
}
