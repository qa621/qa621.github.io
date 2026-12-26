const api=require('./api.cjs')
const fs=require('fs')
require('http').createServer((req,res)=>{
if(req.url==='/leetcode.json')return require('./leetcode.cjs')(res)
if(req.url==='/api'||req.url.startsWith('/folio/'))return api(req,res)
if(req.url==='/rss')return fetch('https://blog.csdn.net/2601_97249039/rss/list',{signal:AbortSignal.timeout(8000),redirect:'error'}).then(async r=>{if(!r.ok)throw Error(r.status);let xml=await r.text();res.setHeader('Content-Type','text/plain');res.end(xml)}).catch(e=>{res.statusCode=502;res.end(e.message)})
let file=req.url.split('?')[0].slice(1)||'index.html'
if(/^art\/(?:[0-9]|10)(?:\.jpg|-(?:320|960)\.webp)$/.test(file)&&fs.existsSync(file)){res.setHeader('Content-Type',file.endsWith('.jpg')?'image/jpeg':'image/webp');return fs.createReadStream(file).pipe(res)}
let type={html:'text/html',js:'text/javascript',css:'text/css',webp:'image/webp'}[file.split('.').pop()]
if(!type||!/^([0-3]|index|purify.min|lucide.min|app|room|cloud|supabase|hub|personal|gallery|marked.min|turndown|studio|extra|style)\.[a-z]+$/.test(file)||!fs.existsSync(file)){res.writeHead(404);return res.end()}
res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store'})
fs.createReadStream(file).pipe(res)
}).listen(Number(process.env.PORT||4175),'127.0.0.1')



