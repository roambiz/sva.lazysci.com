const $=id=>document.getElementById(id)
let ticket=localStorage.getItem('ep01-ticket'),timer
async function call(action,extra={}){
 const r=await fetch('/film/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-SVA':'1'},body:JSON.stringify({ticket,...extra})})
 if(!r.ok)throw Object.assign(Error((await r.json().catch(()=>({}))).error||'访问失败，请检查服务'),{invalid:r.status===400})
 return r
}
async function sync(action='status'){
 clearTimeout(timer)
 $('go').disabled=true
 try{
  const extra=action==='start'?{key:$('key').value.trim(),recover:$('recover').value.trim()}:{}
  const data=await (await call(action,extra)).json()
  ticket=data.ticket;localStorage.setItem('ep01-ticket',ticket)
  if(action==='start'&&$('key').value.trim()===extra.key){$('key').value='';$('hint').textContent=''}
  $('error').textContent=''
  $('status').textContent=data.stopping?'将在本镜完成后暂停':data.msg
  $('task').textContent=data.id?'任务编号 '+data.id:''
  $('count').textContent=data.count+' / 18'
  document.querySelector('progress').value=data.count
  $('go').disabled=data.running
  $('go').textContent=data.running?'正在制作…':data.done?'切换 Key 查看其他项目':'开始生成 / 继续上次进度'
  $('recover').hidden=!data.uncertain||data.running
  $('pause').hidden=!data.running||data.count===18||data.stopping
  $('mp4').hidden=$('srt').hidden=!data.done
  document.querySelectorAll('article').forEach((el,i)=>{
   el.className=i<data.count?'done':i===data.count&&data.running?'live':''
   el.lastChild.textContent=i<data.count?' ✓':''
  })
  if(data.running)timer=setTimeout(()=>sync(),4000)
 }catch(e){
  $('error').textContent=e.invalid?e.message:e.message+'。若已提交，请勿更换密钥重复生成。'
  if(action==='status'&&ticket)timer=setTimeout(()=>sync(),10000)
  else $('go').disabled=false
 }
}
$('go').onclick=()=>sync('start')
$('pause').onclick=()=>sync('pause')
for(const ext of ['mp4','srt'])$(ext).onclick=async()=>{
 try{
  const a=document.createElement('a')
  a.download='EP01.'+ext;a.href=URL.createObjectURL(await (await call(a.download)).blob());a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }catch{$('error').textContent='下载失败，请重新获取成片'}
}
fetch('/film/shots').then(r=>r.json()).then(shots=>{
 for(const s of shots){
  const el=document.createElement('article'),img=new Image()
  img.src='/film/refs/'+s.n+'.jpg';img.alt=s.title
  el.append(img,s.n+' '+s.title+' · '+s.d+'s',document.createElement('span'))
  $('grid').append(el)
 }
 if(ticket)sync()
 else $('go').disabled=false
}).catch(()=>$('error').textContent='分镜加载失败，请刷新页面')
$('key').addEventListener('input',()=>{
 const k=$('key').value.trim().replace(/^Bearer\s+/i,'').trim()
 $('error').textContent=''
 $('hint').textContent=!k?'':!k.startsWith('sk-sp-')?'请使用 sk-sp- 开头的 Token Plan 专属 Key。':/^sk-sp-[a-zA-Z0-9_.-]{6,1024}$/.test(k)?'格式通过，尚未向百炼验证。':'请检查空格、引号、脱敏星号或内容是否完整。'
})
