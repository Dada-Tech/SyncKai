// Icône d'un site connue du navigateur (cache des favicons de Chrome / Brave, permission `favicon`) : URL interne à
// l'extension (`/_favicon/`), donc permise par `img-src 'self'`, sans requête vers le site. null hors Chrome.

/** Favicon de la page `pageUrl`, `size` px ; null si le navigateur ne propose pas le service */
export function faviconUrl(pageUrl: string, size = 32): string | null {
  if (__SYNCKAI_TARGET__ !== 'chrome' || typeof chrome === 'undefined' || !chrome.runtime?.getURL) return null;
  const url = new URL(chrome.runtime.getURL('/_favicon/'));
  url.searchParams.set('pageUrl', pageUrl);
  url.searchParams.set('size', String(size));
  return url.toString();
}
