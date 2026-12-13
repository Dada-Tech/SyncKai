// Site personnel : accès au site (permission d'hôte optionnelle, `https://*/*` du manifeste réduit à l'hôte choisi).
// L'état de l'accès EST la permission ; le service worker enregistre le script du site quand elle change
// (background/platform-access.ts › reconcileCustomSiteScript).

/** Motif de permission de l'hôte */
export function customSiteOrigins(host: string): string[] {
  return [`https://${host}/*`];
}

/** true si l'accès à l'hôte est accordé ; API absente ou en échec → false */
export async function hasCustomSiteAccess(host: string): Promise<boolean> {
  try {
    return await chrome.permissions.contains({ origins: customSiteOrigins(host) });
  } catch {
    return false;
  }
}

/** Demande l'accès. À appeler directement dans le gestionnaire du clic (geste utilisateur, aucun `await` avant). */
export function requestCustomSiteAccess(host: string): Promise<boolean> {
  return chrome.permissions.request({ origins: customSiteOrigins(host) });
}

/** Retire l'accès à un ancien hôte (changement de site) ; échec sans conséquence */
export async function removeCustomSiteAccess(host: string): Promise<void> {
  await chrome.permissions.remove({ origins: customSiteOrigins(host) }).catch(() => false);
}
