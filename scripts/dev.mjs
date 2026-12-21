import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { createClient } from '../service/com.ncoll.flightradarwebos.service/opensky.js';
import { lookup } from '../service/com.ncoll.flightradarwebos.service/postcode.js';
import { lookupRoute } from '../service/com.ncoll.flightradarwebos.service/routes.js';
import { createStory } from '../service/com.ncoll.flightradarwebos.service/stories.js';
import methodsModule from '../service/com.ncoll.flightradarwebos.service/methods.js';
const getKey = () => process.env.AIRSPACE_OPENAI_API_KEY;
const story = createStory({ getKey });

const client = createClient();
const methods = methodsModule.createMethods({
  getClient: () => client,
  getKey,
  story,
  lookupRoute,
  postcode: lookup,
});
const host = '127.0.0.1';
const port = 9527;
const origin = 'http://' + host + ':' + port;
const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.headers.host !== host + ':' + port || !req.url.startsWith('/')) {
    res.writeHead(403).end();
    return;
  }
  const url = new URL(origin + req.url);
  const method = url.pathname.slice(1);
  if (req.method === 'POST' && Object.hasOwn(methods, method)) {
    // Only the local UI can spend the development machine's API credits.
    if (req.headers['x-airspace'] !== 'radar') return res.writeHead(403).end();
    res.setHeader('Content-Type', 'application/json');
    try {
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 2048) throw new Error('Request too large');
      }
      const data = await methods[method](JSON.parse(body));
      res.end(JSON.stringify({ returnValue: true, data }));
    } catch (error) {
      res.end(
        JSON.stringify({
          returnValue: false,
          statusCode: error.statusCode,
          retryAfter: error.retryAfter,
          error: error.message,
        }),
      );
    }
    return;
  }
  const file = url.pathname === '/' ? '/index.html' : url.pathname;
  if (file === '/home.local.js' || file.endsWith('/webOSTV.js')) {
    if (file === '/home.local.js') {
      const js = await readFile(new URL('../app/home.local.js', import.meta.url), 'utf8').catch(() => '');
      return res.writeHead(200, { 'Content-Type': types['.js'] }).end(js);
    }
    return res.writeHead(204).end();
  }
  const mime = types[extname(file)];
  if (!mime || !/^\/(?:[\w-]+\/)*[\w-]+\.\w+$/.test(file)) return res.writeHead(404).end();
  try {
    const data = await readFile(new URL('../app' + file, import.meta.url));
    res.writeHead(200, { 'Content-Type': mime }).end(data);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, host, () => console.log('Airspace · ' + origin));
