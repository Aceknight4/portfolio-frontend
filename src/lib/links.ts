/*
 * The links shown on /links, the page to put in a TikTok, Instagram, X or
 * LinkedIn bio. Edit this list to add or remove a row; nothing else needs
 * to change. The page has no API call on purpose, so it opens instantly
 * even when the back end on the free host is asleep.
 */

export type LinkGroup = 'main' | 'sides' | 'elsewhere';

export interface LinkItem {
  id: string;
  label: string;
  /** Short line under the label. */
  sub: string;
  /** A site path (starts with "/") or a full https:// address. */
  href: string;
  group: LinkGroup;
  /** Highlighted row. Use for one link only. */
  primary?: boolean;
}

export const LINK_GROUP_TITLES: Record<LinkGroup, string> = {
  main: '',
  sides: 'Pick your side',
  elsewhere: 'Elsewhere',
};

export const EMAIL = 'annelgraph46@gmail.com';

export const LINKS: LinkItem[] = [
  {
    id: 'portfolio',
    label: 'Portfolio',
    sub: 'Projects, skills and experience',
    href: '/',
    group: 'main',
    primary: true,
  },
  {
    id: 'security',
    label: 'Security work',
    sub: 'For hiring: alert triage, detections, honeypot lab',
    href: '/security',
    group: 'sides',
  },
  {
    id: 'build',
    label: 'Build & Automate',
    sub: 'For clients: back ends, dashboards, task automation',
    href: '/build',
    group: 'sides',
  },
  {
    id: 'github',
    label: 'GitHub',
    sub: 'github.com/Aceknight4',
    href: 'https://github.com/Aceknight4',
    group: 'elsewhere',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    sub: 'linkedin.com/in/seppo-anel-graph-mbake-03b736206',
    href: 'https://www.linkedin.com/in/seppo-anel-graph-mbake-03b736206',
    group: 'elsewhere',
  },
  /*
   * Add social accounts here once you have decided which ones to show, for example:
   * {
   *   id: 'instagram',
   *   label: 'Instagram',
   *   sub: '@your_username',
   *   href: 'https://www.instagram.com/your_username',
   *   group: 'elsewhere',
   * },
   */
];

export function isInternal(href: string): boolean {
  return href.startsWith('/');
}

/** Rows of one group, in the order they are listed above. */
export function linksIn(group: LinkGroup, items: LinkItem[] = LINKS): LinkItem[] {
  return items.filter((l) => l.group === group);
}
