// Impression HTML -> PDF (Chromium). Usage : node html2pdf.js jobs.json
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const jobs=JSON.parse(fs.readFileSync(process.argv[2]));const b=await chromium.launch();const p=await b.newPage();
for(const j of jobs){await p.goto('file://'+j.html,{waitUntil:'load'});
await p.pdf({path:j.pdf,format:'A4',displayHeaderFooter:true,headerTemplate:j.head,footerTemplate:j.foot,
margin:{top:'20mm',bottom:'16mm',left:'14mm',right:'14mm'},printBackground:true});}
await b.close();})();
