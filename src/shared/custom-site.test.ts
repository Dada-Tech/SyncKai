import { describe, expect, it } from 'vitest';
import { customSearchTitle, customSearchUrl, customSiteName, normalizeSearchTemplate } from './custom-site';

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
