process.env.TEST_DB=':memory:'
process.env.PORT='4192'
require('./server.cjs')
require('fs').mkdirSync('qa',{recursive:true});const {chromium}=require('playwright')
;(async()=>{
let b=await chromium.launch({channel:'msedge'})
for(let [width,height] of [[1440,900],[768,1024],[390,844],[320,568],[1024,600]]){
let p=await b.newPage({viewport:{width,height}}),path='qa/'+width
p.setDefaultTimeout(3500)
p.on('pageerror',e=>console.log(e.message))
let click=s=>p.locator(s).first().click(),snap=n=>p.screenshot({path:path+n+'.png'})
try{
await p.goto('http://127.0.0.1:4192');await p.waitForSelector('.post');await click('#skip');await snap('v3home')
let login=async (name,reg)=>{await click('#account');await p.fill('#nick',name);await p.fill('#pass','example-1234');await click('[value="'+(reg?'register':'login')+'"]');await p.waitForSelector('#account:text("'+name+'")')}
let logout=async()=>{await click('#account');await click('[value=logout]');await p.waitForSelector('#account:text("登录")')}
await click('.spot:nth-child(4)');await p.waitForURL('**/#1')
await login('Owner',width===1440)
await click('.post');await p.fill('#say','hi'+width);await click('#thread .primary');let fresh=p.locator('#thread .result').filter({hasText:'hi'+width});await fresh.locator('[data-op=pin]').click();await fresh.getByText('取消置顶').waitFor()
await logout();await login('reader'+width,true)
if(await p.locator('.tools a').isVisible())throw Error('permissions')
if(await p.evaluate(async()=> (await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'posts',posts:[]})})).ok))throw Error('backend permissions')
await click('.post');await click('[data-op=like]');await p.waitForSelector('button:text("♥")');await click('[data-op=reply]');await p.fill('#say','hello');await click('#thread .primary');await p.waitForSelector('#thread p:text("hello")');await snap('thread');await logout();await login('Owner',false)

await require('sharp')(path+'v3home.png').resize({width:Math.min(width,740)}).toFile(path+'v2.jpg')
for(let i of [1,2,3,4,5,6,0]){
if(width<=1050)await click('#menu')
await click('nav a[href="#'+i+'"]')
await p.waitForTimeout(65)
if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw Error('overflow '+i)
if(i===4){await p.fill('textarea','test');await click('main button');await p.waitForSelector('.post h2:text("test")')}
}
await click('.tabs button:nth-child(3)');await click('.post');await p.waitForSelector('article');await click('.tools a');await p.fill('#title','abcd');await p.fill('#body','xyz');await p.locator('#body').selectText();await click('[aria-label=bold]');await p.waitForSelector('#body b');await snap('editor');await p.reload();await p.waitForSelector('#body b:text("xyz")');await click('button:text("预览")');await click('dialog button');await click('button:text("本地发布")');await p.waitForSelector('article');await click('[aria-label="搜索"]');await p.fill('dialog input','xyz');await click('#hits a');await click('button:text("编辑")');await p.fill('#title','edited');await click('button:text("本地发布")');await p.waitForSelector('article h2:text("edited")');p.on('dialog',d=>d.accept());await click('button:text("删除")');await click('#mode');console.log(width,'PASS')
}catch(e){process.exitCode=1;await snap('error'+Date.now());console.log(width,e.message.slice(0,190))}
await p.close()
}await b.close();process.exit(process.exitCode||0)})()





