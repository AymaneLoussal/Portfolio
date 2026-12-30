/* The visitors' wall. GET returns the newest bricks, POST adds one.
   Needs a Redis database with a REST address (KV_REST_API_URL + KV_REST_API_TOKEN); without it the page keeps each brick on the visitor's own device. */
import {createHash} from 'node:crypto';
const url=process.env.KV_REST_API_URL||process.env.UPSTASH_REDIS_REST_URL,token=process.env.KV_REST_API_TOKEN||process.env.UPSTASH_REDIS_REST_TOKEN;
const PER_DAY=3,KEEP=500,SHOW=48,COLOURS=6;
const part=['fuck','shit','bitch','nigg','fagg','cunt','whore','hitler','nazi','porn','putain','salope','connard','encul','batard','niquer','zamel','9ahba','qahba','kahba','zebi','الزب','قحبة','زامل','شرموط','نيك'],whole=['ass','sex','pute','pd','cul','nique','ntm','bite','zeb','zob','kes','hmar','dick','cock','slut','rape'];
export function cleanName(value){
  const name=String(value??'').normalize('NFC').replace(/\s+/g,' ').trim();
  if([...name].length>12||!/^\p{L}[\p{L}\p{M}'’ -]*$/u.test(name)) return null;
  const plain=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),tight=plain.replace(/[^\p{L}]/gu,'');
  if(part.some(w=>tight.includes(w))||whole.includes(tight)||plain.split(/[^\p{L}]+/u).some(w=>whole.includes(w))) return null;
  return name[0].toUpperCase()+name.slice(1);
}
async function redis(...commands){
  const res=await fetch(url+'/pipeline',{method:'POST',headers:{Authorization:'Bearer '+token},body:JSON.stringify(commands),signal:AbortSignal.timeout(5000)});
  if(!res.ok) throw new Error('store '+res.status);
  return (await res.json()).map(r=>{if(r.error) throw new Error(r.error);return r.result;});
}
async function body(req){
  if(req.body!==undefined) return typeof req.body==='string'?JSON.parse(req.body):req.body;
  let text='';for await(const chunk of req){text+=chunk;if(text.length>1000) throw new SyntaxError('too long');}return JSON.parse(text);
}
export default async function handler(req,res){
  const send=(status,data,cache='no-store')=>{res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control',cache);res.end(JSON.stringify(data));};
  if(!url||!token) return send(503,{error:'not-connected'});
  try{
    if(req.method==='GET'){const [list,total]=await redis(['LRANGE','wall:bricks',0,SHOW-1],['GET','wall:total']);return send(200,{total:Number(total)||0,bricks:list.map(b=>JSON.parse(b))},'public, max-age=0, s-maxage=5');}
    if(req.method!=='POST'){res.setHeader('Allow','GET, POST');return send(405,{error:'method'});}
    // Only the portfolio itself may add bricks.
    let from='';try{from=new URL(req.headers.origin).host;}catch{}
    if(from!==req.headers.host) return send(403,{error:'origin'});
    let data;try{data=await body(req);}catch{return send(400,{error:'name'});}
    const name=cleanName(data?.name),c=data?.colour;
    if(!name||!Number.isInteger(c)||c<0||c>=COLOURS) return send(400,{error:'name'});
    // Three bricks a day from one connection. Only a scrambled form of the address is used, and it expires after a day.
    const who=createHash('sha256').update(token+(req.headers['x-real-ip']||'local')).digest('hex').slice(0,24),key='wall:from:'+who;
    const [,used]=await redis(['SET',key,0,'EX',86400,'NX'],['INCR',key]);
    if(used>PER_DAY) return send(429,{error:'enough'});
    const brick={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),n:name,c};
    const [,,total]=await redis(['LPUSH','wall:bricks',JSON.stringify(brick)],['LTRIM','wall:bricks',0,KEEP-1],['INCR','wall:total']);
    return send(201,{brick,total});
  }catch(error){console.error('wall',error.message);return send(502,{error:'store'});}
}
