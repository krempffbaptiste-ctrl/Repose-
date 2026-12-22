const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');const mt={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
exports.serve=()=>new Promise(r=>{const s=http.createServer((q,a)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f.endsWith('/')?f+'index.html':f,(e,d)=>{if(e){a.writeHead(404);return a.end()}a.writeHead(200,{'content-type':mt[path.extname(f)]||'text/html'});a.end(d)})}).listen(0,()=>r(s))});
exports.launch=()=>chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
