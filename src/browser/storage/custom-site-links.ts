// Liens du site personnel appris en regardant (slug par fiche AniList), dans chrome.storage.local.
import { parseCustomSiteLinks, rememberCustomSlug, type CustomSiteLinks } from '../../shared/custom-site';
import { STORAGE_KEYS } from '../../protocol/storage-keys';
import { withStorageLock } from './lock';

/** Liens mémorisés pour le site `host` (vides si un autre site était configuré) */
export async function getCustomSiteLinks(host: string): Promise<CustomSiteLinks> {
  const stored = await chrome.storage.local.get(STORAGE_KEYS.customSiteLinks);
  return parseCustomSiteLinks(stored[STORAGE_KEYS.customSiteLinks], host);
}

/** Mémorise le slug d'une fiche ; true s'il a été écrit (absent ou différent) */
export function saveCustomSiteSlug(host: string, mediaId: number, slug: string): Promise<boolean> {
  return withStorageLock(async () => {
    const next = rememberCustomSlug(await getCustomSiteLinks(host), mediaId, slug, Date.now());
    if (next === null) return false;
    await chrome.storage.local.set({ [STORAGE_KEYS.customSiteLinks]: next });
    return true;
  });
}
