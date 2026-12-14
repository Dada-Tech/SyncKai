// Site personnel : apprentissage des liens en regardant. Le script du site signale chaque nouvelle adresse ; l'adresse
// lue ici est celle de l'onglet expéditeur (fournie par le navigateur, jamais par la page). Le slug est rattaché à une
// série de la liste « En cours » en cache, sans aucune requête réseau.
import { getSettings } from '../browser/storage/settings-access';
import { getCachedWatching } from '../browser/storage/watching-cache';
import { saveCustomSiteSlug } from '../browser/storage/custom-site-links';
import { createLogger } from '../browser/logger';
import { connectedServices } from '../browser/airing-alarm';
import { episodeTemplateHost, matchSlug, slugFromUrl } from '../shared/custom-site';
import { TRACKER_IDS } from '../shared/tracker.types';
import type { WatchingEntry } from '../shared/watching.types';
import { getWatchingList } from './anilist/watching';

const log = createLogger('custom-site');

/** Séries « En cours » en cache, tous services */
async function cachedEntries(): Promise<WatchingEntry[]> {
  const lists = await Promise.all(TRACKER_IDS.map((service) => getCachedWatching(service)));
  return lists.flatMap((list) => list?.entries ?? []);
}

/** Séries « En cours » relues sur chaque service connecté (cache mis à jour au passage) */
async function freshEntries(): Promise<WatchingEntry[]> {
  const results = await Promise.all((await connectedServices()).map((service) => getWatchingList(service, true, 'background')));
  return results.flatMap((result) => (result.ok ? result.data.entries : []));
}

/** Mémorise le lien de la série affichée à `url` si elle est reconnue ; ne lève jamais. Réponse du message : null. */
export async function learnCustomSiteLink(url: string | undefined): Promise<null> {
  try {
    if (!url) return null;
    const template = (await getSettings()).customSiteEpisodeUrl;
    const host = episodeTemplateHost(template);
    if (host === null || new URL(url).hostname !== host) return null;
    const slug = slugFromUrl(template, url);
    if (slug === null) return null;
    // Séries « En cours » des deux services (titres anglais et romaji : liste AniList)
    const cached = await cachedEntries();
    let entry = matchSlug(slug, cached);
    // Liste en cache d'avant les titres anglais / romaji (mise à jour de l'extension) : relue une fois sur le service
    if (entry === null && cached.some((item) => item.titleEnglish === undefined)) entry = matchSlug(slug, await freshEntries());
    if (entry?.mediaId == null) return null;
    if (await saveCustomSiteSlug(host, entry.mediaId, slug)) log.info(`Lien du site personnel appris : ${entry.title}`);
  } catch (error: unknown) {
    log.warn('Lien du site personnel non mémorisé :', error);
  }
  return null;
}
