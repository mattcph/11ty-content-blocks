import test from 'node:test';
import assert from 'node:assert/strict';
import { navigationComponents } from '../dist/index.mjs';

const shortcodes = {};
navigationComponents({ addShortcode: (name, fn) => { shortcodes[name] = fn; } });
const navigation = [
  { title: 'Home', url: '/', children: [] },
  { title: 'About', url: '/about/', children: [{ title: 'Team', url: '/about/team/' }, { title: 'History', url: '/about/history/', icon: 'ico' }] },
  { title: 'News', url: '/news/', children: [{ title: 'Latest', url: '/news/latest/' }] }
];
const draw = (page, data = {}, options) => shortcodes.contentBlocksNavigation.call({ ctx: { navigation, page: { url: page }, ...data } }, options);

test('with no options the menu is as it was: every section shows its links and only aria-current marks the page', () => {
  const html = draw('/about/team/', { navSection: '/about/' });
  assert.equal((html.match(/<div class="nav-panel"/g) ?? []).length, 2);
  assert.match(html, /<li class="nav-item"><span class="nav-control"><a href="\/about\/" aria-current="page">About<\/a>/);
  assert.match(html, /<li><a href="\/about\/team\/" aria-current="page">/);
  assert.doesNotMatch(html, /active/);
});

test('sectionOnly shows a section\'s links only on its own pages, and the toggle goes with them', () => {
  const inAbout = draw('/about/team/', { navSection: '/about/' }, { sectionOnly: true });
  assert.equal((inAbout.match(/<div class="nav-panel"/g) ?? []).length, 1);
  assert.match(inAbout, /Team/);
  assert.doesNotMatch(inAbout, /Latest/);
  const onHome = draw('/', {}, { sectionOnly: true });
  assert.equal((onHome.match(/nav-panel|nav-toggle/g) ?? []).length, 0);
  const onSectionPage = draw('/news/', {}, { sectionOnly: true });
  assert.match(onSectionPage, /Latest/);
  assert.doesNotMatch(onSectionPage, /Team/);
});

test('activeClass and activeItemClass mark the current section and page, and only those', () => {
  const html = draw('/about/history/', { navSection: '/about/' }, { activeClass: 'active', activeItemClass: 'current-menu-item' });
  assert.match(html, /<li class="nav-item current-menu-item"><span class="nav-control"><a class="active" href="\/about\/" aria-current="page">About/);
  assert.match(html, /<li class="current-menu-item"><a class="ico active" href="\/about\/history\/" aria-current="page">/);
  assert.match(html, /<li><a href="\/about\/team\/">/);
  assert.match(html, /<li class="nav-item"><span class="nav-control"><a href="\/news\/">/);
});

test('a title or class with markup in it is escaped', () => {
  const html = shortcodes.contentBlocksNavigation.call({ ctx: { navigation: [{ title: '<b>x</b>', url: '/x/', children: [] }], page: { url: '/x/' } } }, { activeClass: 'a"b' });
  assert.match(html, /&lt;b&gt;x&lt;\/b&gt;/);
  assert.match(html, /class="a&quot;b"/);
});
