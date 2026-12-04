const http = require('node:http');
const fs = require('node:fs/promises');
const { createReadStream } = require('node:fs');
const path = require('node:path');

const root = __dirname;
const port = Number(process.env.PORT || 4173);
const imageExtensions = new Set(['.avif', '.gif', '.jpeg', '.jpg', '.png', '.webp']);
const contentTypes = new Map([
  ['.avif', 'image/avif'],
  ['.css', 'text/css; charset=utf-8'],
  ['.gif', 'image/gif'],
  ['.html', 'text/html; charset=utf-8'],
  ['.jpeg', 'image/jpeg'],
  ['.jpg', 'image/jpeg'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.mp3', 'audio/mpeg'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp']
]);

function respond(res, status, body, contentType = 'text/plain; charset=utf-8') {
  res.writeHead(status, {
    'Content-Type': contentType,
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(body);
}

async function handleRequest(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    respond(res, 405, 'Method not allowed');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  } catch {
    respond(res, 400, 'Invalid URL');
    return;
  }

  if (pathname === '/slideshow.json') {
    try {
      const entries = await fs.readdir(path.join(root, 'assets', 'slideshow'), {
        withFileTypes: true
      });
      const fileNames = entries
        .filter(entry => entry.isFile() && imageExtensions.has(path.extname(entry.name).toLowerCase()))
        .map(entry => entry.name)
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));

      respond(res, 200, JSON.stringify(fileNames), 'application/json; charset=utf-8');
    } catch (error) {
      console.error('Unable to read assets/slideshow:', error);
      respond(res, 500, 'Unable to read slideshow photos');
    }
    return;
  }

  const segments = (pathname === '/' ? '/index.html' : pathname).split('/').filter(Boolean);
  if (segments.some(segment => segment === '.' || segment === '..' || segment.startsWith('.'))) {
    respond(res, 404, 'Not found');
    return;
  }

  const filePath = path.resolve(root, ...segments);
  const relativePath = path.relative(root, filePath);
  if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
    respond(res, 404, 'Not found');
    return;
  }

  try {
    const file = await fs.stat(filePath);
    if (!file.isFile()) {
      respond(res, 404, 'Not found');
      return;
    }

    res.writeHead(200, {
      'Cache-Control': 'no-cache',
      'Content-Length': file.size,
      'Content-Type': contentTypes.get(path.extname(filePath).toLowerCase()) || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff'
    });
    const stream = createReadStream(filePath);
    stream.on('error', error => {
      console.error(`Unable to serve ${relativePath}:`, error);
      if (!res.headersSent) respond(res, 500, 'Unable to read file');
      else res.destroy(error);
    });
    stream.pipe(res);
  } catch (error) {
    if (error.code === 'ENOENT') {
      respond(res, 404, 'Not found');
      return;
    }
    console.error(`Unable to serve ${relativePath}:`, error);
    respond(res, 500, 'Unable to read file');
  }
}

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch(error => {
    console.error('Unexpected server error:', error);
    if (!res.headersSent) respond(res, 500, 'Internal server error');
    else res.destroy(error);
  });
});

server.on('error', error => {
  console.error('Unable to start the local website server:', error);
  process.exitCode = 1;
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Website available at http://127.0.0.1:${port}`);
});
