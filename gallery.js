(()=>{
let entries=[],project=false,night=false,origin
const src=(i,size=320)=>imageFor(entries[i],size)
const pages=new Map()
function getPage(id,front){
 const key=entries[id].id+"|"+src(id);let page=pages.get(key)
 if(page)page.dataset.id=id
 if(!page){
  page=document.createElement('div')
  page.className='leaf';page.dataset.id=id
  const img=new Image()
  img.alt=entries[id].title;img.draggable=false;img.decoding='async'
  img.fetchPriority=front?'high':'low'
  img.onerror=()=>{img.onerror=null;img.src='art/'+entries[id].id+'.jpg'}
  img.src=src(id)
  page.append(img);pages.set(key,page)
 }
 const img=page.firstChild
 img.fetchPriority=front?'high':'low'
 if(front && !page.upgrading && w*devicePixelRatio>320 && img.getAttribute('src')!==src(id,960)){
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
 if(album.open||!window.hubReady)return
 night=document.body.classList.contains('dark')
 const season=+document.body.dataset.season
 entries=folioItems(false).filter(x=>night?x.season===4:x.season!==4)
 start=0;total=entries.length
 const chosen=ls[night?'nightArt':'dayArt']
 index=entries.findIndex(x=>String(x.id)===chosen&&(night||x.season===season))
 if(index<0)index=Math.max(0,entries.findIndex(x=>x.season===(night?4:season)))
 const art=entries[index]
 thumb.src=src(index);thumb.alt=art.title
 $('#artCard span').textContent=(night?'夜景':seasons[art.season]+'日')+' · '+art.title
 const mini=$('#miniArt');if(mini)mini.src=thumb.src
 if(!navigator.connection?.saveData)getPage(num(index+1),false)
}
window.refreshArt=refresh
new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:['data-season','class']})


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
 $('.folioNav output').textContent=String(index+1).padStart(2,'0')+' / '+String(total).padStart(2,'0')+'　'+entries[index].title
 $('#album>small').innerHTML=project?'<button class="soft" id="moreProject">项目详情 ↗</button>':esc(entries[index].bio||'左右拖动翻页 · 点击画面选用 · Esc 返回')
 if(project)$('#moreProject').onclick=()=>exit(index)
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
 if(busy||drag||total===1)return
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
 const box=origin.getBoundingClientRect(),img=origin.cloneNode()
 img.className='flying';album.append(img)
 const a={left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'}
 const b={left:(innerWidth-w)/2+'px',top:(innerHeight-h)/2+'px',width:w+'px',height:h+'px'}
 const anim=img.animate(reverse?[b,a]:[a,b],{duration:reduced.matches?0:370,easing:'ease-in-out',fill:'both'})
 return anim.finished.then(()=>img.remove())
}
window.showAlbum=async function open(isProject=false,el=thumb){
 if(album.open)return
 refresh();origin=el;project=isProject
 if(project){entries=folioItems(true).filter(x=>!x.hidden);index=0;total=entries.length}
 if(!total)return
 album.dataset.count=total
 scroll=scrollY;busy=true;progress=0;tilt=0
 $('.folioBar span').textContent=project?'项目画册':night?'夜色画册':'四季画册'
 album.className='travel';album.showModal();layout();build()
 await flight(false)
 album.className=''
 tween(370,t=>draw(.5*(1-t)),()=>busy=false)
}
async function exit(id){
 if(album.className==='travel')return
 cancelAnimationFrame(raf);drag=null;busy=true
 const selected=entries[id]
 if(selected&&!project){
 ls[night?'nightArt':'dayArt']=selected.id
 if(!night){ls.season=selected.season;seasonView()}
 origin.src=src(id)
 }
 album.className='travel'
 await flight(true)
 album.close();refresh();scrollTo(0,scroll);busy=false
 if(selected&&project)projectDetail(selected)
}
$('#artCard button').onclick=()=>showAlbum()
$('.folioBar button').onclick=()=>exit()
album.oncancel=e=>{e.preventDefault();exit()}
$('.folioNav button').onclick=()=>move(-1)
$('.folioNav button:last-child').onclick=()=>move(1)
album.onkeydown=e=>{
 if(e.target.closest('#moreProject')&&e.key==='Enter')return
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
 if(total>1&&drag.id===e.pointerId)draw(Math.max(-.48,Math.min(.48,(drag.x-e.clientX)/(w*1.4))))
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


