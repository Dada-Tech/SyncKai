// Liens des sites personnels appris en regardant (slug par fiche AniList, un jeu par site), dans chrome.storage.local.
import { linksForSite, parseCustomSiteSlugs, rememberCustomSlug, type CustomSiteLinks, type CustomSiteSlugs } from '../../shared/custom-site';
import { STORAGE_KEYS } from '../../protocol/storage-keys';
import { withStorageLock } from './lock';

/** Liens mémorisés de tous les sites */
export async function getAllCustomSiteLinks(): Promise<CustomSiteSlugs> {
  const stored = await chrome.storage.local.get(STORAGE_KEYS.customSiteLinks);
  return parseCustomSiteSlugs(stored[STORAGE_KEYS.customSiteLinks]);
}

/** Liens mémorisés pour le site `host` (vides s'il n'en a aucun) */
export async function getCustomSiteLinks(host: string): Promise<CustomSiteLinks> {
  return linksForSite(await getAllCustomSiteLinks(), host);
}

/** Mémorise le slug d'une fiche pour `host` ; true s'il a été écrit (absent ou différent) */
export function saveCustomSiteSlug(host: string, mediaId: number, slug: string): Promise<boolean> {
  return withStorageLock(async () => {
    const next = rememberCustomSlug(await getAllCustomSiteLinks(), host, mediaId, slug, Date.now());
    if (next === null) return false;
    await chrome.storage.local.set({ [STORAGE_KEYS.customSiteLinks]: next });
    return true;
  });
}

/** Oublie tous les liens du site `host` */
export function forgetCustomSiteLinks(host: string): Promise<void> {
  return withStorageLock(async () => {
    const { [host]: _forgotten, ...rest } = await getAllCustomSiteLinks();
    await chrome.storage.local.set({ [STORAGE_KEYS.customSiteLinks]: rest });
  });
}
