import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import worker from './dist/worker.mjs';
const source=process.env.SOUNDBOARD_AUDIO_SOURCE || fileURLToPath(new URL('../audio/',import.meta.url));
const names=await readdir(source);
const objects=new Map(await Promise.all(names.filter(x=>x.endsWith('.mp3')).map(async name=>['public/virtual-mennu/'+name,await readFile(source+'/'+name)])));
const shareCard=await readFile(new URL('share-card-v1.png',import.meta.url));
objects.set('assets/share-card-v1.png',shareCard);
objects.set('private/not-public.mp3',Buffer.from('not public'));
objects.set('public/professor-frink/Test clip.mp3',Buffer.from('test fixture only'));
objects.set("public/professor-frink/Otto - I don't.mp3",Buffer.from('test fixture only'));
objects.set('public/montypythonator/Another clip.mp3',Buffer.from('test fixture only'));
objects.set('public/virtual-mennu/ignore.txt',Buffer.from('ignore'));
const bucket={
 async list({prefix,cursor}){const keys=[...objects.keys()].filter(k=>k.startsWith(prefix)).sort();const start=Number(cursor||0);const end=Math.min(start+3,keys.length);return{objects:keys.slice(start,end).map(key=>({key})),truncated:end<keys.length,cursor:String(end)};},
 async head(key){const b=objects.get(key);return b?{size:b.length,httpEtag:'"test"'}:null;},
 async get(key,{range}={}){const b=objects.get(key);if(!b)return null;let offset=0,end=b.length-1;const match=range?.get('Range')?.match(/^bytes=(\d+)-(\d*)$/);if(match){offset=Number(match[1]);end=match[2]?Math.min(end,Number(match[2])):end;if(offset>end)throw Error('range (10039)');}return{size:b.length,range:{offset,length:end-offset+1},body:b.subarray(offset,end+1),httpEtag:'"test"'};}
};
const env={SOUNDS:bucket};
const request=(path,options)=>worker.fetch(new Request('https://soundboard.mennu.com'+path,options),env);
const home=await request('/');assert.equal(home.status,200);
const markup=await home.text();
for(const removed of ['Yummy for your morphic field','LEGACY • 2026','id="random"','id="stop"','id="volume"',"selected.sounds.length+' sounds'"])assert.ok(!markup.includes(removed),removed);
assert.ok(markup.includes('audio.volume=1;'));
assert.ok(markup.includes('<footer><a href="https://mennu.com/">mennu.com</a></footer>'));
assert.ok(markup.includes('property="og:image" content="https://soundboard.mennu.com/share-card-v1.png"'));
assert.ok(markup.includes('name="twitter:card" content="summary_large_image"'));
const card=await request('/share-card-v1.png');
assert.equal(card.status,200);
assert.equal(card.headers.get('Content-Type'),'image/png');
assert.deepEqual(Buffer.from(await card.arrayBuffer()),shareCard);
assert.equal(shareCard.readUInt32BE(16),1200);
assert.equal(shareCard.readUInt32BE(20),630);
const cardHead=await request('/share-card-v1.png',{method:'HEAD'});
assert.equal(Number(cardHead.headers.get('Content-Length')),shareCard.length);
assert.equal((await cardHead.arrayBuffer()).byteLength,0);
assert.equal((await request('/assets/share-card-v1.png')).status,404);
const data=await (await request('/api/collections')).json();
assert.equal(data.collections.length,3);
assert.equal(data.collections.find(c=>c.id==='professor-frink').sounds[0].label,"Otto I Don't");
assert.ok(!markup.includes('patton-theme'));
assert.ok(!markup.includes('role=\"tablist\"'));
const virtual=data.collections[0];
assert.equal(virtual.id,'virtual-mennu');
assert.deepEqual(virtual.sounds.map(x=>x.label),['Hoomoose','Beer Nuts','Hell','Math','The Regiment','Foghat']);
for(const sound of virtual.sounds){
 const original=objects.get(sound.key);
 const response=await request(sound.url);
 assert.equal(response.status,200);
 assert.deepEqual(Buffer.from(await response.arrayBuffer()),original);
 assert.equal(response.headers.get('Content-Type'),'audio/mpeg');
 const head=await request(sound.url,{method:'HEAD'});
 assert.equal(Number(head.headers.get('Content-Length')),original.length);
 assert.equal((await head.arrayBuffer()).byteLength,0);
 const range=await request(sound.url,{headers:{Range:'bytes=0-99'}});
 assert.equal(range.status,206);
 assert.equal(range.headers.get('Content-Range'),'bytes 0-99/'+original.length);
 assert.deepEqual(Buffer.from(await range.arrayBuffer()),original.subarray(0,100));
 const bad=await request(sound.url,{headers:{Range:'bytes=99999999-'}});
 assert.equal(bad.status,416);
}
assert.equal((await request('/audio/private/not-public.mp3')).status,404);
assert.equal((await request('/audio/virtual-mennu/ignore.txt')).status,404);
assert.equal((await request('/audio/virtual-mennu/hoomoose.mp3',{method:'DELETE'})).status,405);
assert.equal((await request('/audio/professor-frink/Test%20clip.mp3')).status,200);
assert.equal((await request('/audio/%E0%A4%A')).status,404);
console.log('PASS: collection discovery and paging, existing labels and order, all 6 original files, HEAD/range/416, encoded names, ignored objects, write rejection');
export {env};
