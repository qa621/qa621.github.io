const $=s=>document.querySelector(s), main=$('main'),dlg=$('dialog'),ls=localStorage
const icon=n=>'<i data-lucide="'+n+'"></i>',paint=()=>lucide.createIcons()
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function clean(s){return DOMPurify.sanitize(s,{ALLOWED_TAGS:['b','strong','i','em','u','p','div','br','h2','ul','li','pre','blockquote','img'],ALLOWED_ATTR:['src']})}
function plain(s){let t=document.createElement('template');t.innerHTML=clean(s);return t.content.textContent}
const names=['首页','博客','学习空间','游戏工坊','动态','友链','关于我'],icons=['house','notebook-text','book-open','gamepad-2','coffee','link','user'],types=['学习笔记','游戏开发','生活随笔','学习资料','动态','游戏作品']
let posts=[
['从零开始，写下我的第一行 C++','大一的第一门编程课，从搭建开发环境到跑通 Hello World，记录一下我遇到的小坑和解决方法。','C++ 编程入门',0,1,'12-21','第一次编译时，我把分号打成了中文全角。现在遇到长串报错，我会先找第一条，再检查它的上一行。<pre>#include &lt;iostream&gt;\nint main() { std::cout &lt;&lt; "Hello World"; }</pre>'],
['游戏构想｜在最后一班车到来之前','想做一款像素风叙事游戏。下雪的傍晚，两个陌生人在车站相遇，玩家只有一班车的时间。','独立游戏 游戏设计',1,2,'12-16','每次对话会消耗一分钟。沉默时能听见脚步和广播，或许也能发现藏在站牌下的一封信。第一版原型只做一个场景和两种结局。'],
['写给大一的自己','智能科学与技术专业的第一学期，我开始把每周的学习和游戏想法写下来。','大学生活',2,0,'12-08','每周留出一个下午，做一点课表之外的小实验。'],
['C++ 复习卡片 · 数组与指针','数组下标从 0 开始。长度为 n 的数组，最后一个元素下标是 n−1。','C++ 资料',3,1,'12-03','练习：不用额外数组，交换首尾元素并向中间移动，直到两个下标相遇。'],
['今日学习','把分支剧情画成了流程图，明天试试用 Godot 实现第一段对话。','Godot',4,2,'12-22','']
].map(([title,s,tags,k,img,d,b],id)=>({id,title,tags,k,img,date:'2026-'+d,body:s+'<p>'+b+'</p>'}))
let page,filter=0
const list=(arr)=>arr.map(p=>'<a class="box post" href="#p'+p.id+'"><div class="copy"><h2>'+esc(p.title)+'</h2><small>'+icon('calendar-days')+esc(p.date)+'　'+icon('folder-open')+types[p.k]+'</small><p>'+esc(plain(p.body).slice(0,75))+'</p><div class="row flow">'+p.tags.split(/\s+/).filter(Boolean).map(x=>'<span class="chip"># '+esc(x)+'</span>').join('')+'</div></div><img src="'+p.img+'.webp" alt=""></a>').join('')||'<div class="box">暂无内容 · <a href="#write">写下第一篇</a></div>'
function theme(toggle=true){if(toggle)ls.dark=ls.dark==='1'?'0':'1';document.body.classList.toggle('dark',ls.dark==='1');$('#mode').innerHTML=icon(ls.dark==='1'?'sun':'moon');paint()}
function modal(html){dlg.innerHTML='<button style="float:right" aria-label="关闭" onclick="dlg.close()">'+icon('x')+'</button>'+html;dlg.showModal();paint()}
function searchBox(){modal('<h3>站内搜索</h3><input placeholder="搜索文章、资料、标签…" autofocus oninput="results(this.value)"><div id="hits"></div>');results('');$('#hits').previousElementSibling.focus()}
function results(q){$('#hits').innerHTML=posts.filter(p=>(p.title+p.tags+plain(p.body)+types[p.k]).toLowerCase().includes(q.trim().toLowerCase())).map(p=>'<a class="result" onclick="dlg.close()" href="#p'+p.id+'">'+esc(p.title)+'　<small>'+types[p.k]+'</small></a>').join('')+feedResults(q)||'没有找到匹配内容'}
function links(){return state.links}
async function addLink(){let title=$('#friend').value,url=$('#url').value;if(!title||!/^https?:\/\/[^\s]+$/i.test(url))return alert('请输入名称和完整网址');await api('links',{links:[...links(),{title,url}]});render()}
function tabs(labels,groups){main.innerHTML='<div class="box tabs">'+labels.map((l,i)=>'<button class="'+(filter===i?'active':'')+'" onclick="filter='+i+';render()">'+l+'</button>').join('')+'</div>'+list(posts.filter(p=>groups[filter].includes(p.k)))}
function render(){
page=location.hash.slice(1)||'0';dlg.close();document.body.classList.toggle('inner',page!=='0')
$('nav').className='';$('nav').innerHTML=names.map((n,i)=>'<a class="'+(page==i?'active':'')+'" href="#'+i+'">'+icon(icons[i])+n+'</a>').join('')
let latest=posts.find(p=>p.k===4)
$('aside').innerHTML='<div class="box profile"><a href="#6"><img src="3.webp" alt="Qiu"><h2>Qiu</h2></a><small>智科大一生 · 游戏开发爱好者</small><div class="row stats">'+['文章','资料','动态'].map((x,i)=>'<a href="#'+[1,2,4][i]+'"><strong>'+posts.filter(p=>i?p.k===i+2:p.k<3).length+'</strong>'+x+'</a>').join('')+'</div><div class="row center">'+'<a class="soft" target="_blank" rel="noopener" href="https://blog.csdn.net/2601_97249039">CSDN ↗</a><a class="soft" href="#6">关于我</a></div></div>'+(latest?'<div class="box"><h3>'+icon('coffee')+' 最新动态</h3><a href="#p'+latest.id+'">'+esc(plain(latest.body).slice(0,100))+'</a><p>'+latest.date+'</p></div>':'')
if(page==='0'||page==='1')tabs(['全部文章',...types.slice(0,3)],[[0,1,2],[0],[1],[2]])
else if(page==='2')tabs(['学习资料','学习笔记'],[[3],[0]])
else if(page==='3')tabs(['灵感与开发日志','游戏作品'],[[1],[5]])
else if(page==='4')main.innerHTML='<div class="box"><h2>学习动态</h2><textarea placeholder="今天学了什么？"></textarea><button class="primary" onclick="moment()">发布动态</button></div>'+list(posts.filter(p=>p.k===4))
else if(page==='5')main.innerHTML='<div class="box"><h2>友情链接</h2>'+links().map(x=>'<a class="result" rel="noopener" target="_blank" href="'+esc(x.url)+'">'+esc(x.title)+' ↗</a>').join('')+'<input id="friend" placeholder="站点名称"><input id="url" placeholder="https://"><button class="primary" onclick="addLink()">添加友链</button></div>'
else if(page==='6')main.innerHTML='<div class="box"><h2>你好，我是 Qiu</h2>智能科学与技术专业大一学生。喜欢安静的像素世界，想做一个让人记住的小游戏。<p>大一上 · C++ 基础与程序设计</p><p>下一步 · Godot 场景与交互原型</p><button class="soft" onclick="syncFeed()">同步 CSDN 文章</button></div>'
else if(page==='write'&&state.user?.admin)editor()
else {let p=posts.find(x=>'p'+x.id===page);main.innerHTML=p?'<article class="box">'+detail(p)+'<div class="row"><button class="soft" onclick="editor('+p.id+')">编辑</button><button onclick="removePost('+p.id+')">删除</button><a href="#0">返回首页</a></div></article>':'内容不存在'}
enhance();paint()}
function detail(p){return '<h2>'+esc(p.title)+'</h2><small>'+types[p.k]+' · '+esc(p.date)+'</small><div class="body">'+clean(p.body)+'</div>'}
async function persist(arr){await api('posts',{posts:arr});return true}
async function removePost(id){if(confirm('确认删除？')&&await persist(posts.filter(p=>p.id!==id)))location.hash='0'}
const today=()=>new Date().toLocaleDateString('sv-SE')
async function moment(){
 const v=$('textarea').value.trim()
 if(!v)return alert('请输入动态内容')
 const btn=$('main .primary');btn.disabled=true
 try{
 let body=esc(v).replaceAll('\n','<br>')
 let file=$('#momentPic')?.files[0]
 if(file){try{body+='<br><img src="'+await uploadImage(file)+'">'}catch(e){alert(e.message);return}}
 if(await persist([{id:Date.now(),title:v.slice(0,18),body,date:today(),k:4,img:1,tags:$('#momentTags')?.value.trim()||''},...posts]))render()
 }finally{btn.disabled=false}
}
let key,editing
function editor(id){editing=id;key=state.user.name+':draft'+(id??'new');let p=JSON.parse(ls[key]||'null')||posts.find(p=>p.id===id)||{title:'',tags:'',body:'',k:0,img:1}
main.innerHTML='<div class="box" id="editor"><h2>写文章</h2><input id="title" placeholder="文章标题"><div class="row"><select id="kind">'+types.map(x=>'<option>'+x+'</option>').join('')+'</select><select id="cover"><option>窗边</option><option>书桌</option><option>雪天</option></select></div><input id="tags" placeholder="标签，用空格分隔"><div class="row flow">'+['bold','italic','underline','heading-2','list','code'].map((x,i)=>'<button aria-label="'+x+'" onmousedown="event.preventDefault()" onclick="formatText('+i+')">'+icon(x)+'</button>').join('')+'<label>图片<input type="file" hidden accept="image/*" onchange="insertPic(this)"></label></div><div contenteditable id="body"></div><div class="row flow"><button onclick="save()">保存草稿</button><button class="soft" onclick="modal(detail(read()))">预览</button><button class="primary" onclick="publish()">'+(cloud?'发布':'本地发布')+'</button><small id="state"></small></div></div>'
$('#title').value=p.title;$('#tags').value=p.tags;$('#kind').selectedIndex=p.k;$('#cover').selectedIndex=p.img;$('#body').innerHTML=clean(p.body);$('#editor').oninput=save;paint()}
function formatText(i){$('#body').focus();document.execCommand(['bold','italic','underline','formatBlock','insertUnorderedList','formatBlock'][i],false,i===3?'h2':i===5?'pre':null);save()}
async function insertPic(el){let f=el.files[0];if(!f)return
if(cloud){
 const body=$('#body')
 try{const url=await uploadImage(f);if(!body.isConnected)return;body.focus();document.execCommand('insertImage',false,url);save()}catch(e){alert(e.message)}
 return
}
if(f.size>800000)return alert('请选择小于 800 KB 的图片');let r=new FileReader();r.onload=()=>{$('#body').focus();document.execCommand('insertImage',false,r.result);save()};r.readAsDataURL(f)}
function read(){return {id:editing??Date.now(),title:$('#title').value.trim(),tags:$('#tags').value.trim(),body:clean($('#body').innerHTML),k:$('#kind').selectedIndex,img:$('#cover').selectedIndex,date:today()}}
function save(){try{ls[key]=JSON.stringify(read());$('#state').textContent='草稿已保存'}catch{$('#state').textContent='空间不足，未保存'}}
async function publish(){let p=read();if(!p.title||!p.body)return alert('请填写标题和正文');if(await persist([p,...posts.filter(x=>x.id!==editing)])){ls.removeItem(key);if(location.hash==='#p'+p.id)render();else location.hash='p'+p.id}}
window.onhashchange=()=>{filter=0;render();scrollTo(0,0)}

$('nav').onclick=()=>$('nav').classList.remove('open')

