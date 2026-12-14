import { describe, expect, it } from 'vitest';
import type { WatchingEntry } from './watching.types';
import {
  customEpisodeUrl,
  customSearchTitle,
  customSearchUrl,
  customSiteName,
  episodeTemplateHost,
  matchSlug,
  nextEpisodeNumber,
  normalizeEpisodeTemplate,
  normalizeSearchTemplate,
  customAgendaOpen,
  linksForSite,
  parseCustomSiteSlugs,
  rememberCustomSlug,
  slugFromUrl,
  slugify,
} from './custom-site';

describe('site personnel : modèle de recherche', () => {
  it('accepte un modèle https contenant {title}, espaces retirés', () => {
    expect(normalizeSearchTemplate('  https://anikototv.bz/filter?keyword={title} ')).toBe('https://anikototv.bz/filter?keyword={title}');
  });

  it('refuse un modèle sans {title}, en http ou illisible', () => {
    expect(normalizeSearchTemplate('https://anikototv.bz/filter?keyword=')).toBeNull();
    expect(normalizeSearchTemplate('http://anikototv.bz/filter?keyword={title}')).toBeNull();
    expect(normalizeSearchTemplate('javascript:alert({title})')).toBeNull();
    expect(normalizeSearchTemplate('{title}')).toBeNull();
    expect(normalizeSearchTemplate(42)).toBeNull();
  });

  it('nom du site : hôte sans www.', () => {
    expect(customSiteName('https://www.anikototv.bz/filter?keyword={title}')).toBe('anikototv.bz');
    expect(customSiteName('nope')).toBeNull();
  });

  it('remplace chaque {title} par le titre encodé', () => {
    expect(customSearchUrl('https://site.test/search?q={title}&t={title}', ' Frieren: Beyond & More ')).toBe(
      'https://site.test/search?q=Frieren%3A%20Beyond%20%26%20More&t=Frieren%3A%20Beyond%20%26%20More',
    );
  });
});

describe('site personnel : titre cherché', () => {
  const entry = { title: 'Sousou no Frieren', titleEnglish: 'Frieren: Beyond Journey’s End', titleRomaji: 'Sousou no Frieren' };

  it('titre choisi s’il est connu', () => {
    expect(customSearchTitle(entry, 'english')).toBe('Frieren: Beyond Journey’s End');
    expect(customSearchTitle(entry, 'romaji')).toBe('Sousou no Frieren');
  });

  it('repli sur l’autre titre, puis sur le titre affiché (liste MAL, ancien cache)', () => {
    expect(customSearchTitle({ ...entry, titleEnglish: null }, 'english')).toBe('Sousou no Frieren');
    expect(customSearchTitle({ title: 'Dandadan' }, 'english')).toBe('Dandadan');
  });
});

// Modèle relevé sur le site de l'utilisateur : /watch/{titre}-{code aléatoire}/ep-{n}
const TEMPLATE = 'https://anikototv.bz/watch/{slug}/ep-{episode}';

describe('site personnel : modèle d’URL d’épisode', () => {
  it('accepte https avec {slug} puis {episode}', () => {
    expect(normalizeEpisodeTemplate(` ${TEMPLATE} `)).toBe(TEMPLATE);
    expect(episodeTemplateHost(TEMPLATE)).toBe('anikototv.bz');
  });

  it('refuse sans {slug}, sans {episode}, dans le désordre, en http ou avec l’hôte variable', () => {
    expect(normalizeEpisodeTemplate('https://anikototv.bz/watch/x/ep-{episode}')).toBeNull();
    expect(normalizeEpisodeTemplate('https://anikototv.bz/watch/{slug}')).toBeNull();
    expect(normalizeEpisodeTemplate('https://anikototv.bz/ep-{episode}/{slug}')).toBeNull();
    expect(normalizeEpisodeTemplate('http://anikototv.bz/watch/{slug}/ep-{episode}')).toBeNull();
    expect(normalizeEpisodeTemplate('https://{slug}.bz/ep-{episode}')).toBeNull();
  });

  it('construit la page d’un épisode', () => {
    expect(customEpisodeUrl(TEMPLATE, 'romelia-war-chronicle-afb94', 12)).toBe('https://anikototv.bz/watch/romelia-war-chronicle-afb94/ep-12');
  });

  it('lit le slug d’une page d’épisode ou de la série ; rien hors du modèle', () => {
    expect(slugFromUrl(TEMPLATE, 'https://anikototv.bz/watch/romelia-war-chronicle-afb94/ep-11')).toBe('romelia-war-chronicle-afb94');
    expect(slugFromUrl(TEMPLATE, 'https://anikototv.bz/watch/romelia-war-chronicle-afb94')).toBe('romelia-war-chronicle-afb94');
    expect(slugFromUrl(TEMPLATE, 'https://anikototv.bz/watch/romelia-war-chronicle-afb94?ref=home')).toBe('romelia-war-chronicle-afb94');
    expect(slugFromUrl(TEMPLATE, 'https://anikototv.bz/home')).toBeNull();
    expect(slugFromUrl(TEMPLATE, 'https://evil.test/watch/romelia-war-chronicle-afb94/ep-11')).toBeNull();
  });
});

describe('site personnel : série reconnue par son slug', () => {
  const romelia = { mediaId: 180894, title: 'Romelia Senki', titleEnglish: 'Romelia War Chronicle', titleRomaji: 'Romelia Senki: Maou wo Taoshita nochi mo Jinrui Yabasou dakara Guntai Soshiki Shita' };
  const frieren = { mediaId: 154587, title: 'Sousou no Frieren', titleEnglish: 'Frieren: Beyond Journey’s End', titleRomaji: 'Sousou no Frieren' };
  const frieren2 = { mediaId: 182255, title: 'Sousou no Frieren 2nd Season', titleEnglish: 'Frieren: Beyond Journey’s End Season 2', titleRomaji: 'Sousou no Frieren 2nd Season' };

  it('slugify : minuscules, accents et apostrophes retirés, tirets', () => {
    expect(slugify('Frieren: Beyond Journey’s End')).toBe('frieren-beyond-journeys-end');
    expect(slugify('Pokémon Horizons')).toBe('pokemon-horizons');
  });

  it('titre anglais suivi du code du site (cas réel)', () => {
    expect(matchSlug('romelia-war-chronicle-afb94', [frieren, romelia])).toBe(romelia);
  });

  it('apostrophe écrite en tiret par le site (« I’ll » → i-ll, cas réel anikoto)', () => {
    const aristocrat = {
      mediaId: 185756,
      title: 'Tensei Kizoku, Kantei Skill de Nariagaru 3rd Season',
      titleEnglish: 'As a Reincarnated Aristocrat, I\'ll Use My Appraisal Skill to Rise in the World Season 3',
      titleRomaji: 'Tensei Kizoku, Kantei Skill de Nariagaru 3rd Season',
    };
    expect(matchSlug('as-a-reincarnated-aristocrat-i-ll-use-my-appraisal-skill-to-rise-in-the-world-season-3-2b19b', [frieren, aristocrat])).toBe(aristocrat);
    expect(matchSlug('frieren-beyond-journey-s-end', [frieren, romelia])).toBe(frieren);
  });

  it('titre exact sans code, romaji compris', () => {
    expect(matchSlug('sousou-no-frieren', [frieren, romelia])).toBe(frieren);
  });

  it('le titre le plus long l’emporte : la saison 2 n’est pas prise pour la 1', () => {
    expect(matchSlug('sousou-no-frieren-2nd-season-x1y2', [frieren, frieren2])).toBe(frieren2);
  });

  it('saison 2 absente de la liste : pas rattachée à la saison 1 (plus d’un segment après le titre)', () => {
    expect(matchSlug('sousou-no-frieren-2nd-season-x1y2', [frieren])).toBeNull();
  });

  it('deux séries au même titre → rien n’est deviné', () => {
    expect(matchSlug('romelia-war-chronicle-afb94', [romelia, { ...romelia, mediaId: 1 }])).toBeNull();
  });

  it('aucune série ne correspond', () => {
    expect(matchSlug('one-piece-abc12', [frieren, romelia])).toBeNull();
  });
});

describe('site personnel : épisode ouvert et liens mémorisés', () => {
  const NOW = Date.UTC(2026, 11, 14);
  const entry = (patch: Partial<WatchingEntry>): WatchingEntry => ({
    mediaId: 1, malId: null, title: 'x', coverUrl: null, progress: 0, totalEpisodes: null, updatedAt: null,
    nextEpisode: null, airingStatus: 'RELEASING', platforms: [], lastSync: null, siteUrl: 'https://anilist.co/anime/1', ...patch,
  });

  it('série terminée : épisode suivant, borné au dernier', () => {
    expect(nextEpisodeNumber(entry({ airingStatus: 'FINISHED', progress: 10, totalEpisodes: 12 }), NOW)).toBe(11);
    expect(nextEpisodeNumber(entry({ airingStatus: 'FINISHED', progress: 12, totalEpisodes: 12 }), NOW)).toBe(12);
  });

  it('en diffusion, à jour (12 vus, épisode 13 annoncé) : le 12, jamais l’épisode pas encore sorti (cas réel)', () => {
    const airing = entry({ progress: 12, totalEpisodes: 24, nextEpisode: { episode: 13, airingAt: NOW + 86_400_000 } });
    expect(nextEpisodeNumber(airing, NOW)).toBe(12);
  });

  it('en diffusion, en retard : le suivant ; l’épisode annoncé dont l’heure est passée compte comme sorti', () => {
    expect(nextEpisodeNumber(entry({ progress: 10, nextEpisode: { episode: 13, airingAt: NOW + 1 } }), NOW)).toBe(11);
    expect(nextEpisodeNumber(entry({ progress: 12, nextEpisode: { episode: 13, airingAt: NOW - 1 } }), NOW)).toBe(13);
  });

  it('sorties inconnues : le suivant ; rien vu : le premier', () => {
    expect(nextEpisodeNumber(entry({ progress: 3 }), NOW)).toBe(4);
    expect(nextEpisodeNumber(entry({ progress: 0, nextEpisode: { episode: 1, airingAt: NOW + 1 } }), NOW)).toBe(1);
  });

  it('lecture du stockage, ancien format (un seul site) : repris pour ce site ; entrées invalides ignorées', () => {
    const stored = { host: 'anikototv.bz', slugs: { '180894': { slug: 'romelia-war-chronicle-afb94', at: 5 }, bad: { slug: 'x', at: 1 }, '2': { slug: 'a/b', at: 1 } } };
    expect(parseCustomSiteSlugs(stored)).toEqual({ 'anikototv.bz': { '180894': { slug: 'romelia-war-chronicle-afb94', at: 5 } } });
    expect(parseCustomSiteSlugs('junk')).toEqual({});
  });

  it('un jeu de liens par site : changer de site ne perd rien, revenir les retrouve', () => {
    const aniko = rememberCustomSlug({}, 'anikototv.bz', 180894, 'romelia-war-chronicle-afb94', 10);
    const both = aniko && rememberCustomSlug(aniko, 'xyz.com', 180894, 'romelia-123', 20);
    expect(both && linksForSite(both, 'anikototv.bz').slugs).toEqual({ '180894': { slug: 'romelia-war-chronicle-afb94', at: 10 } });
    expect(both && linksForSite(both, 'xyz.com').slugs).toEqual({ '180894': { slug: 'romelia-123', at: 20 } });
    expect(both && linksForSite(both, 'other.site').slugs).toEqual({});
    expect(both && parseCustomSiteSlugs(both)).toEqual(both);
  });

  it('mémorise, ignore un doublon ; au-delà du maximum (tous sites), les plus anciennes partent', () => {
    const one = rememberCustomSlug({}, 'a.site', 1, 'a-x1', 10);
    expect(one).toEqual({ 'a.site': { '1': { slug: 'a-x1', at: 10 } } });
    expect(one && rememberCustomSlug(one, 'a.site', 1, 'a-x1', 20)).toBeNull();
    const two = one && rememberCustomSlug(one, 'b.site', 2, 'b-x2', 20, 1);
    expect(two).toEqual({ 'b.site': { '2': { slug: 'b-x2', at: 20 } } });
  });
  it('agenda : épisode de la ligne s’il est diffusé, sinon le précédent ; sans lien, recherche ; sans site, rien', () => {
    const site = { searchTemplate: 'https://anikototv.bz/filter?keyword={title}', episodeTemplate: 'https://anikototv.bz/watch/{slug}/ep-{episode}', slugs: { '180894': 'romelia-war-chronicle-afb94' } };
    const aired = { mediaId: 180894, episode: 11, airingAt: 1_000, title: 'Romelia Senki' };
    expect(customAgendaOpen(aired, site, 1_000_000)).toEqual({ kind: 'episode', url: 'https://anikototv.bz/watch/romelia-war-chronicle-afb94/ep-11' });
    expect(customAgendaOpen({ ...aired, episode: 12, airingAt: 2_000 }, site, 1_000_000)).toEqual({ kind: 'episode', url: 'https://anikototv.bz/watch/romelia-war-chronicle-afb94/ep-11' });
    expect(customAgendaOpen({ ...aired, mediaId: 1 }, site, 1_000_000)).toEqual({ kind: 'search', url: 'https://anikototv.bz/filter?keyword=Romelia%20Senki' });
    expect(customAgendaOpen({ ...aired, mediaId: 1 }, { ...site, searchTemplate: null }, 1_000_000)).toBeNull();
  });
});
