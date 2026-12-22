// Fabrique les livrables dans out/ en pilotant les exports réels de l'interface.
const {serve,launch}=require('./shot.cjs'),path=require('path'),fs=require('fs');
const out=path.join(__dirname,'..','out'),want=process.argv.slice(2),all=['pres','smob','plans','dxf','svg','glb','stl','csv','json','img:ext','img:int','img:top','img:ecl','img:ens'];
(async()=>{const s=await serve(),b=await launch(),p=await b.newPage({viewport:{width:1280,height:800}});let ko=0;p.on('pageerror',e=>{console.log('ERREUR',e.message);process.exit(1)});p.on('console',m=>m.type()=='error'&&console.log(m.text().slice(0,300)));
fs.mkdirSync(out,{recursive:true});await p.goto(`http://localhost:${s.address().port}/index.html#exports`);await p.waitForFunction('window.__ready==1',null,{timeout:60000});
for(const k of want.length?want:all){const t=Date.now(),sel=k.startsWith('img:')?`[data-i=${k.slice(4)}]`:`[data-x=${k}]`;try{const [d]=await Promise.all([p.waitForEvent('download',{timeout:240000}),p.click(sel)]);const f=path.join(out,d.suggestedFilename());await d.saveAs(f);console.log(path.basename(f),(fs.statSync(f).size/1e6).toFixed(2)+' Mo',((Date.now()-t)/1000).toFixed(0)+' s')}catch(e){ko=1;console.log('ÉCHEC',k,e.message.split('\n')[0],await p.textContent('#toast'))}await p.waitForTimeout(300)}
await b.close();s.close();process.exit(ko)})();
