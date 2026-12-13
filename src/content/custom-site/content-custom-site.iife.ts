// Script du site personnel (Réglages › Plateformes › Ton site), enregistré à la demande par le service worker
// (background/custom-site-access.ts) quand l'utilisateur accorde l'accès à ce site. Il ne lit rien de la page : il
// signale seulement chaque nouvelle adresse (chargement et navigation sans rechargement). Le service worker lit
// l'adresse de l'expéditeur lui-même (jamais une valeur de la page) et mémorise le lien de la série.
// Format IIFE (suffixe .iife.ts) : script enregistré dynamiquement, sans chargeur ESM.
import { claimContentInstance } from '../lib/instance-guard';
import { sendMessage } from '../../protocol/messages';

const STARTED_FLAG = Symbol.for('synckai.custom-site.content');
/** Vérification de l'adresse (sites sans API Navigation) : légère, une comparaison de texte */
const POLL_MS = 2_000;

if (claimContentInstance(STARTED_FLAG)) {
  let reported = '';
  const report = (): void => {
    if (location.href === reported) return;
    reported = location.href;
    // Service worker indisponible (extension rechargée) : sans conséquence, la page suivante sera signalée
    sendMessage('CUSTOM_SITE_VISIT', null).catch(() => undefined);
  };
  report();
  setInterval(report, POLL_MS);
}
