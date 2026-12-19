// __HTML__ is replaced by build.mjs with the reviewed page.
const HTML = "__HTML__";
const initialOrder=['hoomoose.mp3','beer-nuts.mp3','hell.mp3','math.mp3','the-regiment.mp3','foghat.mp3'];
const labels={'virtual-mennu':'Virtual Mennu','professor-frink':'Professor Frink','montypythonator':'Monty Pythonator','rustlers-rhapsody':"Rustler’s Rhapsody",'simpsons':'The Simpsons','odds-and-ends':'Odds and Ends'};
const prefix='public/';
const sharePath='/share-card-v1.png', shareKey='assets/share-card-v1.png';
function parse(key){
  if(!key.startsWith(prefix))return null;
  const parts=key.slice(prefix.length).split('/');
  if(parts.length!==2||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(parts[0])||!/^([^./\\][^/\\]*)\.mp3$/i.test(parts[1])||/[\x00-\x1f\x7f]/.test(parts[1]))return null;
  return {id:parts[0],file:parts[1]};
}
function label(text){return text.replace(/\.mp3$/i,'').replace(/[-_]+/g,' ').replace(/\s+/g,' ').trim().replace(/(^|[^\w'’])(\w)/g,(_,prefix,c)=>prefix+c.toUpperCase()).replace(/(['’])(S|T|D|M|RE|VE|LL)\b/g,(_,apostrophe,suffix)=>apostrophe+suffix.toLowerCase());}
const plain=(text,status=200,headers={})=>new Response(text,{status,headers:{'Content-Type':'text/plain; charset=utf-8','X-Content-Type-Options':'nosniff',...headers}});
async function collections(bucket){
  const groups=new Map();let cursor;
  do{
    const page=await bucket.list({prefix,limit:1000,cursor});
    for(const object of page.objects){
      const p=parse(object.key);if(!p)continue;
      if(!groups.has(p.id))groups.set(p.id,{id:p.id,label:labels[p.id]||label(p.id),sounds:[]});
      groups.get(p.id).sounds.push({key:object.key,label:label(p.file),url:'/audio/'+object.key.slice(prefix.length).split('/').map(encodeURIComponent).join('/')});
    }
    cursor=page.truncated?page.cursor:undefined;
    if(page.truncated&&!cursor)throw Error('Missing list cursor');
  }while(cursor);
  const result=[...groups.values()].sort((a,b)=>a.id==='virtual-mennu'?-1:b.id==='virtual-mennu'?1:a.label.localeCompare(b.label));
  for(const c of result)c.sounds.sort((a,b)=>{
    if(c.id==='virtual-mennu'){
      const rank=x=>{const i=initialOrder.indexOf(x.key.split('/').pop());return i===-1?Infinity:i;};
      if(rank(a)!==rank(b))return rank(a)-rank(b);
    }
    return a.label.localeCompare(b.label);
  });
  return result;
}
async function audio(request,bucket,key){
  if(!parse(key))return plain('Not found',404);
  let object;
  try{object=request.method==='HEAD'?await bucket.head(key):await bucket.get(key,{range:request.headers.has('If-Range')?undefined:request.headers});}
  catch(error){
    if(error instanceof Error&&error.message.endsWith('(10039)')){
      const head=await bucket.head(key);return head?plain('Range not satisfiable',416,{'Content-Range':'bytes */'+head.size}):plain('Not found',404);
    }throw error;
  }
  if(!object)return plain('Not found',404);
  const h=new Headers({'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=300'});
  if(object.httpEtag)h.set('ETag',object.httpEtag);
  const r=object.range;let status=200;
  if(request.method==='GET'&&r&&typeof r.offset==='number'&&typeof r.length==='number'&&r.length>0&&r.length<object.size){status=206;h.set('Content-Range','bytes '+r.offset+'-'+(r.offset+r.length-1)+'/'+object.size);h.set('Content-Length',String(r.length));}else h.set('Content-Length',String(object.size));
  return new Response(request.method==='HEAD'?null:object.body,{status,headers:h});
}
export default {async fetch(request,env){
  try{
    if(!['GET','HEAD'].includes(request.method))return plain('Method not allowed',405,{Allow:'GET, HEAD'});
    const path=new URL(request.url).pathname;
    if(path==='/'||path==='/index.html')return new Response(request.method==='HEAD'?null:HTML,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self'; media-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}});
    if(path===sharePath){
      const object=request.method==='HEAD'?await env.SOUNDS.head(shareKey):await env.SOUNDS.get(shareKey);
      if(!object)return plain('Not found',404);
      const headers={'Content-Type':'image/png','Content-Length':String(object.size),'Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'};
      if(object.httpEtag)headers.ETag=object.httpEtag;
      return new Response(request.method==='HEAD'?null:object.body,{headers});
    }
    if(path==='/api/collections')return new Response(request.method==='HEAD'?null:JSON.stringify({collections:await collections(env.SOUNDS)}),{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
    if(path.startsWith('/audio/')){let key;try{key=prefix+decodeURIComponent(path.slice(7));}catch{return plain('Not found',404);}return await audio(request,env.SOUNDS,key);}
    return plain('Not found',404);
  }catch(error){console.error(JSON.stringify({event:'soundboard_request_failed',error:error instanceof Error?error.name:'unknown'}));return plain('Service unavailable',503);}
}};
