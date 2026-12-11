import { LINKS, LINK_GROUP_TITLES, isInternal, linksIn, EMAIL } from './links';

describe('links list', () => {
  test('ids are unique', () => {
    const ids = LINKS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('every address is a site path or https', () => {
    for (const l of LINKS) {
      expect(l.href.startsWith('/') || l.href.startsWith('https://')).toBe(true);
    }
  });

  test('exactly one row is highlighted', () => {
    expect(LINKS.filter((l) => l.primary).length).toBe(1);
  });

  test('only the portfolio and the two sides stay inside the site', () => {
    expect(LINKS.filter((l) => isInternal(l.href)).map((l) => l.id).sort()).toEqual(
      ['build', 'portfolio', 'security']
    );
  });

  test('every group used has a title entry and linksIn keeps order', () => {
    for (const l of LINKS) expect(l.group in LINK_GROUP_TITLES).toBe(true);
    expect(linksIn('sides').map((l) => l.id)).toEqual(['security', 'build']);
  });

  test('email looks like an address', () => {
    expect(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(EMAIL)).toBe(true);
  });
});
