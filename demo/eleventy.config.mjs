// The demo site: one page that shows every content block and the navigation, built the way a real site builds them.
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
// A site imports the package by its name. Here the package is the folder above, which can import itself by name.
import { bundleAssets, contentBlocks } from '11ty-content-blocks';

export default function (eleventyConfig) {
  const root = dirname(fileURLToPath(import.meta.url));
  const src = 'src';
  // The link styles an author may use are the ones this file declares (see assets/css/link-classes.css).
  eleventyConfig.addPassthroughCopy({ 'src/assets': 'assets' });
  contentBlocks(eleventyConfig, { src, srcDir: join(root, src) });
  bundleAssets(eleventyConfig, {
    root,
    entries: { 'src/styles/demo.bundle.css': '/assets/demo.css', 'src/scripts/demo.bundle.js': '/assets/demo.js' }
  });
  return {
    dir: { input: src, includes: '_includes', data: '_data', output: 'dist' },
    templateFormats: ['md', 'njk'],
    markdownTemplateEngine: 'njk',
    htmlTemplateEngine: 'njk'
  };
}
