const fs=require('fs')
const slug='stupefied-nobelwlw'
const file=__dirname+'/leetcode.json'
async function query(path,fields){
 const r=await fetch('https://leetcode.cn/graphql/'+path,{method:'POST',headers:{'Content-Type':'application/json',Referer:'https://leetcode.cn/u/'+slug+'/'},body:JSON.stringify({query:'{ '+fields.replaceAll('$user',JSON.stringify(slug))+' }'}),signal:AbortSignal.timeout(12000)})
 const x=await r.json()
 if(!r.ok||x.errors)throw Error(JSON.stringify(x.errors||r.status))
 return x.data
}
async function update(){
 const [a,b]=await Promise.all([query('noj-go/','userCalendar(userSlug:$user){submissionCalendar streak totalActiveDays} recentACSubmissions(userSlug:$user){submitTime question{translatedTitle titleSlug}}'),query('','userProfileUserQuestionProgress(userSlug:$user){numAcceptedQuestions{difficulty count}}')])
 const cal=a.userCalendar
 const data={slug,updated:Date.now(),days:JSON.parse(cal.submissionCalendar),streak:cal.streak,active:cal.totalActiveDays,accepted:b.userProfileUserQuestionProgress.numAcceptedQuestions,recent:a.recentACSubmissions.slice(0,4)}
 fs.writeFileSync(file+'.tmp',JSON.stringify(data))
 fs.renameSync(file+'.tmp',file)
}
let pending,last=0
module.exports=res=>{
 if(Date.now()-last>900000&&!pending&&(!fs.existsSync(file)||Date.now()-fs.statSync(file).mtimeMs>3600000)){
 last=Date.now();pending=update().catch(console.warn).finally(()=>pending=null)
 }
 res.setHeader('Content-Type','application/json')
 res.end(fs.existsSync(file)?fs.readFileSync(file):'null')
}
if(require.main===module)update().catch(e=>{console.error(e);process.exitCode=1})
