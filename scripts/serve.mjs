import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
const root=process.cwd();
const types={'.pdf':'application/pdf','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.jpeg':'image/jpeg','.xml':'application/xml','.txt':'text/plain','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
http.createServer(async(req,res)=>{
  try{const url=new URL(req.url,'http://localhost');const pathname=decodeURIComponent(url.pathname);if(pathname==='/_vercel/insights/script.js'){res.writeHead(200,{'Content-Type':types['.js']});return res.end('// Vercel Web Analytics only runs on Vercel');}const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':path.extname(pathname)?pathname:pathname+'.html'));const relative=path.relative(root,file);if(relative.startsWith('..')||path.isAbsolute(relative)||relative.startsWith('backup')||relative.startsWith('node_modules')){res.writeHead(403);return res.end('Forbidden');}if(!(await stat(file)).isFile())throw new Error();res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(await readFile(file));}catch{res.writeHead(404);res.end('Not found');}
}).listen(4173,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:4173'));
