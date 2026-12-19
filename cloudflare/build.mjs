import {readFile,writeFile,mkdir} from 'node:fs/promises';
const root=new URL('./',import.meta.url);
const [html,source]=await Promise.all([readFile(new URL('index.html',root),'utf8'),readFile(new URL('worker.mjs',root),'utf8')]);
if(source.split('"__HTML__"').length!==2)throw Error('Invalid template marker');
await mkdir(new URL('dist/',root),{recursive:true});
await writeFile(new URL('dist/worker.mjs',root),source.replace('"__HTML__"',()=>JSON.stringify(html)));
