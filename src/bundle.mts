import { resolve } from 'node:path';
import * as esbuild from 'esbuild';

// The part of Eleventy's configuration API this uses.
export interface BundleConfig {
  addTemplateFormats(extension: string): unknown;
  addExtension(extension: string, options: {
    outputFileExtension: string;
    getData: (inputPath: string) => Promise<Record<string, unknown>>;
    compile: (content: string, inputPath: string) => Promise<(() => Promise<string>) | undefined>;
  }): unknown;
}

export interface BundleOptions {
  // The site folder, which the entry paths below are relative to (usually `process.cwd()`).
  root: string;
  // `{ 'src/styles/site.bundle.css': '/assets/css/site.css', 'src/scripts/site.bundle.js': '/assets/js/site.js' }`: each entry file, and the address it is written to.
  // Every file the entry imports (`@import "./layout.css"`, `@import "11ty-content-blocks/css"`, `import "11ty-content-blocks/js"`) is put inside it.
  entries: Record<string, string>;
  minify?: boolean;
  // Addresses from the site's root that the server serves, which are not files to put inside (a font or an image named in `url()`). Patterns as esbuild
  // takes them. The default is everything under /assets/. A pattern as wide as `/*` would also hide a package that failed to resolve.
  external?: string[];
}

// What a bundled file may not still contain: an import the browser would have to fetch as another request.
export function leftoverImports(extension: string, text: string) {
  return extension === 'css' ? /@import\b/.exec(text)?.[0] : /^\s*import\s*(?:["'{*]|[\w$]+\s+from)/m.exec(text)?.[0];
}

// Makes one CSS file and one JavaScript file of a site's own styles and scripts together with the content blocks', during the normal Eleventy
// build. The entry files are templates to Eleventy and esbuild follows their imports; the files they import make no output of their own.
export function bundleAssets(config: BundleConfig, options: BundleOptions) {
  const entries = new Map(Object.entries(options.entries).map(([from, to]) => [resolve(options.root, from), to]));
  // Only files named `*.bundle.css` and `*.bundle.js` are templates to Eleventy. A plain `.js` extension would also make Eleventy read a site's
  // `*.11tydata.js` data files as pages.
  for (const extension of ['css', 'js']) {
    config.addTemplateFormats(`bundle.${extension}`);
    config.addExtension(`bundle.${extension}`, {
      outputFileExtension: extension,
      getData: async (inputPath) => {
        const to = entries.get(resolve(options.root, inputPath));
        return { permalink: to ?? false, eleventyExcludeFromCollections: true };
      },
      compile: async (content, inputPath) => {
        const entry = resolve(options.root, inputPath);
        if (!entries.has(entry)) return undefined;
        return async () => {
          const result = await esbuild.build({
            entryPoints: [entry], bundle: true, write: false, format: 'iife', target: 'es2022', minify: options.minify ?? false,
            external: options.external ?? ['/assets/*'], legalComments: 'none', logLevel: 'silent', outdir: resolve(options.root, '.content-blocks-out')
          });
          const text = result.outputFiles.find((file) => file.path.endsWith('.' + extension))?.text ?? '';
          const left = leftoverImports(extension, text);
          if (left) throw new Error(`${entry}: the bundled ${extension} still has an import (${left}). Every import must be a file or a package that can be put inside.`);
          return text;
        };
      }
    });
  }
}
