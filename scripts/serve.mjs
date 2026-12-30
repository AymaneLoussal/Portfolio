import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
// The wall in this local preview uses a small in-memory stand-in for the online database. It empties when the server stops.
const memory=new Map(),run=([op,key,...a])=>{const list=memory.get(key)||[];switch(op){case 'LPUSH':memory.set(key,[a[0],...list]);return list.length+1;case 'LTRIM':memory.set(key,list.slice(a[0],a[1]+1));return 'OK';case 'LRANGE':return list.slice(a[0],a[1]+1);case 'GET':return memory.get(key)??null;case 'SET':if(memory.has(key))return null;memory.set(key,a[0]);return 'OK';case 'INCR':memory.set(key,(memory.get(key)||0)+1);return memory.get(key);}};
if(!process.env.KV_REST_API_URL&&!process.env.NO_WALL){process.env.KV_REST_API_URL='http://127.0.0.1:4173/_memory';process.env.KV_REST_API_TOKEN='local';}
const {default:bricks}=await import('../api/bricks.mjs');
const root=process.cwd();
const types={'.pdf':'application/pdf','.mp4':'video/mp4','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.jpeg':'image/jpeg','.xml':'application/xml','.txt':'text/plain','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
http.createServer(async(req,res)=>{
  try{const url=new URL(req.url,'http://localhost');const pathname=decodeURIComponent(url.pathname);if(pathname==='/api/bricks')return await bricks(req,res);if(pathname==='/_memory/pipeline'){let text='';for await(const c of req)text+=c;return res.end(JSON.stringify(JSON.parse(text).map(c=>({result:run(c)}))));}if(pathname==='/_vercel/insights/script.js'){res.writeHead(200,{'Content-Type':types['.js']});return res.end('// Vercel Web Analytics only runs on Vercel');}const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));const relative=path.relative(root,file);if(relative.startsWith('..')||path.isAbsolute(relative)||relative.startsWith('backup')||relative.startsWith('node_modules')){res.writeHead(403);return res.end('Forbidden');}if(!(await stat(file)).isFile())throw new Error();res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(await readFile(file));}catch{res.writeHead(404);res.end('Not found');}
}).listen(4173,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:4173'));
