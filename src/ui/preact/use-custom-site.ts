import { useEffect, useState } from 'preact/hooks';
import { faviconUrl } from '../../browser/favicon';
import { createLogger } from '../../browser/logger';
import { getCustomSiteLinks } from '../../browser/storage/custom-site-links';
import { customSiteName, episodeTemplateHost, normalizeEpisodeTemplate, normalizeSearchTemplate, type CustomAgendaSite } from '../../shared/custom-site';
import type { SyncSettings } from '../../shared/settings';

const log = createLogger('custom-site');

/** Site personnel pour l'agenda : modèles, slugs appris (relus quand le site change), nom et favicon ; null sans site */
export type CustomAgendaContext = CustomAgendaSite & { name: string; iconUrl: string | null };

export function useCustomAgendaSite(settings: SyncSettings | null): CustomAgendaContext | null {
  const searchTemplate = settings ? normalizeSearchTemplate(settings.customSiteSearchUrl) : null;
  const episodeTemplate = settings ? normalizeEpisodeTemplate(settings.customSiteEpisodeUrl) : null;
  const host = episodeTemplate === null ? null : episodeTemplateHost(episodeTemplate);
  const [slugs, setSlugs] = useState<Readonly<Record<string, string>>>({});
  useEffect(() => {
    setSlugs({});
    if (host === null) return;
    let current = true;
    getCustomSiteLinks(host).then(
      (links) => {
        if (current) setSlugs(Object.fromEntries(Object.entries(links.slugs).map(([id, { slug }]) => [id, slug])));
      },
      (error: unknown) => log.warn('Liens du site personnel illisibles :', error),
    );
    return () => {
      current = false;
    };
  }, [host]);
  if (searchTemplate === null && host === null) return null;
  const name = (searchTemplate === null ? null : customSiteName(searchTemplate)) ?? host?.replace(/^www\./, '') ?? '';
  return { searchTemplate, episodeTemplate, slugs, name, iconUrl: host === null ? null : faviconUrl(`https://${host}/`) };
}
