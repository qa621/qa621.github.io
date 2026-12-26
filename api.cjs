const {DatabaseSync}=require('node:sqlite'), c=require('node:crypto')
const db=new DatabaseSync(process.env.TEST_DB||'local.sqlite')
db.exec('CREATE TABLE IF NOT EXISTS store(k TEXT PRIMARY KEY,v TEXT)')
const get=k=>JSON.parse(db.prepare('SELECT v FROM store WHERE k=?').get(k)?.v||'null')
const set=(k,v)=>db.prepare('INSERT OR REPLACE INTO store VALUES(?,?)').run(k,JSON.stringify(v))
const rand=()=>c.randomBytes(24).toString('hex')
const check=(b,msg='权限不足')=>{if(!b)throw Error(msg)}
module.exports=async(req,res)=>{
res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store')
try{
check(req.headers.host==='127.0.0.1:'+req.socket.localPort)
if(/^\/folio\/[a-f0-9-]{36}$/.test(req.url)){const img=get(req.url);check(img);res.setHeader('Content-Type','image/webp');return res.end(Buffer.from(img,'base64'))}
check(req.method==='POST'&&req.headers.origin==='http://'+req.headers.host&&req.headers['content-type']==='application/json')
let data=''
req.setEncoding('utf8')
for await(const part of req){data+=part;check(data.length<12000000,'内容过大')}
let {op,name,password,posts,id,body,parent,post,links}=JSON.parse(data)
let sid=req.headers.cookie?.match(/(?:^|; )qiu=([a-f0-9]+)/)?.[1],session=get('s:'+sid)
let user=session?.end>Date.now()?session.user:null
const accounts=get('accounts')||[],comments=get('comments')||[]
if(op==='folio'){const img=JSON.parse(data).image;check(user?.admin&&/^UklGR[A-Za-z0-9+/=]+$/.test(img));const path='/folio/'+c.randomUUID();set(path,img);return res.end(JSON.stringify({path}))}
if(op==='register'||op==='login'){
check(typeof name==='string'&&/^[\p{L}\d_-]{2,24}$/u.test(name)&&typeof password==='string'&&password.length>=8&&password.length<=128,'用户名 2–24 字，密码 8–128 位')
let a=accounts.find(x=>x.name===name),salt=a?.salt||rand(),hash=c.scryptSync(password,salt,64).toString('hex')
if(op==='register'){
check(!a,'该用户名已注册')
a={name,salt,hash,admin:!accounts.length};set('accounts',[...accounts,a])
}else check(a&&a.hash===hash,'账号或密码错误')
user={name,admin:a.admin};sid=rand();set('s:'+sid,{user,end:Date.now()+604800000})
res.setHeader('Set-Cookie','qiu='+sid+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800')
}
if(op==='logout'){set('s:'+sid,null);user=null}
if(op==='posts'||op==='links'){
check(user?.admin)
if(op==='posts'){
check(Array.isArray(posts)&&posts.every(p=>Number.isSafeInteger(p.id)&&[0,1,2,3].includes(p.img)&&[0,1,2,3,4,5].includes(p.k)&&[p.title,p.date,p.tags,p.body].every(s=>typeof s==='string')))
set('posts',posts)
}else {check(Array.isArray(links)&&links.every(l=>/^https?:\/\//.test(l.url)));set('links',links)}
}
if(['comment','like','delete','pin'].includes(op)){
check(user,'请先登录')
let item=comments.find(x=>x.id===id)
if(op==='comment'){
check(Number.isSafeInteger(post)&&typeof body==='string'&&body.trim()&&body.length<=1000,'请输入 1–1000 字')
check(!parent||comments.some(x=>x.id===parent&&x.post===post),'回复目标不存在')
comments.push({id:rand(),post,body:body.trim(),parent,name:user.name,admin:user.admin,likes:[],time:Date.now()})
}else{
check(item,'评论不存在')
if(op==='like')item.likes=item.likes.includes(user.name)?item.likes.filter(n=>n!==user.name):[...item.likes,user.name]
if(op==='delete'){check(user.admin||item.name===user.name);item.body='';item.likes=[]}
if(op==='pin'){check(user.admin);item.pin=!item.pin}
}
set('comments',comments)
}
res.end(JSON.stringify({user,first:!accounts.length,comments,posts:get('posts'),links:get('links')||[]}))
}catch(e){res.statusCode=400;res.end(JSON.stringify({error:e.message}))}
}
