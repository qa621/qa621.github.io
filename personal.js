const lcHome='https://leetcode.cn/u/stupefied-nobelwlw/'
const bioDefault={title:'Qiu',bio:'智能科学与技术专业大一学生。喜欢安静的像素世界，想做一个让人记住的小游戏。',tag:'智科大一生 · 游戏开发爱好者',now:'大一上 · C++ 基础与程序设计',goal:'Godot 场景与交互原型',url:lcHome,csdn:'https://blog.csdn.net/2601_97249039'}
const webUrl=s=>{try{const u=new URL(s);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password?u.href:''}catch{return ''}}
function outside(url,label){return '<a class="soft" target="_blank" rel="noopener noreferrer" href="'+esc(webUrl(url))+'">'+esc(label)+' ↗</a>'}
function bindSpine(el,i){
 const [color,x,y,width,height]=[['#27534d',124,1826,220,55],['#c95689',562,2029,128,49],['#218866',905,2029,130,49]][i]
 el.style.setProperty('--paper',color)
 const spine=el.querySelector('.spine')
 spine.innerHTML='<i></i>'
 spine.classList.add('printed')
 const s=29/height
 Object.assign(spine.firstChild.style,{backgroundSize:1176*s+'px '+2412*s+'px',backgroundPosition:-x*s+'px '+(-y*s)+'px',width:width*s+'px'})
}
;(()=>{
 const eyes=$('#eyes'),pupils=$('#pupils')
 let timer
 function look(x=0,y=0){
 clearTimeout(timer)
 pupils.style.transform='translate('+x+'px,'+y+'px)'
 if(x||y)timer=setTimeout(()=>look(),1800)
 }
 intro.addEventListener('pointermove',e=>{
 if(intro.classList.contains('on')||stage.classList.contains('mischief'))return
 const b=eyes.getBoundingClientRect(),dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2,r=Math.max(25,Math.hypot(dx,dy))
 look(dx/r*5,dy/r*2.5)
 })
 document.documentElement.addEventListener('pointerleave',()=>look())
 intro.addEventListener('close',()=>look())
 $('#kitten').addEventListener('click',()=>look(-5,1))
 $('#laptop').addEventListener('click',()=>look(5,-1))
})()
function friends(){return state.links.filter(x=>!x.profile&&x.title!==readerKey)}
function biography(){return {...bioDefault,...state.links.find(x=>x.profile)}}
async function saveCards(items,bio=biography()){
 try{
 await api('links',{links:[...state.links.filter(x=>x.title===readerKey),...items,{...bio,profile:true}]})
 render()
 }catch(e){alert(e.message)}
}
function editCard(i){
 const me=i===-1,record=me?biography():friends()[i]||{}
 const fields=me?{title:'昵称',avatar:'头像网址',tag:'签名',bio:'个人简介',now:'当前学习',goal:'下一步',github:'GitHub 主页',csdn:'CSDN 主页',url:'力扣主页'}:{url:'网站地址',title:'网站名称',avatar:'头像网址',bio:'个人简介',tag:'标签'}
 modal('<h2>'+(me?'编辑个人资料':'友链名片')+'</h2><form id="cardForm">'+Object.entries(fields).map(([key,label])=>'<label>'+label+'<input name="'+key+'" maxlength="500" value="'+esc(record[key]||'')+'"></label>'+(!me&&key==='url'?'<button type="button" class="soft" id="fetchInfo">读取网页信息</button><small> 会将公开网址发送给 Microlink</small>':'')).join('')+'<p role="status"></p><button class="primary">保存</button></form>')
 const f=$('#cardForm'),msg=f.querySelector('p'),field=k=>f.elements.namedItem(k)
 if(!me)$('#fetchInfo').onclick=async()=>{
 const url=webUrl(field('url').value)
 if(!url)return msg.textContent='请填写完整网址'
 msg.textContent='正在读取…'
 try{
 const r=await fetch('https://api.microlink.io/?url='+encodeURIComponent(url),{signal:AbortSignal.timeout(9000)})
 const {data}=await r.json()
 if(!r.ok||!data)throw Error()
 if(webUrl(field('url').value)!==url)return
 field('title').value=data.title||new URL(url).hostname
 field('bio').value=(data.description||'').slice(0,250)
 field('avatar').value=webUrl(data.logo?.url||data.image?.url)
 msg.textContent='请核对站点图标和简介后保存'
 }catch{msg.textContent='读取失败，请手动填写'}
 }
 f.onsubmit=e=>{
 e.preventDefault()
 const item=Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,v.trim()]))
 if(!item.title||item.title===readerKey||!webUrl(item.url)||['avatar','github','csdn'].some(k=>item[k]&&!webUrl(item[k])))return msg.textContent='请检查名称及网址，网址需包含 https:// 或 http://'
 const items=friends()
 if(me)return saveCards(items,{...record,...item})
 items[i]=item;saveCards(items)
 }
}
function rearrange(i,delta){
 const a=friends()
 if(!delta){if(!confirm('删除这张名片？'))return;a.splice(i,1)}
 else a.splice(i+delta,0,a.splice(i,1)[0])
 saveCards(a)
}
function personalize(){
 const b=biography(),admin=state.user?.admin,profile=$('.profile')
 profile.querySelector('h2').textContent=b.title
 profile.querySelector('small').textContent=b.tag
 const avatar=profile.querySelector('img')
 avatar.alt=b.title
 if(webUrl(b.avatar)){avatar.onerror=()=>{avatar.onerror=null;avatar.src='3.webp'};avatar.src=b.avatar}
 profile.querySelector('a[target]').href=webUrl(b.csdn)||bioDefault.csdn
 if(admin)profile.insertAdjacentHTML('beforeend','<button class="soft" onclick="editCard(-1)">✎ 编辑资料</button>')
 if(page==='5'){
 const list=friends()
 main.innerHTML='<section class="box"><div class="row"><h2>友情链接</h2>'+(admin?'<button class="soft" onclick="editCard('+list.length+')">＋ 添加友链</button>':'')+'</div><div class="people">'+list.map((x,i)=>'<section><a target="_blank" rel="noopener noreferrer" href="'+esc(webUrl(x.url))+'"><img referrerpolicy="no-referrer" src="'+esc(webUrl(x.avatar)||'3.webp')+'" alt=""><span><b>'+esc(x.title)+' ↗</b><p>'+esc(x.bio||new URL(webUrl(x.url)||lcHome).hostname)+'</p><small>'+esc(x.tag||'')+'</small></span></a>'+(admin?'<button onclick="editCard('+i+')">编辑</button>'+(i?'<button onclick="rearrange('+i+',-1)">前移</button>':'')+'<button onclick="rearrange('+i+',0)">删除</button>':'')+'</section>').join('')+'</div>'+(!list.length?'<p>暂无友链</p>':'')+'</section>'
 main.querySelectorAll('img').forEach(img=>img.onerror=()=>{img.onerror=null;img.src='3.webp'})
 }
 if(page==='6'){
 main.innerHTML='<section class="box"><h2>你好，我是 '+esc(b.title)+'</h2>'+esc(b.bio)+'<p>'+esc(b.now)+'</p><p>下一步 · '+esc(b.goal)+'</p><div class="row flow">'+(b.github?outside(b.github,'GitHub'):'')+outside(b.csdn||bioDefault.csdn,'CSDN')+(publicSite?'':'<button class="soft" onclick="syncFeed()">同步 CSDN 文章</button>')+'</div></section><section class="box"><div class="row flow"><h2>算法足迹</h2>'+outside(b.url,'力扣主页')+'</div><div id="calendar">读取提交记录…</div></section>'
 }
 if($('.library'))$('.library').insertAdjacentHTML('beforeend','<div class="lcTools row flow">'+outside('https://leetcode.cn/problemset/','力扣刷题')+outside(b.url,'个人主页')+'<small id="lcToday"></small></div>')
 const target=$('#calendar')||$('#lcToday')
 if(target)loadCalendar(target,b.url)
}
async function loadCalendar(el,url){
 if(webUrl(url)!==lcHome){el.textContent='当前主页尚未配置数据同步';return}
 try{
 const r=await fetch('leetcode.json',{cache:'no-cache'})
 const d=await r.json()
 if(!d||d.slug!=='stupefied-nobelwlw')throw Error()
 localStorage.lcSnapshot=JSON.stringify(d)
 paintCalendar(el,d)
 }catch{
 if(ls.lcSnapshot)paintCalendar(el,JSON.parse(ls.lcSnapshot))
 else el.textContent='暂时无法读取力扣数据'
 }
}
function paintCalendar(el,d){
 const day=86400000,today=Math.floor((Date.now()+28800000)/day),counts={}
 for(const [ts,n] of Object.entries(d.days))counts[Math.floor((Number(ts)*1000+28800000)/day)]=Number(n)
 const stamp=new Date(d.updated).toLocaleString('zh-CN')
 if(el.id==='lcToday'){
 el.textContent='今日提交 '+(counts[today]||0)+' 次 · '+stamp
 return
 }
 const labels={EASY:'简单',MEDIUM:'中等',HARD:'困难'}
 let cells='',sum=d.accepted.reduce((s,x)=>s+x.count,0)
 for(let i=today-364;i<=today;i++){
 const date=new Date(i*day),n=counts[i]||0
 cells+='<i style="'+(i===today-364?'grid-row:'+(date.getUTCDay()+1)+';':'')+'background:color-mix(in srgb,var(--accent) '+[0,30,55,80,100][Math.min(n,4)]+'%, var(--tint))" title="'+date.toISOString().slice(0,10)+' · '+n+' 次提交"></i>'
 }
 el.innerHTML='<div class="row flow"><b>已解 '+sum+' 道</b><span>活跃 '+d.active+' 天</span><span>连续 '+d.streak+' 天</span></div><div class="heat">'+cells+'</div><small>近 365 天 · 颜色越深提交越多</small><p>'+d.accepted.map(x=>labels[x.difficulty]+' '+x.count).join('　')+'</p>'+d.recent.map(x=>outside('https://leetcode.cn/problems/'+x.question.titleSlug+'/',x.question.translatedTitle)).join(' ')+'<p><small>更新于 '+stamp+'</small></p>'
 el.querySelector('.heat').scrollLeft=10000
}
