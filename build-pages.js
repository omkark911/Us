const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const output = path.join(root, '_site');
const slideshowDirectory = path.join(root, 'assets', 'slideshow');
const supportedExtensions = new Set(['.avif', '.gif', '.jpeg', '.jpg', '.png', '.webp']);

const photos = fs
  .readdirSync(slideshowDirectory, { withFileTypes: true })
  .filter(entry => entry.isFile() && supportedExtensions.has(path.extname(entry.name).toLowerCase()))
  .map(entry => entry.name)
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

fs.mkdirSync(path.join(output, 'assets', 'slideshow'), { recursive: true });
for (const fileName of ['index.html', 'styles.css', 'script.js']) {
  fs.copyFileSync(path.join(root, fileName), path.join(output, fileName));
}

for (const fileName of photos) {
  fs.copyFileSync(
    path.join(slideshowDirectory, fileName),
    path.join(output, 'assets', 'slideshow', fileName)
  );
}

fs.writeFileSync(path.join(output, 'slideshow.json'), `${JSON.stringify(photos, null, 2)}\n`);
console.log(`Built GitHub Pages site with ${photos.length} slideshow photo(s) in _site/`);
