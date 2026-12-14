// Bouton « Ouvrir » : lien rond de 32 px (jeton logo-button), surface neutre bordée `line`, logo de plateforme de 18 px.
// Survol : fond `raised`, bordure `muted` (docs/design/README.md › Account menu) ; focus clavier : anneau global.
import type { StreamingPlatform } from '../../platforms/ids';
import { Icon } from './icon';
import { ServiceLogo } from './service-logo';

export interface LogoButtonProps {
  /** Site personnel : 'custom' épisode (lecture), 'custom-search' recherche (loupe), à la place du logo */
  platform: StreamingPlatform | 'custom' | 'custom-search';
  /** Site personnel, épisode : favicon du site (lecture ▶ sinon) */
  iconUrl?: string | null;
  href: string;
  /** Nom accessible (« Ouvrir Dandadan sur Crunchyroll ») */
  label: string;
  /** Infobulle (« Ouvrir sur Crunchyroll ») ; défaut : le libellé */
  title?: string;
  onClick?: (event: MouseEvent) => void;
  focusKey?: string;
}

export function LogoButton({ platform, iconUrl, href, label, title, onClick, focusKey }: LogoButtonProps) {
  return (
    <a
      class="inline-flex size-logo-button shrink-0 items-center justify-center rounded-pill border border-line bg-surface transition-colors hover:border-muted hover:bg-raised"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={title ?? label}
      data-focus={focusKey}
      onClick={onClick}
    >
      <OpenIcon platform={platform} iconUrl={iconUrl} size="md" />
    </a>
  );
}

/** Logo du bouton « Ouvrir » : plateforme, favicon du site personnel (épisode connu), sinon ▶ ou loupe (recherche) */
export function OpenIcon({ platform, iconUrl, size }: { platform: LogoButtonProps['platform']; iconUrl?: string | null; size: 'sm' | 'md' }) {
  if (platform === 'custom' && iconUrl) return <img class={`${size === 'md' ? 'size-4.5' : 'size-4'} shrink-0 rounded-xs object-contain`} src={iconUrl} alt="" />;
  if (platform === 'custom' || platform === 'custom-search') return <Icon name={platform === 'custom' ? 'play' : 'search'} class={size === 'md' ? 'size-4.5' : 'size-4'} />;
  return <ServiceLogo id={platform} size={size} />;
}
