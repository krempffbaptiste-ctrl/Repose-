// node shot.js pdf in.html out.pdf | node shot.js png in.html out.png w h scale | node shot.js pages in.html outprefix w h
const {chromium}=require('playwright');(async()=>{const[,,m,i,o,w,h,s]=process.argv;const b=await chromium.launch();
const p=await b.newPage({viewport:{width:+(w||1280),height:+(h||800)},deviceScaleFactor:+(s||1)});await p.goto('file://'+require('path').resolve(i),{waitUntil:'load'});await p.evaluate(()=>document.fonts.ready);
if(m=='pdf')await p.pdf({path:o,preferCSSPageSize:true,printBackground:true});else await p.screenshot({path:o,omitBackground:true});await b.close()})()
