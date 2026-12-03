import { fileURLToPath } from 'node:url';
import nunjucks from 'nunjucks';

// The templates sit in src/templates, which is the same place from the package root in the source and in dist/.
const templates = fileURLToPath(new URL('../src/templates/', import.meta.url));

// Renders one of the package's templates with a page's data. It uses the same Nunjucks that Eleventy does, with the same escaping, so the
// markup matches what an `{% include %}` of the same file in the site would print.
export function componentRenderer(filters: Record<string, (...args: never[]) => unknown>) {
  const env = new nunjucks.Environment(new nunjucks.FileSystemLoader(templates), { autoescape: true });
  for (const [name, filter] of Object.entries(filters)) env.addFilter(name, filter as (...args: unknown[]) => unknown);
  return (file: string, data: Record<string, unknown>) => env.render(file, data);
}
