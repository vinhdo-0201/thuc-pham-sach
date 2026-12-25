import {createReadStream} from 'node:fs';
import {library,mediaRange,allowed} from './media.mjs';
import {videoType} from '../public/ui/videoFormats3.js';
import { createServer } from 'node:http';
import { mkdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { shopPage } from '../core/shop-pages.mjs';
import { api } from '../core/api.mjs';
import { sourceZip } from './bundle.mjs';
import { openDatabase } from './sqlite.mjs';
const root = fileURLToPath(new URL('../', import.meta.url)),
  publicDir = path.join(root, 'public');
const cleanStore = process.argv.includes('--cua-hang-moi');
const dataDir = process.env.KHO_THUC_PHAM_DATA || path.join(root, cleanStore ? 'data-cua-hang' : 'data');
await mkdir(dataDir, { recursive: true });
const db = openDatabase(path.join(dataDir, 'kho-thuc-pham.sqlite'));
const port = Number(process.env.PORT || 3000);
const ownerProfile = process.env.KTP_ADMIN_PROFILE || await readFile(path.join(root,'.sites-runtime','shop-owner.json'),'utf8').catch(()=>undefined);
const mime = {
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.txt': 'text/plain; charset=utf-8',
  '.mp3':'audio/mpeg',
  '.glb': 'model/gltf-binary',
  '.zip': 'application/zip',
};
const server = createServer(async (req, res) => {
  try {
    const base = 'http://' + (req.headers.host || 'localhost:' + port);
    const url = new URL(req.url, base);
    if (url.pathname.startsWith('/api/')) {
      let size = 0;
      const chunks = [];
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 125000) {
          res.writeHead(413);
          res.end();
          return;
        }
        chunks.push(chunk);
      }
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const response = await api(
        new Request(url, { method: req.method, headers: req.headers, body }),
        db,
        cleanStore ? 'local-empty' : 'local',
        process.env.KTP_PRIVATE_CONFIG,
        ownerProfile,
      );
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
      return;
    }
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405);
      res.end();
      return;
    }
    if (url.pathname === '/robots.txt' || url.pathname === '/sitemap.xml' || /^\/thuc-pham(?:\/[^/]+)?\/?$/.test(url.pathname)) {
      const response = await shopPage(new Request(url), db, !cleanStore);
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(req.method === 'HEAD' ? undefined : Buffer.from(await response.arrayBuffer()));
      return;
    }
    if (url.pathname === '/tai-ve/KhoThucPham_VSCode.zip') {
      res.writeHead(200, {
        'Content-Type': 'application/zip',
        'Content-Disposition': 'attachment; filename="KhoThucPham_VSCode.zip"',
      });
      res.end(req.method === 'HEAD' ? undefined : await sourceZip());
      return;
    }
    if(url.pathname==='/media/playlist.json'){
      const json=JSON.stringify(await library(path.join(publicDir,'media')));
      res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
      res.end(req.method==='HEAD'?undefined:json);
      return;
    }
    const file = path.resolve(
      publicDir,
      '.' +
        decodeURIComponent(
          url.pathname === '/'
            ? '/index.html'
            : url.pathname === '/quan-tri'
              ? '/quan-tri.html'
              : url.pathname,
        ),
    );
    if (!file.startsWith(publicDir + path.sep) || !(await stat(file)).isFile()) {
      res.writeHead(404);
      res.end();
      return;
    }
    if(file.startsWith(path.join(publicDir,'media')+path.sep)){
      const [kind,name,...more]=path.relative(path.join(publicDir,'media'),file).split(path.sep);
      if(more.length||!allowed(kind,name)||!(await library(path.join(publicDir,'media')))[kind].includes(name)){
        res.writeHead(404);res.end();return;
      }
      const {size}=await stat(file),range=mediaRange(req.headers.range,size);
      if(!range){res.writeHead(416,{'Content-Range':'bytes */'+size});res.end();return}
      const {start,end,status}=range;
      res.writeHead(status,{
        'Content-Type':videoType(name)||mime[path.extname(file).toLowerCase()],'Content-Length':end-start+1,
        'Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff',
        ...(status===206?{'Content-Range':'bytes '+start+'-'+end+'/'+size}:{})
      });
      if(req.method==='HEAD'||!size)return res.end();
      const stream=createReadStream(file,{start,end});
      res.on('close',()=>stream.destroy());stream.on('error',()=>res.destroy());stream.pipe(res);return;
    }
    res.writeHead(200, {
      'Content-Type': mime[path.extname(file)] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
    });
    res.end(req.method === 'HEAD' ? undefined : await readFile(file));
  } catch {
    if (!res.headersSent) res.writeHead(404);
    res.end();
  }
});
server.listen(port, '127.0.0.1', () =>
  console.log('Thực phẩm sạch đang chạy tại http://localhost:' + server.address().port),
);
for (const signal of ['SIGINT', 'SIGTERM'])
  process.on(signal, () =>
    server.close(() => {
      db.close();
      process.exit(0);
    }),
  );
