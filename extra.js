const publicSite=!['127.0.0.1','localhost'].includes(location.hostname)
let state={},reply=null
const home='https://blog.csdn.net/2601_97249039/article/details/'
let feed=JSON.parse(ls.feed||'null')||[{id:'172503269',title:'bonfire骑士 · 阅读我的 CSDN 原文'}]
function feedResults(q=''){return feed.filter(x=>/^[0-9]+$/.test(x.id)&&('csdn bonfire骑士 '+x.title).toLowerCase().includes(q.toLowerCase())).map(x=>'<a class="result" target="_blank" rel="noopener" href="'+home+x.id+'">'+esc(x.title)+' ↗</a>').join('')}
async function syncFeed(){
let msg=$('#status');msg.textContent='读取中…'
try{
let r=await fetch('/rss'),s=await r.text()
if(!r.ok)throw Error(s)
let xml=new DOMParser().parseFromString(s,'text/xml')
let items=[...xml.querySelectorAll('item')].map(i=>({title:i.querySelector('title')?.textContent,id:i.querySelector('link')?.textContent.trim().split(home)[1]?.match(/^\d+/)?.[0]})).filter(x=>x.id&&x.title)
if(!items.length)throw Error('未读取到公开订阅')
feed=[...new Map([...feed,...items].map(x=>[x.id,x])).values()].reverse();ls.feed=JSON.stringify(feed);render();$('#status').textContent='已更新本机缓存'
}catch(e){msg.textContent='同步失败，保留原文链接 · '+e.message}}
async function api(op,params={}){
if(cloud)return cloudApi(op,params)
if(publicSite){state={user:null,comments:[],links:[]};return}
let r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...params})})
let x=await r.json()
if(x.error){if($('#error'))$('#error').textContent=x.error;else alert(x.error);throw Error(x.error)}
state=x;if(x.posts)posts=x.posts
}
function account(){
if(cloud&&!state.user)return githubLogin()
if(state.user)return modal('<h2>'+esc(state.user.name)+'</h2><p>'+(state.user.admin?'站长 · 可以管理文章和评论':'读者 · 可以参与讨论')+'</p><button class="primary" onclick="auth(this)" value="logout">退出登录</button>')
modal('<h2>小站通行证</h2><p>'+(state.first?'本机首个注册账号将成为站长，请先注册。':'使用本站账号参与讨论')+'</p><input id="nick" placeholder="用户名（2–24 字）"><input id="pass" type="password" placeholder="密码（至少 8 位）"><p id="error"></p><div class="row"><button class="primary" value="login" onclick="auth(this)">登录</button><button class="soft" value="register" onclick="auth(this)">注册</button></div>')}
async function auth(btn){try{await api(btn.value,{name:$('#nick')?.value.trim(),password:$('#pass')?.value});if(!state.user)location.hash='0';render()}catch{}}
function discussion(id){
let items=state.comments.filter(c=>c.post===id),u=state.user
reply=null
main.insertAdjacentHTML('beforeend','<section class="box" id="thread"><h3>评论 · '+items.filter(c=>c.body).length+'</h3>'+(u?'<textarea id="say" maxlength="1000" placeholder="写下你的想法…"></textarea><div class="row"><button class="primary" onclick="talk()">发表评论</button><button id="cancel" hidden onclick="targetReply(null)">取消回复</button></div>':'<button class="soft" onclick="account()">登录后评论</button>')+items.sort((a,b)=>Number(!!b.pin)-Number(!!a.pin)||b.time-a.time).map(c=>{
let parent=items.find(x=>x.id===c.parent)
let act=(op,label)=>'<button data-id="'+c.id+'" data-op="'+op+'">'+label+'</button>'
return !c.body?'':'<div class="result"><strong>'+esc(c.name)+'</strong> '+(c.admin?'站长 ':'')+(c.pin?' · 置顶':'')+' <small>'+new Date(c.time).toLocaleString()+'</small><p>'+(parent?'回复 @'+esc(parent.name)+' · ':'')+esc(c.body)+'</p><div class="row flow">'+act('like',(c.likes.includes(u?.name)?'♥ ':'♡ ')+c.likes.length)+(u?act('reply','回复'):'')+(u?.admin?act('pin',c.pin?'取消置顶':'置顶'):'')+(u?.admin||(cloud?u?.id===c.author:u?.name===c.name)?act('delete','删除'):'')+'</div></div>'
}).join('')+'</section>')
$('#thread').onclick=async e=>{let {op,id}=e.target.dataset;if(!op)return;if(!u)return account();if(op==='reply')return targetReply(id);if(op==='delete'&&!confirm('删除这条评论？'))return;let draft=$('#say').value,last=reply;await api(op,{id});render();$('#say').value=draft;if(last)targetReply(last)}
}
function targetReply(id){reply=id;$('#cancel').hidden=!id;$('#say').placeholder=id?'回复 @'+state.comments.find(c=>c.id===id).name:'写下你的想法…';$('#say').focus()}
async function talk(){await api('comment',{post:page==='board'?-1:Number(page.slice(1)),body:$('#say').value,parent:reply});render();$('#thread').scrollIntoView({block:'center'})}
function enhance(){
if(page==='2'&&!filter)library()
if(cloud&&!state.offline){
 if(page==='board'){main.innerHTML='<div class="box"><h2>留言板</h2>欢迎留下你的想法或游戏灵感。</div>';discussion(-1)}
 else if(page==='0'||page==='6') $('aside').insertAdjacentHTML('beforeend','<a class="box row" href="#board">留言板 ↗</a>')
}
let admin=state.user?.admin
$('#account').textContent=state.user?.name||'登录'
$('.tools a').hidden=!admin
if(!admin){
if(page==='4')$('main .box').remove()
if(page==='5')main.querySelectorAll('input,button').forEach(e=>e.remove())
if($('article'))$('article .row').querySelectorAll('button').forEach(e=>e.remove())
}
if((!publicSite||cloud&&!state.offline)&&$('article'))discussion(Number(page.slice(1)))
$('aside').insertAdjacentHTML('beforeend','<div class="box"><h3>CSDN · bonfire骑士</h3>'+feedResults()+'<button class="soft" onclick="syncFeed()">同步文章</button><small id="status"></small></div>')
if(publicSite){
 $('#account').hidden=!cloud
 document.querySelectorAll('[onclick="syncFeed()"]').forEach(el=>el.remove())

}
cloudControls();studioControls();personalize()
if($('.tabs')&&page==='0')$('.tabs').insertAdjacentHTML('beforeend','<button id="shuffle" onclick="randomPost()" aria-label="随机阅读">'+icon('shuffle')+'</button>')
main.querySelectorAll('.chip').forEach(el=>el.onclick=e=>{e.preventDefault();searchBox();let input=$('dialog input');input.value=el.textContent.slice(2);results(input.value)})
}
function randomPost(){if(posts.length)location.hash='p'+posts[Math.floor(Math.random()*posts.length)].id}
const hero=$('.hero')
hero.insertAdjacentHTML('beforeend','<div class="spots">'+[['照片 · 关于我',9,27,6],['玩偶 · 随机阅读',44,55,-1],['窗户 · 切换主题',64,21,-2],['电脑 · 博客',69,73,1],['书本 · 学习空间',56,46,2]].map(([title,x,y,i])=>'<button class="spot" aria-label="'+title+'" style="left:'+x+'%;top:'+y+'%" onclick="'+(i===-1?'randomPost()':i===-2?'theme()':'location.hash='+i)+'"><span>'+title+'</span></button>').join('')+'</div>')
const motion=matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)')
document.addEventListener('pointermove',e=>{
if(!motion.matches)return
let card=e.target.closest('.post,.profile,.hero')
if(!card)return
let r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5
if(card===hero)return
else card.style.transform='perspective(950px) translateY(-4px) rotateX('+(-5*y)+'deg) rotateY('+4*x+'deg)'
})
document.addEventListener('pointerout',e=>{let c=e.target.closest('.post,.profile,.hero');if(c&&!c.contains(e.relatedTarget))c.removeAttribute('style')})
document.addEventListener('keydown',e=>{if(e.key==='/'&&!dlg.open&&!e.target.closest('input,textarea,[contenteditable]')){e.preventDefault();searchBox()}})
theme(false);document.addEventListener('DOMContentLoaded',()=>api('state').then(render).catch(()=>main.textContent='请启动本地服务后刷新'))

window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})

// Opening scene
if(publicSite)$('footer').textContent='© Qiu · 四季小站'
const intro=document.createElement('dialog')
intro.id='intro'
document.body.append(intro)
const strokes=[
'M7 63Q33 8 43 8Q47 13 11 55Q49 29 35 51Q28 63 56 48',
'M55 48C86 29 53 39 53 54Q53 65 82 44',
'M82 44Q115 0 100 6Q83 12 73 53Q73 66 102 44',
'M102 44Q135 0 120 6Q103 12 93 53Q93 66 122 44',
'M133 43C120 38 106 65 122 58Q149 38 128 41Q129 53 150 44',
'M150 44Q135 75 163 45Q149 75 182 42Q177 54 196 44',
'M208 43C195 38 181 65 197 58Q224 38 203 41Q204 53 225 44',
'M218 59L231 39Q223 50 244 43L258 42',
'M258 42Q289 0 275 6Q259 12 249 53Q249 66 279 44',
'M291 44C279 35 256 72 280 55Q298 39 315 6Q280 59 291 58L329 45']
intro.innerHTML=`<div class="bootbar"><button id="sound"></button><button id="skip">跳过开场</button></div>
<div class="boot"><button id="laptop" aria-label="点击电脑开机">
<svg viewBox="0 0 380 240" fill="none" stroke="#4d494e" stroke-width="2" stroke-linejoin="round">
<defs><radialGradient id="cast"><stop stop-color="#544337" stop-opacity=".36"/><stop offset=".74" stop-color="#75624d" stop-opacity=".17"/><stop offset="1" stop-color="#75624d" stop-opacity="0"/></radialGradient></defs><g stroke="none"><ellipse cx="196" cy="216" rx="185" ry="21" fill="url(#cast)"/><ellipse cx="190" cy="218" rx="151" ry="5" fill="#4a3d37" opacity=".34" style="filter:blur(2.6px)"/></g>
<path d="M68 168L60 36Q59 25 72 24L305 23Q320 22 319 37L311 168Z" fill="#b5aba6"/>
<path d="M71 169L63 34Q63 21 75 21L303 20Q315 20 315 32L308 169Z" fill="#e1d7cb"/>
<path id="glass" d="M82 155L76 36L303 35L297 154Z"/>
<path d="M78 38L170 37L103 154H83Z M180 37L201 37L135 154H113Z" stroke="none" fill="#fff" opacity=".09"/>
<circle cx="190" cy="28" r="1.4"/><path d="M68 168L311 167L346 208Q346 218 335 218L44 219Q31 219 33 209Z" fill="#a49b97"/>
<path d="M68 167L311 166L346 208L33 210Z" fill="#e6dcd0"/>
<path d="M93 165H140M240 165H287" stroke-width="5"/>
<g fill="#b5aeab" stroke-width="1">${Array.from({length:4},(_,j)=>Array.from({length:13},(_,i)=>'<rect x="'+(79-5*j+i*(17+j*.8))+'" y="'+(171+6*j)+'" width="'+(15+j*.8)+'" height="4.6" rx="1"/>').join('')).join('')}</g>
<path d="M157 197H221L225 206H153Z" stroke-width="1"/><path d="M54 214h12m4 0h4" stroke="#657463"/>
<g id="cursor" stroke="#506c5d" stroke-width="3"><path d="M174 86l9 8-9 8m14 0h16"/></g></svg></button>
<svg id="hello" viewBox="0 0 340 76" aria-label="helloworld">${strokes.map(d=>'<path d="'+d+'"/>').join('')}</svg>
<button id="enter" disabled>进入小站　→</button></div>`
let audioCtx,run=0
function keySound(){
 if(ls.quiet==='1'||!audioCtx)return
 const a=audioCtx,b=a.createBuffer(1,Math.floor(a.sampleRate*.065),a.sampleRate),v=b.getChannelData(0)
 for(let i=0;i<v.length;i++){let t=i/a.sampleRate;v[i]=(.28*(Math.random()-.5)+.13*Math.sin(3100*t))*Math.exp(-85*t)}
 const src=a.createBufferSource();src.buffer=b;src.playbackRate.value=.85+Math.random()*.3;src.connect(a.destination);src.start()
}
function soundLabel(){$('#sound').innerHTML=icon(ls.quiet==='1'?'volume-x':'volume-2');$('#sound').ariaLabel=ls.quiet==='1'?'开启音效':'静音';paint()}
$('#sound').onclick=()=>{ls.quiet=ls.quiet==='1'?'0':'1';soundLabel()}
function openScene(){
 intro.className='';$('#enter').disabled=true;$('#laptop').disabled=false
 intro.querySelectorAll('path.ink').forEach(p=>p.classList.remove('ink'))
 soundLabel();intro.showModal();$('#laptop').focus()
}
function leave(){run++;sessionStorage.entered='1';intro.close();location.hash='portal';document.body.animate([{opacity:.1},{opacity:1}],motion.matches?550:0)}
$('#skip').onclick=$('#enter').onclick=leave
intro.oncancel=e=>{e.preventDefault();leave()}
$('#laptop').onclick=async()=>{
 const seq=++run,delay=n=>new Promise(r=>setTimeout(r,n))
 $('#laptop').disabled=true;intro.className='on'
 try{audioCtx??=new AudioContext();audioCtx.resume()}catch{}
 await delay(500)
 for(let p of intro.querySelectorAll('#hello path')){
 if(seq!==run)return
 p.classList.add('ink');keySound();await delay(130+Math.random()*90)
 }
 if(seq!==run)return
 $('#enter').disabled=false;$('#enter').focus()
}
$('footer').insertAdjacentHTML('beforeend','<button class="replay" onclick="openScene()">重播开场</button>')
if((location.search==='?intro'||!sessionStorage.entered)&&['','#0'].includes(location.hash))openScene()


const samples=[
['高等数学','导数是函数在一点附近的变化率。试着从差商推导 x² 的导数 2x。'],
['线性代数','矩阵的每一列表示一个基向量在线性变换下的像。用单位正方形画出变换结果。'],
['数据结构','栈是后进先出，队列是先进先出。用两个栈实现队列时，仅当输出栈为空时才倒入元素。'],
['算法设计','二分查找每次排除一半候选项。先写清搜索区间是闭区间还是半开区间。'],
['机器学习','训练集用于拟合参数，验证集用于选择模型，测试集留到最后评估。'],
['游戏设计','先做一个只有移动与交互的房间，观察玩家能否不看文字提示找到出口。'],
['计算机图形学','一个顶点依次经过模型、观察、投影变换，再经过透视除法映射到屏幕。'],
['离散数学','用顶点表示车站，边表示线路。无权图中可以用广度优先搜索找最少换乘路径。'],
['操作系统','进程拥有独立地址空间，同一进程的线程共享地址空间。'],
['计算机网络','DNS 将域名解析为地址。浏览器可据此连接服务器并发出请求。'],
['数据库','主键唯一标识一行，外键用于维护表之间的引用关系。'],
['概率论','条件概率 P(A|B) 等于 P(A∩B) 除以 P(B)，前提是 P(B)>0。'],
['像素美术','用四种明度画一棵树。先观察剪影，再添加受光面与阴影。'],
['编译原理','词法分析生成记号，语法分析按文法把记号组织为语法树。'],
['数字电路','半加器用异或得到和，用与运算得到进位。'],
['关卡设计','在安全区域引入机制，再让玩家在变化的约束下练习。']
].map(([title,body])=>({title,body}))
function library(){
 const books=recent.concat(posts.filter(p=>p.k===3),samples)
 main.insertAdjacentHTML('afterbegin','<section class="box library"><div class="row flow"><h2 style="margin:0 auto 0 0">学习书架</h2>'+readerLink()+'</div>'+readingCard()+'<input id="findBook" placeholder="搜索资料和示例卡片"><div id="rail"><div id="shelf"></div></div><small>滚轮横移 · 点击阅读 · 触屏轻点两次</small></section>')
 const rail=$('#rail'),shelf=$('#shelf')
 let selected=null,frame,items=[],manual=false
 function animate(){
 let moving=false,pad=84
 for(const el of items){
 let target=el===selected?1:0
 el.t+=(target-el.t)*.17
 if(Math.abs(target-el.t)<.001)el.t=target;else moving=true
 let w=36+156*el.t
 pad-=78*el.t
 el.style.width=w+'px'
 el.style.setProperty('--turn',Math.acos(w/192)+'rad')
 el.style.setProperty('--alpha',Math.min(1,el.t*5))
 }
 shelf.style.paddingInline=Math.max(0,pad)+'px'
 if(selected&&!manual){
 let r=selected.getBoundingClientRect(),b=rail.getBoundingClientRect()
 if(r.right>b.right)rail.scrollLeft+=Math.ceil(r.right-b.right)
 else if(r.left<b.left)rail.scrollLeft-=Math.ceil(b.left-r.left)
 }
 frame=moving?requestAnimationFrame(animate):0
 }
 function select(el){
 if(el===selected)return
 selected?.classList.remove('expanded');selected=el;manual=false
 el?.classList.add('expanded')
 if(!frame)frame=requestAnimationFrame(animate)
 }
 function fill(q){
 select(null);shelf.replaceChildren();items=[]
 books.forEach((p,i)=>{
 if(!(p.title+plain(p.body)).toLowerCase().includes(q.toLowerCase()))return
 let el=document.createElement('button'),num=String(i+1).padStart(2,'0')
 el.t=0;el.className='book';el.ariaLabel=p.title
 el.style.setProperty('--paper',['#446279','#a66550','#567667','#645a78','#814450','#40696d','#97734b'][i%7])
 el.innerHTML='<span class="spine">'+esc(p.title)+'</span><span class="cover">'+jacket(p,i,num)+'</span>'
 if(p.pos)bindSpine(el,i)
 el.onpointerenter=e=>{if(e.pointerType==='mouse'&&!manual)select(el)}
 el.onpointermove=e=>{if(e.pointerType==='mouse'&&manual&&e.movementX){manual=false;select(el)}}
 el.onpointerleave=e=>{if(e.pointerType==='mouse'&&el===selected&&!manual)select(null)}
 el.onfocus=()=>{if(el.matches(':focus-visible'))select(el)}
 el.onblur=()=>{if(selected===el)select(null)}
 el.onclick=e=>{if(e.pointerType==='touch'&&selected!==el){select(el);return}
 bookInfo(p,el)}
 shelf.append(el);items.push(el)
 })
 if(!items.length)shelf.textContent='没有匹配的资料'
 }
 rail.addEventListener('wheel',e=>{
 if(e.ctrlKey)return
 let d=(Math.abs(e.deltaY)>Math.abs(e.deltaX)?e.deltaY:e.deltaX)*(e.deltaMode?30:1)
 if(d>0?rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-1:rail.scrollLeft<=0)return
 e.preventDefault();select(null);manual=true;rail.scrollLeft+=d
 },{passive:false})
 rail.onpointerleave=e=>{if(e.pointerType==='mouse'){manual=false;select(null)}}
 rail.onclick=e=>{if(!e.target.closest('.book'))select(null)}
 $('#findBook').oninput=e=>fill(e.target.value.trim());fill('')
}




// The vase pivots about its bottom left corner. The cat reaches away from the laptop.
const stage=document.createElement('div')
stage.id='desktop'
$('#laptop').before(stage)
stage.append($('#laptop'))
let flowers=''
for(let i=0;i<13;i++){
 const x=110+52*Math.sin(i*2.4),y=26+(i*37)%83
 flowers+='<path stroke="#749058" stroke-width="2" fill="none" d="M'+(105+i)+' 195 Q110 110 '+x+' '+y+'"/>'
 for(let j=0;j<14;j++)flowers+='<circle fill="'+['#edb740','#fadb72','#e4ac41'][j%3]+'" cx="'+(x+Math.cos(j*2.4)*j)+'" cy="'+(y+Math.sin(j*2.4)*j*.83)+'" r="3"/>'
}
stage.insertAdjacentHTML('beforeend',`<button id="kitten" aria-label="逗逗小黑猫"><svg viewBox="0 0 320 240" overflow="visible">
<defs><filter id="fur" x="-20%" y="-25%" width="140%" height="150%"><feTurbulence type="fractalNoise" baseFrequency=".38" numOctaves="3" result="f"/><feDisplacementMap in="SourceGraphic" in2="f" scale="4"/></filter>
<linearGradient id="crystal"><stop stop-color="#86bad2" stop-opacity=".6"/><stop offset=".3" stop-color="white" stop-opacity=".6"/><stop offset="1" stop-color="#81b9c9" stop-opacity=".45"/></linearGradient></defs>
<ellipse cx="212" cy="215" rx="95" ry="6" fill="#ded9cd"/>
<ellipse id="pool" cx="71" cy="217" rx="68" ry="8" fill="#bddde2"/>
<g id="vase"><g id="bouquet">${flowers}</g>
<g id="bottle" stroke="#84afc3" stroke-width="2"><path d="M96 139L88 202Q87 217 110 215Q136 217 132 201L124 139Z" fill="url(#crystal)"/><ellipse cx="110" cy="139" rx="14" ry="4" fill="none"/><path d="M93 171Q110 177 127 171L131 203Q130 218 110 214Q86 215 89 201Z" fill="#a2d9e1" opacity=".44"/><path d="M99 149L94 191" stroke="white"/></g></g>
<g id="pieces">${Array.from({length:14},(_,i)=>'<path style="--x:'+(i*9-57)+'px;--r:'+i*71+'deg" d="M0 0L13 -7L10 3Z" fill="#c6e3e8" stroke="#80afbf"/>').join('')}</g>
<g fill="#252328" filter="url(#fur)">
<path id="tail" d="M239 201Q304 231 302 178Q300 146 281 160" stroke="#252328" fill="none" stroke-width="14" stroke-linecap="round"/>
<g id="catbody"><path d="M177 144Q177 111 218 128Q249 134 265 180Q278 216 241 214H187Q169 209 177 144"/>
<ellipse cx="239" cy="190" rx="29" ry="25"/><path d="M198 178L197 208Q183 217 212 215L217 179"/>
<g id="face"><path d="M157 110L154 79L179 96Q195 91 207 95L230 78L225 112Q238 149 195 151Q143 150 157 110"/>
<g id="eyes" fill="#f1e9bf"><path id="eyeShape" d="M161 117Q173 113 180 128Q164 131 161 117M194 128Q204 111 216 116Q212 130 194 128"/><clipPath id="sockets"><use href="#eyeShape"/></clipPath><g clip-path="url(#sockets)"><path id="pupils" stroke="#222" stroke-width="4" d="M169 109L171 135M205 109L204 135"/></g></g>
<path stroke="#c5b8a4" fill="none" d="M182 135l4 2 4-2M172 134l-30 -4m30 9-28 7m57-12 37-6m-37 11 36 5"/>
<path id="tongue" fill="#dc988e" d="M179 144q3 19 11 0"/></g>
<path id="paw" d="M200 173Q174 191 179 153" stroke="#29272c" stroke-width="16" stroke-linecap="round" fill="none"/>
<path d="M221 205Q209 181 235 171M210 211l1-17" stroke="#645959" stroke-width="1.5" fill="none"/></g></g></svg></button>`)
let catTimer=[]
function resetCat(){catTimer.forEach(clearTimeout);catTimer=[];stage.className=''}
intro.addEventListener('close',resetCat)
function chirp(freq,end,duration,volume){
 if(ls.quiet==='1'||!audioCtx)return
 let a=audioCtx,t=a.currentTime,o=a.createOscillator(),g=a.createGain()
 o.type='triangle';o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end,t+duration)
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+duration)
 o.connect(g).connect(a.destination);o.start();o.stop(t+duration)
}
$('#kitten').onclick=()=>{
 if(stage.className)return
 stage.className='mischief'
 try{audioCtx??=new AudioContext();audioCtx.resume()}catch{}
 chirp(620,920,.36,.055)
 for(const [ms,fn] of [[940,()=>chirp(1760,1670,.3,.038)],[2250,()=>{
 stage.classList.add('broken')
 for(let n=0;n<10;n++)catTimer.push(setTimeout(()=>chirp(900+Math.random()*2900,760+Math.random()*1900,.24,.035),n*32))
 }],[2510,()=>chirp(1190,490,.45,.07)],[3600,()=>stage.classList.remove('mischief')]])catTimer.push(setTimeout(fn,ms))
}


const readerKey='微信读书个人主页'
function readerLink(){
 const link=state.links.find(l=>l.title===readerKey)||{url:'https://weread.qq.com/web/redirect?schemeName=profile&uId=545705937&wfrom=appProfileShare'}
 return '<div class="row flow reader"><button id="showQR" class="soft" onclick="showReaderCode()">微信读书二维码</button>'+(link?'<a class="soft" target="_blank" rel="noopener" href="'+esc(link.url)+'">微信读书主页 ↗</a>':'')+(state.user?.admin?'<button class="soft" onclick="editReader()">'+(link?'修改':'绑定微信读书主页')+'</button>':'')+'</div>'
}
function editReader(){
 modal('<h2>微信读书个人主页</h2><p>粘贴微信读书的公开个人主页分享链接，保存后访客也可以访问。清空保存可恢复二维码中的主页。</p><input id="readerUrl" type="url" placeholder="https://weread.qq.com/…"><button class="primary" onclick="saveReader()">保存</button>')
 $('#readerUrl').value=state.links.find(l=>l.title===readerKey)?.url||''
}
async function saveReader(){
 const url=$('#readerUrl').value.trim()
 if(url&&!/^https:\/\/(?:[a-z0-9-]+\.)*weread\.qq\.com\//i.test(url))return alert('请使用微信读书 HTTPS 分享链接')
 const links=state.links.filter(x=>x.title!==readerKey)
 if(url)links.push({title:readerKey,url})
 await api('links',{links});render()
}
function jacket(p,i,num){
 if(p.pos)return '<span class="wrpic" style="--pos:'+p.pos+'%"></span>'
 let art=''
 for(let j=0;j<17;j++){
 let n=j*4
 art+=[
 '<path d="M'+n+' 114L'+(78+n)+' 6l36 51-36 53Z"/>',
 '<path d="M-5 '+(76+n)+' Q60 '+(-80+n)+' 102 60T202 '+(50-n)+'"/>',
 '<rect x="'+(25+n*.8)+'" y="'+(5+n*.4)+'" width="'+(98-n)+'" height="'+(98-n)+'" transform="rotate('+j*4+' 84 55)"/>',
 '<circle cx="'+(44+n*1.45)+'" cy="54" r="'+(10+j*2.4)+'"/>',
 '<ellipse cx="88" cy="54" rx="76" ry="19" transform="rotate('+j*11+' 88 54)"/>'
 ][i%5]
 }
 return '<small>QIU　/　'+num+'</small><b>'+esc(p.title)+'</b><svg viewBox="0 0 176 110" fill="none" stroke="currentColor" stroke-width="1.1">'+art+'</svg><small>'+(p.id==null?'示例卡片':'个人学习资料')+'</small>'
}
function bookInfo(p,el){
 const key='star:'+ (p.id??p.title)
 modal('<div class="bookinfo"><div class="cover" style="--paper:'+el.style.getPropertyValue('--paper')+'">'+el.querySelector('.cover').innerHTML+'</div><div><small>'+(p.pos?'微信读书 · 最近精读':p.id==null?'示例卡片 · 知识速览':'Qiu · '+esc(p.date))+'</small><h2>'+esc(p.title)+'</h2><strong>内容简介</strong><p>'+esc(plain(p.body).slice(0,180))+'</p><div class="row flow">'+(p.id==null?'':'<a class="primary" onclick="dlg.close()" href="#p'+p.id+'">阅读全文</a>')+'<button class="soft" id="star"></button></div>'+readerLink()+'</div></div>')
 const star=$('#star'),label=()=>star.textContent=ls[key]?'已收藏 · 取消':'收藏到本机'
 star.onclick=()=>{if(ls[key])ls.removeItem(key);else ls[key]='1';label()};label()
}


const recent=[
 {title:'生活蒙太奇',body:'把平凡日常拆成一幅幅画面，从树影、光线和人的动作里，寻找生活中的小故事。',pos:12.55},
 {title:'金爱烂：第一人称叙事的世界…',body:'从第一人称叙事出发，思考故事中的“我”能看见什么，又会遗漏什么。',pos:49.89},
 {title:'崔恩荣：「杀死自己」后…',body:'关于自我与写作的阅读线索。可以留意标题中的“礼物”如何与告别旧我形成对照。',pos:87.34}
]
function readingCard(){return '<div class="wrdata"><span class="wrface"></span><span><strong>球</strong> · infp<br>微信读书快照</span><span>读完 6 本　获赞 13 次<br>阅读 25 小时　想法 27 个</span></div>'}




function showReaderCode(){
 modal('<h2>球 · 微信读书</h2><div id="qrCard" role="img" aria-label="微信读书分享二维码"></div><p style="text-align:center">用微信扫一扫</p>')
}


const seasons=['春','夏','秋','冬'],seasonIcons=['sprout','sun','leaf','snowflake']
const monthSeason=()=>Math.floor(((new Date().getMonth()+10)%12)/3)
function chooseSeason(n){
 ls.season=n
 dlg.close()
 seasonView()
}
function seasonMenu(){
 modal('<h2>四季与昼夜</h2><div class="row flow">'+[-1,0,1,2,3].map(i=>'<button class="'+(String(i)===(ls.season??'-1')?'primary':'soft')+'" onclick="chooseSeason('+i+')">'+icon(seasonIcons[i]||'calendar-days')+(seasons[i]||'自动')+'</button>').join('')+'</div><p>自动模式按本地月份换季，3 月入春，6 月入夏，9 月入秋，12 月入冬。</p><label><input style="width:auto" type="checkbox" '+(ls.noWeather==='1'?'':'checked')+' onchange="ls.noWeather=this.checked?0:1;seasonView()"> 显示窗外动态</label>')
}
function seasonView(){
 const i=['0','1','2','3'].includes(ls.season)?Number(ls.season):monthSeason()
 document.body.dataset.season=i
 document.body.classList.toggle('still',ls.noWeather==='1')
 $('#season').innerHTML=icon(seasonIcons[i])+seasons[i]
 $('#season').title=seasons[i]+'季 · 切换季节'
 $('#seasonText').textContent=['SPRING','SUMMER','AUTUMN','WINTER'][i]
 $('#weather').innerHTML=Array.from({length:i===3?48:22},(_,j)=>'<i style="left:'+((j*37)%99)+'%;animation-delay:-'+(j*.79)+'s;animation-duration:'+(5+j%8)+'s"></i>').join('')
 paint()
}
$('#mode').insertAdjacentHTML('beforebegin','<button id="season" aria-label="切换季节" onclick="seasonMenu()"></button>')
$('.hero h1').insertAdjacentHTML('beforebegin','<div id="seasonText"></div>')
$('.spots').insertAdjacentHTML('beforeend','<div id="weather" aria-hidden="true"></div>')
$('.spot:nth-child(2)').ariaLabel='玩偶 · 随机阅读'
seasonView()
window.addEventListener('pageshow',seasonView)

setInterval(()=>{if((!ls.season||ls.season==='-1')&&Number(document.body.dataset.season)!==monthSeason())seasonView()},60000)
