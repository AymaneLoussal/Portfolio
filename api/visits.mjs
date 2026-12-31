/* How many people have opened the portfolio. POST counts this visitor once, GET only reads the number.
   A visitor is a random cookie, stored scrambled: no name, address or page history is kept. Uses the same Redis database as the wall. */
import {createHash,randomBytes} from 'node:crypto';
const url=process.env.KV_REST_API_URL||process.env.UPSTASH_REDIS_REST_URL,token=process.env.KV_REST_API_TOKEN||process.env.UPSTASH_REDIS_REST_TOKEN;
// Visitors Vercel Analytics recorded from 22 to 31 December 2026, before this counter: 57, minus 2 speed-test robots and 1 already counted here.
const BEFORE=54,PER_DAY=300,ROBOT=/bot|crawl|spider|slurp|preview|lighthouse|headless|facebookexternalhit|whatsapp|pagespeed|curl|python/i;
async function redis(...commands){
  const res=await fetch(url+'/pipeline',{method:'POST',headers:{Authorization:'Bearer '+token},body:JSON.stringify(commands),signal:AbortSignal.timeout(5000)});
  if(!res.ok) throw new Error('store '+res.status);
  return (await res.json()).map(r=>{if(r.error) throw new Error(r.error);return r.result;});
}
const count=async()=>BEFORE+(Number((await redis(['SCARD','visits:people']))[0])||0);
export default async function handler(req,res){
  const send=(status,data,cache='no-store')=>{res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control',cache);res.end(JSON.stringify(data));};
  if(!url||!token) return send(503,{error:'not-connected'});
  try{
    if(req.method==='GET') return send(200,{people:await count()},'public, max-age=0, s-maxage=30');
    if(req.method!=='POST'){res.setHeader('Allow','GET, POST');return send(405,{error:'method'});}
    let from='';try{from=new URL(req.headers.origin).host;}catch{}
    if(from!==req.headers.host) return send(403,{error:'origin'});
    if(ROBOT.test(req.headers['user-agent']||'bot')) return send(200,{people:await count()});
    const hash=text=>createHash('sha256').update(token+text).digest('hex').slice(0,24);
    const known=/(?:^|;\s*)visitor=([\w-]{22})(?:;|$)/.exec(req.headers.cookie||'')?.[1],visitor=known||randomBytes(16).toString('base64url');
    // Someone new: the address only limits floods. It is scrambled and forgotten after a day.
    if(!known){const key='visits:from:'+hash(req.headers['x-real-ip']||'local'),[,used]=await redis(['SET',key,0,'EX',86400,'NX'],['INCR',key]);if(used>PER_DAY) return send(200,{people:await count()});}
    const [added,people]=await redis(['SADD','visits:people',hash('visit:'+visitor)],['SCARD','visits:people']);
    res.setHeader('Set-Cookie','visitor='+visitor+'; Path=/api/visits; Max-Age=31536000; HttpOnly; SameSite=Strict'+(req.headers['x-forwarded-proto']==='https'?'; Secure':''));
    return send(200,{people:BEFORE+people,added:!!added});
  }catch(error){console.error('visits',error.message);return send(502,{error:'store'});}
}
