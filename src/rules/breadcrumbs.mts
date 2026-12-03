const normalizeUrl = (url: unknown) => {
  if (url == null || url === "") return "";
  const path = String(url).split(/[?#]/)[0] ?? '';
  if (path === "/") return "/";
  const slashed = path.endsWith("/") ? path : `${path}/`;
  return slashed.startsWith("/") ? slashed : `/${slashed}`;
};

type Label = { url: unknown; title: unknown };
type Crumb = { title: unknown; url: string; current?: true };
const labelFor = (names: Map<string, unknown>, titles: Map<string, unknown>, path: string) => names.get(path) || titles.get(path);

export function buildBreadcrumbs({ url, title, pages = [], labels = [] }: {
  url?: unknown; title?: unknown; pages?: readonly Label[]; labels?: readonly Label[];
} = {}): Crumb[] {
  const here = normalizeUrl(url);
  if (!here) return [];
  if (here === "/") return [{ title: "Home", url: "/", current: true }];
  const titles = new Map<string, unknown>();
  const names = new Map<string, unknown>();
  for (const page of pages) {
    const pageUrl = normalizeUrl(page.url);
    if (pageUrl && page.title) titles.set(pageUrl, page.title);
  }
  for (const label of labels) {
    const labelUrl = normalizeUrl(label.url);
    if (labelUrl && label.title) names.set(labelUrl, label.title);
  }
  const crumbs: Crumb[] = [{ title: "Home", url: "/" }];
  const parts = here.split("/").filter(Boolean);
  let path = "";
  for (let index = 0; index < parts.length - 1; index += 1) {
    path += `/${parts[index]}/`;
    const label = labelFor(names, titles, path);
    if (label) crumbs.push({ title: label, url: path });
  }
  crumbs.push({ title: labelFor(names, titles, here) || title || "Page", url: here, current: true });
  return crumbs;
}
