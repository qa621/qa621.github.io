const projectURL='https://euqktdjtpuwryhqerftm.supabase.co'
const publishKey='sb_publishable_CWwnmwbCSzX3lB6Mwe2NnA_ockPNzB9'
const cloud=location.hostname==='qa621.github.io'
const db=cloud?supabase.createClient(projectURL,publishKey,{auth:{flowType:'pkce',detectSessionInUrl:true}}):null

async function checked(request){
 const {data,error}=await request
 if(error)throw error
 return data
}
async function cloudApi(op,p){
 try{
 if(op==='logout')await checked(db.auth.signOut())
 if(op==='posts'||op==='links'){
 const saved=await checked(db.from('qiu_content').update({[op]:p[op]}).eq('id',1).eq('rev',state.rev).select().maybeSingle())
 if(!saved)throw Error('内容已在其他页面更新，请刷新后再编辑')
 state.rev=saved.rev;state.links=saved.links
 if(saved.posts)posts=saved.posts
 return
 }
 if(op==='comment')await checked(db.from('qiu_comments').insert({post:p.post,parent:p.parent,body:p.body,name:state.user.name}))
 if(op==='pin')await checked(db.from('qiu_comments').update({pin:!state.comments.find(c=>c.id===p.id).pin}).eq('id',p.id))
 if(op==='delete')await checked(db.from('qiu_comments').delete().eq('id',p.id))
 if(op==='like'){
 const item=state.comments.find(c=>c.id===p.id)
 const likes=db.from('qiu_likes')
 await checked(item.likes.includes(state.user.name)?likes.delete().eq('comment_id',p.id).eq('author',state.user.id):likes.insert({comment_id:p.id}))
 }
 const {session}=await checked(db.auth.getSession())
 const uid=session?.user.id
 const [content,rows,admin]=await Promise.all([
 checked(db.from('qiu_content').select().single()),
 checked(db.from('qiu_comments').select('*,qiu_likes(author)').order('created_at',{ascending:false})),
 uid?checked(db.rpc('site_admin')):false])
 const user=uid?{id:uid,name:session.user.user_metadata.user_name||'读者',admin}:null
 const comments=rows.map(c=>({...c,time:Date.parse(c.created_at),likes:c.qiu_likes.map(l=>l.author===uid?user.name:null)}))
 state={user,comments,links:content.links,rev:content.rev}
 if(content.posts)posts=content.posts
 }catch(e){
 if(op==='state'){state={user:null,comments:[],links:[],offline:true};return}
 alert('操作未完成：'+e.message);throw e
 }
}
async function githubLogin(){
 try{
 const settings=await fetch(projectURL+'/auth/v1/settings',{headers:{apikey:publishKey}}).then(r=>r.json())
 if(!settings.external?.github)return modal('<h2>GitHub 登录尚未启用</h2><p>当前可以浏览文章和书架。站长完成授权后即可登录。</p>')
 await checked(db.auth.signInWithOAuth({provider:'github',options:{redirectTo:location.origin+'/'}}))
 }catch(e){alert(e.message)}
}
async function uploadImage(file){
 if(!file||!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)||file.size>5242880)throw Error('请选择 5 MB 以内的 JPG、PNG、WebP 或 GIF 图片')
 const storage=db.storage.from('qiu-images')
 const path=crypto.randomUUID()+'.'+file.type.split('/')[1]
 await checked(storage.upload(path,file))
 return storage.getPublicUrl(path).data.publicUrl
}
async function exportSite(){
 const history=await checked(db.from('qiu_history').select().order('rev',{ascending:false}))
 const link=document.createElement('a')
 link.download='qiu-'+today()+'.json'
 link.href=URL.createObjectURL(new Blob([JSON.stringify({posts,links:state.links,comments:state.comments,history})],{type:'application/json'}))
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
function cloudControls(){
 if(!cloud)return
 if(state.offline){
 $('footer').firstChild.textContent='云端暂不可用 · 正在显示内置内容'
 $('#account').hidden=true
 return
 }
 if(!state.user?.admin)return
 $('aside').insertAdjacentHTML('afterbegin','<div class="box"><h3>创作中心</h3><div class="row flow"><a class="soft" href="#4">发动态</a><a class="soft" href="#write">写文章</a><a class="soft" href="#2">书架</a><a class="soft" href="#3">游戏工坊</a><button class="soft" onclick="exportSite()">导出数据</button></div></div>')
 if(page==='4')$('textarea').insertAdjacentHTML('afterend','<input id="momentTags" placeholder="标签，用空格分隔"><label>配图（公开上传）<input id="momentPic" type="file" accept="image/*"></label>')
 if(page==='2'||page==='3')main.insertAdjacentHTML('afterbegin','<button class="soft" onclick="editor();document.querySelector(\'#kind\').selectedIndex='+(page==='2'?3:5)+'">新增'+(page==='2'?'学习资料':'游戏作品')+'</button>')
}

