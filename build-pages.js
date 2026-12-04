const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const output = path.join(root, '_site');
const assetsDirectory = path.join(root, 'assets');
const slideshowDirectory = path.join(assetsDirectory, 'slideshow');
const supportedExtensions = new Set(['.avif', '.gif', '.jpeg', '.jpg', '.png', '.webp']);

const assetImages = fs
  .readdirSync(assetsDirectory, { withFileTypes: true })
  .filter(entry => entry.isFile() && supportedExtensions.has(path.extname(entry.name).toLowerCase()))
  .map(entry => entry.name);
const photos = fs
  .readdirSync(slideshowDirectory, { withFileTypes: true })
  .filter(entry => entry.isFile() && supportedExtensions.has(path.extname(entry.name).toLowerCase()))
  .map(entry => entry.name)
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

fs.mkdirSync(path.join(output, 'assets', 'slideshow'), { recursive: true });
for (const fileName of ['styles.css', 'script.js']) {
  fs.copyFileSync(path.join(root, fileName), path.join(output, fileName));
}

for (const fileName of assetImages) {
  fs.copyFileSync(path.join(assetsDirectory, fileName), path.join(output, 'assets', fileName));
}

fs.copyFileSync(path.join(assetsDirectory, 'song.mp3'), path.join(output, 'assets', 'song.mp3'));

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
fs.writeFileSync(path.join(output, 'index.html'), html);

for (const fileName of photos) {
  fs.copyFileSync(
    path.join(slideshowDirectory, fileName),
    path.join(output, 'assets', 'slideshow', fileName)
  );
}

fs.writeFileSync(path.join(output, 'slideshow.json'), `${JSON.stringify(photos, null, 2)}\n`);
console.log(`Built GitHub Pages site with ${photos.length} slideshow photo(s) in _site/`);
