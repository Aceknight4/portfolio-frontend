/**
 * Pure presentation logic for the portfolio pages (no React, no network),
 * so filtering / ordering / grouping can be unit-tested in isolation.
 */
import type { Experience, Project, ProjectCategory, Skill, SkillCategory, Track } from '../types';

// ── project filtering ─────────────────────────────────────────────────────────

export type CategoryFilter = 'all' | ProjectCategory;

export const CATEGORY_FILTERS: { value: CategoryFilter; label: string }[] = [
  { value: 'all',     label: 'All' },
  { value: 'web_app', label: 'Web Apps' },
  { value: 'api',     label: 'APIs' },
  { value: 'tool',    label: 'Tools' },
];

export function isCategoryFilter(value: string | null | undefined): value is CategoryFilter {
  return CATEGORY_FILTERS.some(f => f.value === value);
}

export function filterProjects(projects: Project[], filter: CategoryFilter): Project[] {
  return filter === 'all' ? projects : projects.filter(p => p.category === filter);
}

export function countByCategory(projects: Project[]): Record<CategoryFilter, number> {
  return {
    all:     projects.length,
    web_app: projects.filter(p => p.category === 'web_app').length,
    api:     projects.filter(p => p.category === 'api').length,
    tool:    projects.filter(p => p.category === 'tool').length,
  };
}

// ── security & automation first ───────────────────────────────────────────────

/*
 * The owner's core specialty. Work is recognised from its own text (title,
 * description, tech stack / skill name) so the right items lead the page no
 * matter what order they were entered in the dashboard. Edit these two
 * patterns to change what counts as "security & automation".
 */
const SECURITY_ACRONYMS = /\b(SOC|SIEM|IDS|IPS|WAF|IAM|EDR|XDR)\b/; // case-sensitive on purpose
const SECURITY_TERMS =
  /\b(security|cyber\w*|threat\w*|intrusion|malware|forensic\w*|vulnerabilit\w*|incident response|honeypot\w*|penetration|pentest\w*|suricata|wireshark|cloudtrail|guardduty|automation|automate\w*|bash|mitre|wazuh|cowrie|siem)\b/i;

interface Classifiable {
  title?: string;
  name?: string;
  description?: string;
  tech_stack?: string[];
}

export function isSecurityWork(item: Classifiable): boolean {
  const text = [item.title, item.name, item.description, ...(item.tech_stack ?? [])]
    .filter(Boolean)
    .join(' ');
  return SECURITY_ACRONYMS.test(text) || SECURITY_TERMS.test(text);
}

/** Security & automation first, then the owner's manual order, then newest. */
export function sortProjects(projects: Project[]): Project[] {
  return [...projects].sort((a, b) => {
    const security = Number(isSecurityWork(b)) - Number(isSecurityWork(a));
    if (security !== 0) return security;
    if (a.order !== b.order) return a.order - b.order;
    return b.date_built.localeCompare(a.date_built); // ISO dates sort lexicographically
  });
}

export function pickFeatured(projects: Project[], limit = 4): Project[] {
  return sortProjects(projects.filter(p => p.featured)).slice(0, limit);
}

// ── the two sides of the site ─────────────────────────────────────────────────

/*
 * "security" is the hiring side (junior SOC analyst). "build" is the client side:
 * full-stack and task-automation work. A project can appear on both sides.
 */
export type Side = 'security' | 'build';

export const SIDES: Side[] = ['security', 'build'];

export const SIDE_LABELS: Record<Side, string> = {
  security: 'Security',
  build: 'Build & Automate',
};

export const TRACK_LABELS: Record<Track, string> = {
  security: 'Security',
  fullstack: 'Full-stack',
  automation: 'Automation',
};

const TRACKS: Track[] = ['security', 'fullstack', 'automation'];

export function isSide(value: string | null | undefined): value is Side {
  return value === 'security' || value === 'build';
}

/**
 * The tracks a project belongs to. Uses the tags set in the dashboard; a project
 * with no tags yet is guessed from its text so nothing disappears before it is tagged.
 */
export function projectTracks(project: Project): Track[] {
  const tagged = (project.tracks ?? []).filter((t): t is Track => TRACKS.includes(t as Track));
  if (tagged.length) return tagged;
  return isSecurityWork(project) ? ['security'] : ['fullstack'];
}

export function inSide(project: Project, side: Side): boolean {
  const tracks = projectTracks(project);
  return side === 'security'
    ? tracks.includes('security')
    : tracks.includes('fullstack') || tracks.includes('automation');
}

export function filterBySide(projects: Project[], side: Side | 'all'): Project[] {
  return side === 'all' ? projects : projects.filter(p => inSide(p, side));
}

export function countBySide(projects: Project[]): Record<Side | 'all', number> {
  return {
    all: projects.length,
    security: filterBySide(projects, 'security').length,
    build: filterBySide(projects, 'build').length,
  };
}

/** The projects to show on a side's own page: its featured work first, then your manual order, then newest. */
export function pickForSide(projects: Project[], side: Side, limit = 4): Project[] {
  return filterBySide(projects, side)
    .sort((a, b) =>
      Number(b.featured) - Number(a.featured) ||
      a.order - b.order ||
      b.date_built.localeCompare(a.date_built))
    .slice(0, limit);
}

// ── skills ────────────────────────────────────────────────────────────────────

export interface SkillGroup {
  key: string;
  label: string;
  skills: Skill[];
}

const CATEGORY_ORDER: SkillCategory[] = ['backend', 'frontend', 'database', 'tools'];
const CATEGORY_LABELS: Record<SkillCategory, string> = {
  backend:  'Backend',
  frontend: 'Frontend',
  database: 'Database',
  tools:    'Tools & DevOps',
};
const PROFICIENCY_RANK: Record<Skill['proficiency'], number> = {
  advanced: 3,
  intermediate: 2,
  beginner: 1,
};

const byProficiency = (a: Skill, b: Skill): number =>
  (PROFICIENCY_RANK[b.proficiency] ?? 0) - (PROFICIENCY_RANK[a.proficiency] ?? 0) ||
  a.order - b.order ||
  a.name.localeCompare(b.name);

/** "Security & Automation" first, then the remaining skills by category. Empty groups are dropped. */
export function groupSkills(skills: Skill[]): SkillGroup[] {
  const security = skills.filter(isSecurityWork).sort(byProficiency);
  const rest = skills.filter(s => !isSecurityWork(s));

  const groups: SkillGroup[] = [];
  if (security.length) {
    groups.push({ key: 'security', label: 'Security & Automation', skills: security });
  }
  CATEGORY_ORDER.forEach(cat => {
    const items = rest.filter(s => s.category === cat).sort(byProficiency);
    if (items.length) groups.push({ key: cat, label: CATEGORY_LABELS[cat], skills: items });
  });
  // A category added later in the dashboard must not make skills vanish.
  const other = rest.filter(s => CATEGORY_ORDER.indexOf(s.category) === -1).sort(byProficiency);
  if (other.length) groups.push({ key: 'other', label: 'Other', skills: other });
  return groups;
}

// ── dates ─────────────────────────────────────────────────────────────────────

/*
 * The API sends calendar dates ("2026-06-01"). `new Date()` reads those as UTC
 * midnight, so formatting in the visitor's local zone shows the previous month
 * to anyone west of UTC. Format in UTC to show the date that was entered.
 */
export function formatMonthYear(
  iso: string | null | undefined,
  month: 'short' | 'long' = 'short',
): string {
  if (!iso) return '';
  const date = new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso);
  if (isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { year: 'numeric', month, timeZone: 'UTC' });
}

export function formatRange(
  start: string | null | undefined,
  end: string | null | undefined,
  isCurrent: boolean,
): string {
  const from = formatMonthYear(start);
  const to = isCurrent ? 'Present' : formatMonthYear(end);
  return to ? `${from} — ${to}` : from;
}

// ── headline numbers ──────────────────────────────────────────────────────────

export interface Stat { num: string; label: string; }

/**
 * Home-page numbers derived from the live data, so they can never go stale.
 * Deliberately no "years of experience" tile: with internships and trainee roles it
 * would overstate seniority, which costs credibility with recruiters.
 */
export function computeStats(
  projects: Project[], skills: Skill[], experience: Experience[], now: Date = new Date(),
): Stat[] {
  const stats: Stat[] = [];
  if (projects.length) stats.push({ num: String(projects.length), label: 'Projects built' });
  const security = projects.filter(isSecurityWork).length;
  if (security) stats.push({ num: String(security), label: 'Security & automation projects' });
  if (skills.length) stats.push({ num: String(skills.length), label: 'Technologies' });
  return stats;
}
