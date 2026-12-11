import {
  computeStats, countByCategory, filterProjects, formatMonthYear, formatRange, groupSkills,
  countBySide, filterBySide, inSide, isCategoryFilter, isSecurityWork, isSide, pickFeatured,
  pickForSide, projectTracks, sortProjects,
} from './portfolio';
import type { Project, Skill } from '../types';

const project = (over: Partial<Project>): Project => ({
  id: 1, title: 'Thing', description: '', category: 'web_app', category_display: 'Web App',
  tech_stack: [], live_url: '', github_url: '', date_built: '2025-01-01', featured: false, order: 0,
  ...over,
});
const skill = (over: Partial<Skill>): Skill => ({
  id: 1, name: 'X', category: 'tools', category_display: 'Tools',
  proficiency: 'intermediate', proficiency_display: 'Intermediate', order: 0, ...over,
});

const blog  = project({ id: 1, title: 'Full-Stack Blog Platform', category: 'web_app', order: 1, date_built: '2025-03-01' });
const soc   = project({ id: 2, title: 'SOC Automation Pipeline', category: 'tool', order: 5, tech_stack: ['Python', 'Bash'], featured: true });
const api   = project({ id: 3, title: 'Inventory API', category: 'api', order: 2 });
const ids   = project({ id: 4, title: 'Network IDS', category: 'tool', description: 'Suricata intrusion detection', order: 6 });
const all = [blog, soc, api, ids];

describe('category filtering', () => {
  it('"all" returns everything', () => expect(filterProjects(all, 'all')).toHaveLength(4));
  it('filters by category', () => {
    expect(filterProjects(all, 'tool').map(p => p.id)).toEqual([2, 4]);
    expect(filterProjects(all, 'api').map(p => p.id)).toEqual([3]);
  });
  it('counts per category', () => {
    expect(countByCategory(all)).toEqual({ all: 4, web_app: 1, api: 1, tool: 2 });
  });
  it('validates the ?category= param', () => {
    expect(isCategoryFilter('api')).toBe(true);
    expect(isCategoryFilter('nope')).toBe(false);
    expect(isCategoryFilter(null)).toBe(false);
  });
});

describe('security-first ordering', () => {
  it('classifies security and automation work', () => {
    expect(isSecurityWork(soc)).toBe(true);
    expect(isSecurityWork(ids)).toBe(true);
    expect(isSecurityWork(blog)).toBe(false);
    expect(isSecurityWork(api)).toBe(false);
  });
  it('puts security work first, then by manual order', () => {
    expect(sortProjects(all).map(p => p.id)).toEqual([2, 4, 1, 3]);
  });
  it('does not mutate its input', () => {
    const copy = [...all];
    sortProjects(all);
    expect(all).toEqual(copy);
  });
  it('picks featured projects only, security first', () => {
    expect(pickFeatured([blog, soc, ids]).map(p => p.id)).toEqual([2]);
  });
});

describe('skill grouping', () => {
  const skills = [
    skill({ id: 1, name: 'React', category: 'frontend', proficiency: 'advanced' }),
    skill({ id: 2, name: 'Bash', category: 'tools' }),
    skill({ id: 3, name: 'Cybersecurity', category: 'tools', proficiency: 'advanced' }),
    skill({ id: 4, name: 'PostgreSQL', category: 'database' }),
  ];
  it('lists Security & Automation first, sorted by proficiency', () => {
    const groups = groupSkills(skills);
    expect(groups[0].label).toBe('Security & Automation');
    expect(groups[0].skills.map(s => s.name)).toEqual(['Cybersecurity', 'Bash']);
    expect(groups.map(g => g.key)).toEqual(['security', 'frontend', 'database']);
  });
  it('never drops a skill with an unknown category', () => {
    const odd = skill({ id: 9, name: 'Figma', category: 'design' as never });
    expect(groupSkills([odd])[0].label).toBe('Other');
  });
});

describe('security classification of newer work', () => {
  it('recognises SIEM / honeypot / MITRE work', () => {
    expect(isSecurityWork(project({ title: 'Honeypot Lab & SIEM Detection Pipeline', tech_stack: ['Cowrie', 'Wazuh'] }))).toBe(true);
    expect(isSecurityWork(project({ title: 'Mapping', tech_stack: ['MITRE ATT&CK'] }))).toBe(true);
    expect(isSecurityWork(project({ title: 'Blog', description: 'posts and comments', tech_stack: ['Django'] }))).toBe(false);
  });
});

describe('dates', () => {
  it('formats calendar dates in UTC (no previous-month shift)', () => {
    expect(formatMonthYear('2026-06-01')).toBe('Jun 2026');
    expect(formatMonthYear('2026-06-01', 'long')).toBe('June 2026');
  });
  it('is empty for missing or invalid input', () => {
    expect(formatMonthYear(null)).toBe('');
    expect(formatMonthYear('garbage')).toBe('');
  });
  it('formats ranges', () => {
    expect(formatRange('2024-01-01', '2025-02-01', false)).toBe('Jan 2024 — Feb 2025');
    expect(formatRange('2024-01-01', null, true)).toBe('Jan 2024 — Present');
  });
});

describe('computeStats', () => {
  const exp = (start: string) => ({ id: 1, role: 'r', company: 'c', start_date: start, end_date: null, description: '', is_current: true });
  const now = new Date('2026-12-07T00:00:00Z');
  it('derives numbers from the data', () => {
    const stats = computeStats(all, [skill({}), skill({ id: 2 })], [exp('2023-06-01')], now);
    expect(stats).toEqual([
      { num: '4', label: 'Projects built' },
      { num: '2', label: 'Security & automation projects' },
      { num: '2', label: 'Technologies' },
    ]);
  });
  it('omits stats it cannot support', () => {
    expect(computeStats([], [], [], now)).toEqual([]);
    expect(computeStats([blog], [], [exp('2020-06-01')], now)).toEqual([{ num: '1', label: 'Projects built' }]);
  });
});


describe('the two sides of the site', () => {
  const bridge  = project({ id: 10, title: 'Alert triage tool', tracks: ['security', 'automation'], order: 3 });
  const cms     = project({ id: 11, title: 'Portfolio CMS', tracks: ['fullstack'], order: 7, featured: true });
  const botOnly = project({ id: 12, title: 'Report bot', tracks: ['automation'], order: 2, date_built: '2026-02-01' });
  const mixed = [bridge, cms, botOnly];

  it('uses the tags set in the dashboard', () => {
    expect(projectTracks(bridge)).toEqual(['security', 'automation']);
    expect(projectTracks(cms)).toEqual(['fullstack']);
  });
  it('guesses for projects that are not tagged yet, so none disappear', () => {
    expect(projectTracks(project({ title: 'Suricata lab', description: 'intrusion detection' }))).toEqual(['security']);
    expect(projectTracks(project({ title: 'Inventory API' }))).toEqual(['fullstack']);
  });
  it('ignores unknown tags', () => {
    const odd = project({ title: 'Inventory API', tracks: ['marketing' as never] });
    expect(projectTracks(odd)).toEqual(['fullstack']);
  });
  it('a bridge project belongs to both sides', () => {
    expect(inSide(bridge, 'security')).toBe(true);
    expect(inSide(bridge, 'build')).toBe(true);
    expect(inSide(cms, 'security')).toBe(false);
    expect(inSide(botOnly, 'build')).toBe(true);
  });
  it('filters and counts by side', () => {
    expect(filterBySide(mixed, 'security').map(p => p.id)).toEqual([10]);
    expect(filterBySide(mixed, 'build').map(p => p.id)).toEqual([10, 11, 12]);
    expect(filterBySide(mixed, 'all')).toHaveLength(3);
    expect(countBySide(mixed)).toEqual({ all: 3, security: 1, build: 3 });
  });
  it('picks a side\'s featured work first, then manual order', () => {
    expect(pickForSide(mixed, 'build').map(p => p.id)).toEqual([11, 12, 10]);
    expect(pickForSide(mixed, 'build', 2)).toHaveLength(2);
  });
  it('validates the ?track= param', () => {
    expect(isSide('security')).toBe(true);
    expect(isSide('build')).toBe(true);
    expect(isSide('fullstack')).toBe(false);
    expect(isSide(null)).toBe(false);
  });
});
