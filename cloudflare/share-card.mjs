import {writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
let sharp;
try {sharp=require('sharp')} catch {sharp=require('../site/node_modules/sharp')}
const pads=[
 ['Hoomoose','#493a24','#aa8450'],['Beer Nuts','#493a24','#aa8450'],
 ['Frog Exaggerator','#454321','#9c973c'],['I Love Tapas','#3b5025','#7a9d4a'],
 ['Refill It','#3c2858','#8d65bd'],['Continental Airlines','#204754','#4a94aa'],
 ['Chicken Catastrophe','#263f5b','#6c8ab9'],['Walter Explains Shabbas','#522e31','#b36b71']
];
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;');
const grid=pads.map(([label,fill,stroke],i)=>{
 const x=652+(i%2)*245,y=121+Math.floor(i/2)*100;
 const lines=label==='Walter Explains Shabbas'?['Walter Explains','Shabbas']:label==='Continental Airlines'?['Continental','Airlines']:[label];
 const ts=lines.map((line,j)=>`<tspan x="${x+115}" dy="${j?27:0}">${escape(line)}</tspan>`).join('');
 return `<rect x="${x}" y="${y}" width="230" height="84" rx="15" fill="#080808"/><rect x="${x}" y="${y-4}" width="230" height="84" rx="15" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/><text x="${x+115}" y="${y+(lines.length===1?47:34)}" text-anchor="middle" font-size="20" font-weight="700" fill="#fff5e9">${ts}</text>`;
}).join('');
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#201a16"/><stop offset="1" stop-color="#111111"/></linearGradient></defs>
<rect width="1200" height="630" fill="url(#bg)"/>
<rect x="27" y="27" width="1146" height="576" rx="29" stroke="#40372e" stroke-width="2" fill="none"/>
<g font-family="Helvetica, Arial, sans-serif">
<path d="M82 123h11l10-33 16 66 13-90 13 90 16-66 10 33h11" fill="none" stroke="#e19a5e" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>
<text x="82" y="247" font-size="83" font-weight="800" letter-spacing="4" fill="#e19a5e">MENNU</text>
<text x="82" y="331" font-size="64" font-weight="800" letter-spacing="-1" fill="#fff5e9">SOUNDBOARD</text>
<path d="M85 371h451" stroke="#594536" stroke-width="2"/>
<text x="85" y="420" font-size="29" fill="#d1c3b4">Comedy, TV &amp; sound effects.</text>
<text x="85" y="529" font-size="24" letter-spacing="1" font-weight="600" fill="#e19a5e">soundboard.mennu.com</text>
${grid}
</g></svg>`;
const png=await sharp(Buffer.from(svg)).png({palette:true,quality:100,effort:10}).toBuffer();
await writeFile(new URL('share-card-v1.png',import.meta.url),png);
console.log('1200 × 630 share card:',png.length,'bytes');
