process.env.PORT='4193'
process.env.TEST_DB=':memory:'
require('./server.cjs')
;(async()=>{
const browser=await require('playwright').chromium.launch({channel:'msedge'})
for(let [width,height] of [[1440,900],[768,1024],[390,844],[320,568],[1024,600]]){
const p=await browser.newPage({viewport:{width,height},hasTouch:width<500})
let snap=async n=>{let file='qa/'+width+n+'.png';await p.screenshot({path:file});await require('sharp')(file).resize(Math.min(width,650)).toFile(file+'.jpg')}
p.on('pageerror',e=>console.log(e.message))
p.setDefaultTimeout(4000)
try{
await p.goto('http://127.0.0.1:4193')
await snap('cat');await p.click('#kitten');await p.waitForTimeout(3070);await snap('broken');await p.click('#laptop');await p.waitForSelector('#enter:enabled');await p.waitForTimeout(700);await snap('opening')
await p.click('#enter');await p.waitForTimeout(550);await snap('room')
await p.click('.spot:nth-child(5)');await p.waitForSelector('.book')
await p.evaluate(()=>{
let y=document.querySelector('.book').getBoundingClientRect().top+scrollY
window.err=[];window.framesCount=0
function sample(){
const r=[...document.querySelectorAll('.book')].map(b=>b.getBoundingClientRect())
if(!r.length)return
framesCount++
if(r.some((b,i)=>Math.abs(b.top+scrollY-y)>.1||b.height!==264||i&&b.left<r[i-1].right))err.push('geometry')
requestAnimationFrame(sample)}
sample()})
let el=p.locator('.book').nth(1)
if(width<500)await el.tap();else await el.hover()
await p.waitForTimeout(750);await snap('library')
if((await el.boundingBox()).width<190)throw Error('closed')
if(width<500)await el.tap();else await el.click();await p.waitForSelector('.bookinfo');await snap('introBook');await p.click('#star');await p.keyboard.press('Escape')
await p.hover('#rail');let before=await p.evaluate(()=>scrollY);await p.mouse.wheel(0,240);await p.waitForTimeout(400)
console.log(width,await p.evaluate(()=>[err.length,framesCount,document.querySelector('#rail').scrollLeft,scrollY,document.documentElement.scrollWidth]),before)
}catch(e){await snap('issue'+Date.now());console.log(width,e.message.slice(0,180))}
await p.close()
}
await browser.close();process.exit()
})()

