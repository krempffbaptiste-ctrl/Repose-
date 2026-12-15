// Conversion SVG -> PNG (Chromium headless). Usage: node svg2png.js <scale> <fichiers.svg...>
const {chromium}=require('playwright');
(async()=>{const scale=parseFloat(process.argv[2]);const b=await chromium.launch();
const p=await b.newPage({deviceScaleFactor:scale});
for(const f of process.argv.slice(3)){await p.goto('file://'+f);
 const s=await p.evaluate(()=>{const e=document.documentElement;const r=e.getBoundingClientRect();return [Math.ceil(r.width),Math.ceil(r.height)]});
 await p.setViewportSize({width:s[0],height:s[1]});await p.screenshot({path:f.replace(/\.svg$/,'.png')});}
await b.close();})();
