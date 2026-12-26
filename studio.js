const converter=new TurndownService({headingStyle:'atx',codeBlockStyle:'fenced'})
converter.keep(['u','table'])
const toMD=html=>converter.turndown(clean(html))
const mdBody=text=>clean(marked.parse(text))
const validURL=s=>/^https:\/\/blog\.csdn\.net\/2601_97249039\/article\/details\/\d+(?:[?#].*)?$/.test(s)
let draft,collection=[]
function studioControls(){
 const post=posts.find(p=>'p'+p.id===page)
 if(post&&$('article')&&validURL(post.csdn))$('article').insertAdjacentHTML('beforeend','<a class="soft" rel="noopener" target="_blank" href="'+esc(post.csdn)+'">CSDN 原文 ↗</a>')
 if(!state.user?.admin)return
 if($('article')&&post)$('article').insertAdjacentHTML('beforeend','<button class="soft" onclick="csdnPanel('+post.id+')">CSDN · '+(validURL(post.csdn)?'已关联':'待关联')+'</button>')
 if(!$('#editor'))$('aside').insertAdjacentHTML('afterbegin','<a class="box row" href="#drafts">草稿箱与私人笔记</a>')
}
const localKey=()=>state.user.name+':studio:'
async function draftList(){
 main.innerHTML='<div class="box"><h2>草稿箱与私人笔记</h2><button class="soft" onclick="editor(null,null,true)">新建草稿</button><div id="saved">正在读取…</div></div>'
 const out=$('#saved')
 if(cloud&&draft?.pending){if(draft.timer)await draft.flush();else await draft.pending}
 try{
 collection=cloud?await checked(db.from('qiu_drafts').select().order('updated_at',{ascending:false})):Object.keys(ls).filter(k=>k.startsWith(localKey())).map(k=>JSON.parse(ls[k]))
 out.innerHTML=collection.map((r,i)=>'<div class="result"><small>'+(r.private?'仅自己可见':'草稿')+' · '+new Date(r.updated_at).toLocaleString()+'</small><div class="row"><button onclick="editor(null,collection['+i+'])">'+esc(r.payload.title||'无标题')+'</button><button onclick="eraseDraft('+i+')">删除</button></div></div>').join('')||'<p>暂无草稿</p>'
 }catch(e){out.textContent=e.message}
}
async function discard(d){
 if(cloud&&d.revision)await checked(db.from('qiu_drafts').delete().eq('id',d.id).eq('revision',d.revision).select().single())
 if(!cloud){ls.removeItem(localKey()+d.id);if(ls[d.key]===d.id)ls.removeItem(d.key)}
}
async function eraseDraft(i){
 if(!confirm('确定删除此草稿？'))return
 const d=collection[i];d.key=localKey().replace(':studio:',':open:')+(d.payload.editing??'new')
 try{await discard(d);draftList()}catch(e){alert(e.message)}
}
function editor(id,r,fresh=false){
 if(!state.user?.admin)return
 const key=state.user.name+':open:'+(id??'new')
 if(!cloud&&!r&&!fresh&&ls[key])r=JSON.parse(ls[localKey()+ls[key]]||'null')
 let p=r?.payload||posts.find(x=>x.id===id)||{title:'',body:'',tags:'',k:0,img:1}
 const d=draft={id:r?.id||crypto.randomUUID(),key,editing:r?r.payload.editing:id,revision:r?.revision||0,pending:Promise.resolve(),markdown:p.markdown!=null}
 main.innerHTML=`<section class="box" id="editor">
 <div class="row flow"><h2>写文章</h2><a class="soft" href="#drafts">草稿箱</a><span id="state"></span></div>
 <input id="title" placeholder="文章标题"><div class="row"><select id="kind">${types.map(x=>'<option>'+x+'</option>').join('')}</select><select hidden id="cover"><option>窗边</option><option>书桌</option><option>雪天</option></select></div>
 <input id="summary" placeholder="摘要（可选）"><input id="tags" placeholder="标签，用空格分隔">
 <div class="row flow"><button id="switchMode" class="soft" onclick="switchMode()"></button><div class="row flow" id="richTools">${['bold','italic','underline','heading-2','list','code'].map((x,i)=>'<button aria-label="'+x+'" onmousedown="event.preventDefault()" onclick="formatText('+i+')">'+icon(x)+'</button>').join('')}</div>
 <label>插图<input hidden type="file" accept="image/*" onchange="insertPic(this.files[0]);this.value=''"></label></div>
 <div id="body" contenteditable="true"></div><textarea id="md" rows="12" placeholder="输入 Markdown…"></textarea>
 <div class="row flow"><button onclick="save(true)">保存草稿</button><button class="soft" onclick="modal(detail(read()))">预览</button><button class="soft" id="togglePreview" onclick="togglePreview()">实时预览</button></div>
 <div id="live" hidden></div>
 <label><input id="privateNote" type="checkbox" style="width:auto"> 私人笔记（不进入公开文章列表）</label>
 <div class="row flow"><button class="primary" id="publishBtn" onclick="publish()"></button><button id="copyBtn" onclick="copyText(markdownText())">复制 Markdown</button></div></section>`
 d.el=$('#editor');$('#summary').value=p.summary||''
 $('#title').value=p.title;$('#tags').value=p.tags;$('#kind').selectedIndex=p.k;$('#cover').selectedIndex=p.img
 $('#body').innerHTML=clean(p.body);$('#md').value=p.markdown||'';$('#privateNote').checked=!!r?.private
 d.el.oninput=()=>save(false)
 d.el.onpaste=e=>{if(e.clipboardData.files.length){e.preventDefault();insertPic(e.clipboardData.files[0])}}
 refreshEditor();paint()
 d.el.insertAdjacentHTML('beforeend','<small id=words></small>')
 const count=()=>$('#words').textContent=plain(read().body).replace(/\s/g,'').length+' 字'
 d.el.addEventListener('input',count);count()
}
function refreshEditor(){
 const m=draft.markdown,v=$('#privateNote').checked
 $('#richTools').hidden=$('#body').hidden=m;$('#md').hidden=!m
 $('#switchMode').textContent=m?'切换富文本':'Markdown'
 $('#publishBtn').textContent=v?'保存私人笔记':cloud?'公开发布':'本地发布'
 $('#copyBtn').hidden=v
 if(!$('#live').hidden)$('#live').innerHTML=detail(read())
}
function togglePreview(){$('#live').hidden=!$('#live').hidden;refreshEditor()}
function switchMode(){
 if(draft.markdown){$('#body').innerHTML=mdBody($('#md').value);draft.original=$('#body').innerHTML}
 else if(draft.original!==$('#body').innerHTML)$('#md').value=toMD($('#body').innerHTML)
 draft.markdown=!draft.markdown;save()
}
function formatText(i){$('#body').focus();document.execCommand(['bold','italic','underline','formatBlock','insertUnorderedList','formatBlock'][i],false,i===3?'h2':i===5?'pre':null);save()}
function markdownText(){return draft.markdown?$('#md').value:toMD($('#body').innerHTML)}
function read(){
 const md=draft.markdown?$('#md').value:undefined
 return {summary:$("#summary").value.trim(),id:draft.editing??Date.now(),title:$('#title').value.trim(),tags:$('#tags').value.trim(),body:md===undefined?clean($('#body').innerHTML):mdBody(md),markdown:md,k:$('#kind').selectedIndex,img:$('#cover').selectedIndex,date:today()}
}
function save(now=false){
 const d=draft,payload={...read(),editing:d.editing}
 refreshEditor()
 const row={id:d.id,payload,private:$('#privateNote').checked,updated_at:new Date().toISOString()}
 const status=$('#state');clearTimeout(d.timer)
 if(!cloud){
 try{ls[localKey()+d.id]=JSON.stringify(row);ls[d.key]=d.id;status.textContent='本机已保存';return true}
 catch{status.textContent='本机空间不足';return false}
 }
 status.textContent='正在保存…'
 const send=()=>d.pending=d.pending.then(async()=>{
 try{
 row.revision=d.revision+1
 const table=db.from('qiu_drafts')
 await checked((d.revision?table.update(row).eq('id',d.id).eq('revision',d.revision):table.insert(row)).select('revision').single())
 d.revision=row.revision;status.textContent='云端已保存';return true
 }catch(e){status.textContent='保存失败，请先备份正文并检查其他设备：'+e.message;return false}
 })
 d.flush=()=>{clearTimeout(d.timer);d.timer=null;return send()}
 if(now)return d.flush()
 d.timer=setTimeout(d.flush,850)
}
async function insertPic(file){
 if(!file)return
 if(!/^image\/(png|jpeg|gif|webp)$/.test(file.type)||file.size>5242880)return alert('请选择 5 MB 内的 PNG、JPEG、GIF 或 WebP')
 const d=draft,r=new FileReader()
 r.onload=()=>{
 if(!d.el.isConnected)return
 if(d.markdown){const m=$('#md');m.setRangeText('![图片]('+r.result+')',m.selectionStart,m.selectionEnd,'end')}
 else{$('#body').focus();document.execCommand('insertImage',false,r.result)}
 save()
 }
 r.readAsDataURL(file)
}
async function publish(){
 const d=draft,p=read(),priv=$('#privateNote').checked
 if(!p.title||!p.body.trim())return alert('请填写标题和正文')
 if(priv){if(d.editing!=null&&!confirm('仅保存私人副本，原有公开文章仍然可见。继续吗？'))return;if(await save(true))location.hash='drafts';if(page==='drafts')draftList();return}
 if(cloud&&!confirm('将正文和插图公开到个人小站？'))return
 d.el.inert=true
 try{
 if(cloud&&!await save(true))return
 if(cloud){
 const holder=document.createElement('template');holder.innerHTML=p.body
 for(let img of holder.content.querySelectorAll('img')){
 const old=img.getAttribute('src')||''
 if(!old.startsWith('data:'))continue
 const blob=await (await fetch(old)).blob()
 const url=await uploadImage(blob)
 p.body=p.body.replaceAll(old,url)
 if(p.markdown)p.markdown=p.markdown.replaceAll(old,url)
 }
 }
 p.csdn=posts.find(x=>x.id===d.editing)?.csdn||''
 await persist([p,...posts.filter(x=>x.id!==d.editing)])
 try{await discard(d)}catch{alert('已发布，草稿未删除')}
 if(location.hash==='#p'+p.id)render();else location.hash='p'+p.id
 }catch(e){alert('发布未完成：'+e.message)}finally{d.el.inert=false}
}

async function copyText(value){
 try{await navigator.clipboard.writeText(value);if($('#copyState'))$('#copyState').textContent='已复制';else $('#state').textContent='已复制'}
 catch{modal('<h3>请手动复制</h3><textarea rows="9"></textarea>');$('dialog textarea').value=value;$('dialog textarea').select()}
}
function csdnPanel(id){
 const p=posts.find(x=>x.id===id)
 modal('<h2>CSDN 发布助手</h2><p>分别复制标题、正文和标签，在 CSDN 编辑器检查图片与格式后发布。</p><div class="row flow"><button class="soft" id="cpTitle">复制标题</button><button class="soft" id="cpBody">复制 Markdown 正文</button><button class="soft" id="cpTags">复制标签</button><small id="copyState"></small></div><p><a class="primary" target="_blank" rel="noopener" href="https://editor.csdn.net/md/">打开 CSDN 编辑器 ↗</a></p><label>在 CSDN 发布后，粘贴你的文章链接<input id="articleURL" placeholder="https://blog.csdn.net/2601_97249039/article/details/…"></label><button class="soft" id="bindArticle">保存关联</button><small id="urlError"></small>')
 $('#cpTitle').onclick=()=>copyText(p.title)
 $('#cpBody').onclick=()=>copyText(p.markdown??toMD(p.body))
 $('#cpTags').onclick=()=>copyText(p.tags)
 $('#articleURL').value=p.csdn||''
 $('#bindArticle').onclick=async()=>{
 const url=$('#articleURL').value.trim()
 if(url&&!validURL(url))return $('#urlError').textContent='请输入你的 CSDN 文章链接'
 await persist(posts.map(x=>x.id===id?{...x,csdn:url.split(/[?#]/)[0]}:x));render()
 }
}


