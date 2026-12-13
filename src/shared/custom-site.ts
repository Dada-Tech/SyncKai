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
