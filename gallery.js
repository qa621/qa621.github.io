(()=>{
const names=['春日骑行','树下小憩','夏日喷泉','街头乐队','湖畔散步','银杏咖啡馆','圣诞窗灯','巴黎雪景','城市夜路','烟花音乐节','万家灯火']
const group=[0,0,1,1,1,2,3,3],src=(i,size=320)=>'art/'+i+'-'+size+'.webp'
const pages=new Map()
function getPage(id,front){
 let page=pages.get(id)
 if(!page){
  page=document.createElement('div')
  page.className='leaf';page.dataset.id=id
  const img=new Image()
  img.alt=names[id];img.draggable=false;img.decoding='async'
  img.fetchPriority=front?'high':'low'
  img.onerror=()=>{img.onerror=null;img.src='art/'+id+'.jpg'}
  img.src=src(id)
  page.append(img);pages.set(id,page)
 }
 const img=page.firstChild
 img.fetchPriority=front?'high':'low'
 if(front && !page.upgrading && w*devicePixelRatio>320 && !img.src.endsWith('-960.webp')){
  page.upgrading=true
  img.decode().then(async()=>{
   const hd=new Image()
   hd.src=src(id,960)
   await hd.decode()
   img.src=hd.src
  }).catch(()=>{}).finally(()=>page.upgrading=false)
 }
 return page
}
const card=document.createElement('section'),album=document.createElement('dialog')
card.id='artCard'
card.innerHTML='<button aria-label="展开四季画册"><img></button><div class="row"><span></span>'+icon('expand')+'</div>'
$('.grid').append(card)
album.id='album'
album.innerHTML='<div class="folioBar"><span></span><button aria-label="退出画册">×</button></div><div id="ground"></div><div id="sheets"></div><div class="folioNav"><button aria-label="上一幅">←</button><output aria-live="polite"></output><button aria-label="下一幅">→</button></div><small>左右拖动翻页 · 点击画面选用 · Esc 返回</small>'
document.body.append(album)
const book=$('#sheets'),thumb=$('#artCard img'),reduced=matchMedia('(prefers-reduced-motion:reduce)')
let start,total,index,drag,raf,progress=0,w,h,busy=false,scroll,tilt=0
function refresh(){
 const season=Number(document.body.dataset.season),night=document.body.classList.contains('dark')
 let chosen=night?Number(ls.nightArt||10):Number(ls.dayArt)
 if(!night&&group[chosen]!==season)chosen=group.indexOf(season)
 if(album.open)return
 start=night?8:0;total=night?3:8;index=chosen-start
 thumb.onerror=()=>{thumb.onerror=null;thumb.src='art/'+chosen+'.jpg'}
 if(thumb.getAttribute('src')!==src(chosen))thumb.src=src(chosen)
 thumb.alt=names[chosen]
 const next=start+num(index+1)
 thumb.onload=()=>{if(!navigator.connection?.saveData)getPage(next,false)}
 if(thumb.complete)thumb.onload()
 $('#artCard span').textContent=(night?'夜景':seasons[season]+'日')+' · '+names[chosen]
}
new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:['data-season','class']})
refresh()
function num(n){return (n+total)%total}
function layout(){
 const narrow=innerWidth<680
 h=Math.min(innerHeight*.66,innerWidth*(narrow?.97:.4))
 w=h*.735
 book.style.perspective=7*w+'px'
 album.style.setProperty('--aw',w+'px');album.style.setProperty('--ah',h+'px')
 draw(progress)
}
function build(){
 const visible=[]
 const count=total===3?3:Math.min(6,total)
 for(let k=0;k<count;k++){
 const offset=k%2?1+(k>>1):-(k>>1),id=num(index+offset)+start
 visible.push(getPage(id,k<2))
 }
 book.replaceChildren(...visible)
 $('.folioNav output').textContent=String(index+1).padStart(2,'0')+' / '+String(total).padStart(2,'0')+'　'+names[start+index]
 draw(progress)
}
// Each pair of outward faces is linked by a return fold of the same width.
function draw(p){
 progress=p
 const f=Math.sin(Math.abs(p)*Math.PI),mini=innerWidth<680
 const seam=mini?w*.42*(1-f):0
 for(let side of [-1,1]){
 let x=seam-p*w*.44*(1-f),z=0
 for(let j=side<0?0:1;j<book.children.length;j+=2){
 const sheet=book.children[j],depth=j>>1
 const deg=(depth?36:24)*(1-f)+f*89.8+tilt*side*(1-f)
 const a=deg*Math.PI/180
 sheet.style.transformOrigin=side<0?'100% 50%':'0 50%'
 sheet.style.transform='translate3d('+(x-(side<0?w:0))+'px,'+(-h/2)+'px,'+z+'px) rotateY('+(-side*deg)+'deg)'
 sheet.style.zIndex=5-depth
 sheet.style.setProperty('--shade',.03+depth*.09+f*.17+(side<0?.06:0))
 sheet.style.setProperty('--edge',side<0?'left':'right')
 x+=side*w*Math.cos(a);z+=w*Math.sin(a)
 const ret=(64+f*25.8)*Math.PI/180
 x-=side*w*Math.cos(ret);z-=w*Math.sin(ret)
 }
 }
}
function tween(ms,update,done){
 cancelAnimationFrame(raf)
 let t=performance.now()
 function step(now){
 const u=reduced.matches?1:Math.min(1,(now-t)/ms)
 update(u*u*(3-2*u))
 if(u<1)raf=requestAnimationFrame(step);else done()
 }
 raf=requestAnimationFrame(step)
}
function move(dir){
 if(busy||drag)return
 busy=true
 const from=progress
 let swapped=false
 tween(440,t=>{
 const p=from+(dir-from)*t
 if(dir&&!swapped&&Math.abs(p)>=.5){index=num(index+dir);swapped=true;build()}
 draw(swapped?p-dir:p)
 },()=>{busy=false;draw(0)})
}
function flight(reverse){
 const box=thumb.getBoundingClientRect(),img=thumb.cloneNode()
 img.className='flying';album.append(img)
 const a={left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'}
 const b={left:(innerWidth-w)/2+'px',top:(innerHeight-h)/2+'px',width:w+'px',height:h+'px'}
 const anim=img.animate(reverse?[b,a]:[a,b],{duration:reduced.matches?0:370,easing:'ease-in-out',fill:'both'})
 return anim.finished.then(()=>img.remove())
}
async function open(){
 scroll=scrollY;busy=true;progress=0;tilt=0
 $('.folioBar span').textContent=start?'夜色画册':'四季画册'
 album.className='travel';album.showModal();layout();build()
 await flight(false)
 album.className=''
 tween(370,t=>draw(.5*(1-t)),()=>busy=false)
}
async function exit(id){
 if(album.className==='travel')return
 cancelAnimationFrame(raf);drag=null;busy=true
 if(id!=null){
 if(start)ls.nightArt=id
 else{ls.dayArt=id;ls.season=group[id];seasonView()}
 thumb.src=src(id)
 }
 album.className='travel'
 await flight(true)
 album.close();refresh();scrollTo(0,scroll);busy=false
}
$('#artCard button').onclick=open
$('.folioBar button').onclick=()=>exit()
album.oncancel=e=>{e.preventDefault();exit()}
$('.folioNav button').onclick=()=>move(-1)
$('.folioNav button:last-child').onclick=()=>move(1)
album.onkeydown=e=>{
 if(['ArrowLeft','ArrowRight','Enter'].includes(e.key)){
 e.preventDefault();if(!busy)e.key==='Enter'?exit(start+index):move(e.key==='ArrowRight'?1:-1)
 }}
album.onwheel=e=>{e.preventDefault();const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(Math.abs(d)>6)move(Math.sign(d))}
album.onpointerdown=e=>{
 if(busy||drag||e.button!==0||e.target.closest('button'))return
 drag={x:e.clientX,y:e.clientY,id:e.pointerId,time:performance.now(),leaf:e.target.closest('.leaf')}
 album.setPointerCapture(e.pointerId)
}
album.onpointermove=e=>{
 if(busy)return
 if(!drag){if(!reduced.matches){tilt=(e.clientX/innerWidth-.5)*5;draw(0)}return}
 if(drag.id===e.pointerId)draw(Math.max(-.48,Math.min(.48,(drag.x-e.clientX)/(w*1.4))))
}
album.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const d=drag;drag=null
 const dx=d.x-e.clientX
 if(Math.hypot(dx,d.y-e.clientY)<(e.pointerType==="touch"?7:3))return exit(d.leaf?Number(d.leaf.dataset.id):null)
 move(Math.abs(dx)>w*.32||Math.abs(dx)>28&&performance.now()-d.time<240?Math.sign(dx):0)
}
album.onpointercancel=()=>{drag=null;move(0)}
window.addEventListener('resize',()=>{if(album.open)layout()})
})()


