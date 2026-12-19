import { Link } from 'react-router-dom';
import type { NavLink } from '../data/navigation';

export const focusRing =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory';

/** A menu link: a router link inside the site, a plain anchor for tel:/mailto: or an outside site. */
export default function MenuLink({
  link,
  className,
  onClick,
}: {
  link: NavLink;
  className: string;
  onClick?: () => void;
}) {
  if (link.external || /^(https?:|tel:|mailto:)/.test(link.to)) {
    const external = /^https?:/.test(link.to);
    return (
      <a
        href={link.to}
        className={className}
        onClick={onClick}
        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        {link.label}
        {external && <span aria-hidden="true">{' '}↗</span>}
        {external && <span className="sr-only"> (opens in a new tab)</span>}
      </a>
    );
  }
  return (
    <Link to={link.to} className={className} onClick={onClick}>
      {link.label}
    </Link>
  );
}
