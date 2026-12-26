const originals='春日骑行 树下小憩 夏日喷泉 街头乐队 湖畔散步 银杏咖啡馆 圣诞窗灯 巴黎雪景 城市夜路 烟花音乐节 万家灯火'.split(' ').map((title,id)=>({title,id,season:[0,0,1,1,1,2,3,3,4,4,4][id]}))
const seedProject={id:'site',title:'四季小站',url:'https://github.com/qa621/qa621.github.io',bio:'一间会随季节换景的书房，收藏我的学习笔记和游戏创作。',tech:'JavaScript · Supabase',status:'开发中',image:'room.webp',demo:'https://qa621.github.io/'}
function folioItems(project){return biography()[project?'projects':'artwork']||(project?[seedProject]:originals)}
function imageFor(item,size=320){return (size===320&&item.preview)||item.image||'art/'+item.id+'-'+size+'.webp'}
function projectDetail(x){
 modal('<h2>'+esc(x.title)+'</h2><img class="proof" src="'+esc(imageFor(x,960))+'"><p>'+esc(x.bio||'')+'</p><p>'+esc([x.tech,x.status].filter(Boolean).join(' · '))+'</p><div class="row flow">'+outside(x.url,'GitHub 仓库')+(x.demo?outside(x.demo,'在线体验'):'')+'</div>')
}
function hub(){
 window.hubReady=true
 if(page==='6'&&sessionStorage.showHeat){delete sessionStorage.showHeat;requestAnimationFrame(()=>$('#calendar')?.parentElement.scrollIntoView({block:'center'}))}
 document.body.dataset.view=page
 const admin=state.user?.admin,b=biography(),work=folioItems(true).find(x=>!x.hidden)
 const manage=p=>admin?'<button class="manage" onclick="manageAlbum('+p+')">管理'+(p?'项目':'插画')+'</button>':''
 const project=work?'<button class="projectTile" onclick="showAlbum(true,this.querySelector(&quot;img&quot;))"><img src="'+esc(imageFor(work))+'"><strong>我的项目　↗</strong><span>'+esc(work.title)+'</span></button>':'<p>项目筹备中</p>'
 const card=$('#artCard')
 card.querySelectorAll('.projectTile,.manage,p').forEach(x=>x.remove())
 card.insertAdjacentHTML('beforeend',manage(false)+project+manage(true))
 if(page==='portal'){
 const github=webUrl(b.github)||'https://github.com/qa621'
 main.innerHTML='<div class="landing">'+
 '<section class="directory"><small>QIU　/　四季小站</small><a href="#0"><h2>我的主页 ↗</h2></a>'+[1,2,3,4].map(i=>'<a href="#'+i+'">'+icon(icons[i])+names[i]+'</a>').join('')+'</section>'+
 '<button class="seasonTile" onclick="showAlbum(false,this.firstChild)"><img id="miniArt" alt="四季画册"><b>四季画册　↗</b></button>'+
 '<a class="hello" href="#6"><img src="'+esc(webUrl(b.avatar)||'3.webp')+'"><h2>Hi, I’m '+esc(b.title)+'</h2>'+esc(b.tag)+'</a>'+
 '<a class="algo" href="#6" onclick="sessionStorage.showHeat=1">'+icon('code-2')+' LeetCode<div id="miniHeat"></div><small>查看算法足迹 →</small></a>'+
 '<a href="'+esc(webUrl(b.csdn)||bioDefault.csdn)+'" target="_blank" rel="noopener"><b>CSDN ↗</b><p>'+esc(feed[0]?.title||'阅读技术博客')+'</p></a>'+
 '<a href="'+esc(github)+'" target="_blank" rel="noopener">'+icon('github')+' GitHub ↗<p>'+esc(new URL(github).pathname.slice(1))+'</p></a>'+
 '<a href="#5">'+icon('heart')+' 友链<p>'+friends().slice(0,3).map(x=>esc(x.title)).join(' · ').slice(0,60)+'</p></a>'+
 project+'</div>'+ (admin?'<div class="row center">'+manage(false)+manage(true)+'</div>':'')
 const heat=$('#miniHeat')
 if(webUrl(b.url)===lcHome)fetch('leetcode.json').then(r=>r.json()).then(d=>{
 if(!d)return
 const active=new Set(Object.keys(d.days).map(t=>Math.floor((+t+28800)/86400)))
 heat.innerHTML=Array.from({length:84},(_,i)=>'<i class="'+(active.has(Math.floor((Date.now()+28800000)/86400000)-83+i)?'lit':'')+'"></i>').join('')
 }).catch(()=>{})
 }
 refreshArt()
 const articles=posts.filter(x=>x.k<3).sort((a,b)=>b.date.localeCompare(a.date))
 if(page==='1'||page==='0')blogIndex(articles)
 if($('article'))reading(articles)
}
function blogIndex(all){
 const cats=[0,2,1]
 const categories='<div class="categories">'+cats.map((k,i)=>'<button data-kind="'+k+'"><img src="'+[1,0,2][i]+'.webp"><b>'+types[k]+'</b><small>'+all.filter(x=>x.k===k).length+' 篇</small></button>').join('')+'</div>'
 if(page==='0'){$('.tabs').insertAdjacentHTML('beforebegin',categories);$('.tabs').remove()}
 else{
 const months=[...new Set(all.map(x=>x.date.slice(0,7)))]
 const tags=[...new Set(all.flatMap(x=>x.tags.split(/\s+/)).filter(Boolean))]
 $('aside').innerHTML='<section class="box catalog"><h3>文章索引</h3><input id="keyword" placeholder="搜索文章、标签"><details open><summary>文章分类</summary>'+cats.map(k=>'<button data-kind="'+k+'">'+types[k]+'</button>').join('')+'</details><details open><summary>归档</summary>'+months.map(m=>'<button data-month="'+esc(m)+'">'+esc(m)+'</button>').join('')+'</details><details open><summary>标签</summary>'+tags.map(t=>'<button data-tag="'+esc(t)+'">'+esc(t)+'</button>').join('')+'</details><h4>最近更新</h4>'+all.slice(0,4).map(x=>'<a href="#p'+x.id+'">'+esc(x.title)+'</a>').join('')+'</section>'
 }
 main.innerHTML=categories+'<div class="row"><h3 id="resultTitle">最新文章</h3><button id="allPosts">查看全部</button></div><div id="stories"></div>'
 let kind=-1,term=''
 const show=()=>{
 const q=$('#keyword')?.value.trim().toLowerCase()||''
 $('#resultTitle').textContent=term||(kind<0?'最新文章':types[kind])
 document.querySelectorAll('[data-kind]').forEach(x=>x.classList.toggle('picked',+x.dataset.kind===kind))
 $('#stories').innerHTML=list(all.filter(x=>(kind<0||x.k===kind)&&(!term||x.date.startsWith(term)||x.tags.split(/\s+/).includes(term))&&(!q||(x.title+x.tags+plain(x.body)).toLowerCase().includes(q))))
 paint()
 }
 document.querySelectorAll('[data-kind],[data-tag],[data-month],#allPosts').forEach(x=>x.onclick=()=>{
 kind=Number(x.dataset.kind??-1);term=x.dataset.tag||x.dataset.month||''
 if($('#keyword'))$('#keyword').value=''
 show()
 })
 if($('#keyword')){ $('#keyword').oninput=show;const catalog=$('.catalog');if(innerWidth<=760){const head=catalog.querySelector('h3');head.innerHTML='<button>文章索引 ⌄</button>';head.onclick=()=>catalog.classList.toggle('expanded')}}
 show()
}
function reading(all){
 const article=$('article'),body=article.querySelector('.body')
 const heads=[...body.querySelectorAll('h1,h2,h3,h4,h5,h6')]
 const toc=document.createElement('section')
 toc.className='box contents'
 toc.innerHTML='<a href="#1">← 返回博客</a><h3>文章目录</h3>'
 heads.forEach((h,i)=>{
 const btn=document.createElement('button')
 btn.textContent=h.textContent;btn.style.paddingLeft=(+h.tagName[1]-1)*9+'px'
 btn.onclick=()=>h.scrollIntoView({behavior:'smooth',block:'start'})
 toc.append(btn)
 })
 if(heads.length)article.after(toc)
 const i=all.findIndex(x=>'p'+x.id===page)
 if(i>=0)article.insertAdjacentHTML('beforeend','<div class="row flow">'+[i-1,i+1].map(n=>all[n]?'<a href="#p'+all[n].id+'">'+(n<i?'上一篇':'下一篇')+' · '+esc(all[n].title)+'</a>':'').join('')+'</div>')
 body.querySelectorAll('pre').forEach(pre=>{
 const text=pre.textContent,btn=document.createElement('button')
 btn.textContent='复制代码';btn.onclick=()=>copyText(text);pre.before(btn)
 if(!pre.querySelector('img')&&text.length<100000){
 const parts=text.split(/(\b(?:int|float|double|bool|const|let|var|void|class|struct|public|private|def|function|async|await|return|for|if|else|while|break|continue|import|from|include|using|namespace|auto|true|false|null|print|new)\b)/g)
 pre.replaceChildren(...parts.map((word,i)=>{
 if(!(i%2))return word
 const mark=document.createElement('strong');mark.textContent=word;mark.style.color='#a8d9ca';return mark
 }))
 }
 })
 const bar=document.createElement('progress');bar.id='readProgress';article.append(bar)
 const update=()=>{
 bar.value=Math.max(0,Math.min(1,(80-article.getBoundingClientRect().top)/Math.max(1,article.offsetHeight-innerHeight+100)))
 const current=heads.findLastIndex(h=>h.getBoundingClientRect().top<120)
 toc.querySelectorAll('button').forEach((btn,i)=>btn.classList.toggle('picked',i===Math.max(0,current)))
 }
 update();window.addEventListener('scroll',update,{passive:true})
 window.addEventListener('hashchange',()=>window.removeEventListener('scroll',update),{once:true})
}
async function storeCover(bitmap,width){
 const canvas=document.createElement('canvas')
 const ratio=Math.min(1,width/bitmap.width,width*2/bitmap.height)
 canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio))
 canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
 if(cloud){
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.9))
 return uploadImage(new File([blob],'cover.webp',{type:'image/webp'}))
 }
 const image=canvas.toDataURL('image/webp',.9).split(',')[1]
 const response=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'folio',image})})
 const x=await response.json()
 if(!x.path)throw Error(x.error||'保存图片失败')
 return x.path
}
function manageAlbum(project,i=0){
 if(!state.user?.admin)return
 const items=folioItems(project).slice(),old=items[i],x=old||{title:'',season:0,id:crypto.randomUUID()}
 const labels=project?{url:'GitHub 仓库地址',title:'项目名',bio:'简介',tech:'技术栈',status:'开发状态',demo:'在线体验网址'}:{title:'插画名称',bio:'画面描述'}
 modal('<h2>'+(project?'项目':'四季')+'画册管理</h2><select id="pick">'+items.map((v,n)=>'<option value="'+n+'">'+esc(v.title)+'</option>').join('')+'<option value="'+items.length+'">＋ 新增</option></select><form id="curate">'+Object.entries(labels).map(([k,v])=>'<label>'+v+'<input name="'+k+'" value="'+esc(x[k]||'')+'" maxlength="500"></label>'+(k==='url'?'<button type="button" id="repoInfo">从 GitHub 读取</button>':'')).join('')+(project?'<label><input type="checkbox" name="hidden" '+(x.hidden?'checked':'')+'> 隐藏项目</label>':'<select name="season">'+[...seasons,'夜景'].map((s,k)=>'<option value="'+k+'" '+(k===x.season?'selected':'')+'>'+s+'</option>').join('')+'</select>')+'<label>上传封面<input type="file" accept="image/png,image/jpeg,image/webp" id="newImage"></label><img class="proof" '+(old?'src="'+esc(imageFor(x))+'"':'hidden')+'><label>排列位置（第一项为优先展示）<input name="rank" type="number" min="1" max="'+(items.length+(old?0:1))+'" value="'+(i+1)+'" required></label><p role="status"></p><button class="primary">保存</button>'+(old?'<button type="button" id="dropItem">删除</button>':'')+'</form>')
 const form=$('#curate'),msg=form.querySelector('p'),preview=form.querySelector('img'),field=k=>form.elements.namedItem(k)
 $('#pick').value=i
 $('#pick').onchange=e=>manageAlbum(project,+e.target.value)
 if(project)$('#repoInfo').onclick=async()=>{
 const match=field('url').value.trim().match(/^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/?$/i)
 if(!match)return msg.textContent='请填写公开仓库网址'
 try{
 const r=await fetch('https://api.github.com/repos/'+match[1],{signal:AbortSignal.timeout(8000)})
 if(!r.ok)throw Error()
 const data=await r.json()
 for(const [k,v] of Object.entries({title:data.name,bio:data.description,tech:data.language,demo:data.homepage}))if(v)field(k).value=v
 msg.textContent='★ '+data.stargazers_count+' · 更新于 '+data.updated_at.slice(0,10)+' · 请核对后保存'
 }catch{msg.textContent='暂时无法访问 GitHub，请手动填写'}
 }
 $('#newImage').onchange=e=>{
 const file=e.target.files[0];if(!file)return
 if(file.size>10485760){e.target.value='';msg.textContent='请使用 10 MB 内图片';return}
 preview.hidden=false;preview.src=URL.createObjectURL(file);preview.onload=()=>URL.revokeObjectURL(preview.src)
 }
 const commit=async next=>{
 if(!project&&[0,1,2,3,4].some(n=>!next.some(a=>a.season===n)))throw Error('每个季节及夜景需保留一张，先添加新画即可替换')
 await api('links',{links:[...state.links.filter(l=>!l.profile),{...biography(),profile:true,[project?'projects':'artwork']:next}]})
 render()
 }
 if(old)$('#dropItem').onclick=()=>{if(confirm('从画册中移除？'))commit(items.filter(v=>v!==old)).catch(e=>msg.textContent=e.message)}
 form.onsubmit=async e=>{
 e.preventDefault()
 const v={...x}
 for(const key of Object.keys(labels))v[key]=field(key).value.trim()
 if(!v.title)return msg.textContent='请填写名称'
 if(project){
 if(!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/i.test(v.url)||v.demo&&!webUrl(v.demo))return msg.textContent='请检查仓库及演示网址'
 v.hidden=field('hidden').checked
 }else v.season=+field('season').value
 const file=$('#newImage').files[0]
 if(!file&&!old&&!project)return msg.textContent='请选择插画'
 if(project&&!v.image)v.image='room.webp'
 form.inert=true;msg.textContent='正在保存…'
 try{
 if(file){
 const bitmap=await createImageBitmap(file)
 try{v.preview=await storeCover(bitmap,320);v.image=await storeCover(bitmap,1440)}finally{bitmap.close()}
 }
 const next=items.filter(a=>a!==old);next.splice(+field('rank').value-1,0,v)
 await commit(next)
 }catch(err){msg.textContent=err.message}finally{form.inert=false}
 }
}
