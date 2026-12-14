const $=id=>document.getElementById(id)
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
const fields=['duration','idea','audience','title','script','description','task']
function draft(){return Object.fromEntries(fields.map(k=>[k,$(k).value.trim()]))}
function refresh(){
  const d=draft()
  localStorage.svaWan=JSON.stringify(d)
  $('count').textContent=d.script.length+' / '+d.duration*4+' 字符'+(d.script.length>d.duration*4?' · 请缩短口播稿或增加时长':'')
  const g=ctx.createLinearGradient(0,0,900,1920)
  g.addColorStop(0,'#121633');g.addColorStop(1,'#5640db')
  ctx.fillStyle=g;ctx.fillRect(0,0,1080,1920)
  ctx.strokeStyle='#ffffff33';ctx.lineWidth=4
  for(let i=0;i<16;i++){ctx.beginPath();ctx.arc(960,1770,250+i*36,0,7);ctx.stroke()}
  ctx.fillStyle='#bff7da';ctx.font='bold 46px sans-serif'
  ctx.fillText('LAZYSCI   /   懒研科技',84,180)
  ctx.fillRect(84,430,122,14)
  ctx.fillStyle='white';ctx.font='bold 100px sans-serif'
  const lines=Array.from(d.title||'从一个想法开始')
  for(let i=0;i<lines.length;i+=9)ctx.fillText(lines.slice(i,i+9).join(''),84,620+140*i/9,910)
}
const saved=JSON.parse(localStorage.svaWan||'{}')
for(const k of fields)if(k in saved)$(k).value=saved[k]
document.addEventListener('input',refresh)
refresh()
async function api(path,data){
  const credentials=Vault.current()
  if(!credentials)throw Error('请先解锁 API 设置')
  const r=await fetch('/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-SVA':'1'},redirect:'error',body:JSON.stringify({...data,credentials})})
  const result=await r.json()
  if(credentials!==Vault.current())throw Error('配置已变更，请核对云端任务')
  if(!r.ok)throw Error(result.error||'请求失败')
  return result
}
function download(name,href){
  const a=document.createElement('a');a.href=href;a.download=name;a.click()
}
$('cover').onclick=()=>download('SVA.png',canvas.toDataURL())
$('save').onclick=()=>download('SVA.txt','data:text/plain;charset=utf-8,'+encodeURIComponent([$('title').value,$('script').value,$('description').value].join('\n\n')))
function example(idea,audience){
  const seo=/询盘|独立站/.test(idea)
  return {title:seo?'独立站有流量却没询盘？':idea.slice(0,32),script:seo?'外贸网站有流量却没询盘？先用手机填一次表单，看看销售能不能收到邮件。':idea.slice(0,18)+'，先选一个案例，记录调整前后的变化。',description:idea+' #实操分享'}
}
let timer
function clearResult(){
  clearTimeout(timer)
  for(const id of ['mp4']){$(id).hidden=true;$(id).removeAttribute('href')}
  const v=document.querySelector('video');v.hidden=true;v.removeAttribute('src');v.load()
  $('status').textContent=''
}
$('task').oninput=clearResult
async function check(){
  clearResult()
  const id=draft().task
  if(!id)return
  try{
    const r=await api('status',{id})
    if(id!==draft().task)return
    $('status').textContent=['','等待执行','合成中','已完成，请及时保存','合成失败','已取消','已过期'][r.status]||'状态未知'
    if([1,2].includes(r.status))timer=setTimeout(check,15000)
    if(r.status===3){
      for(const [k,url] of [['mp4',r.url]])if(url){$(k).href=url;$(k).hidden=false}
      if(r.url){const v=document.querySelector('video');v.src=r.url;v.hidden=false}
    }
  }catch(e){$('status').textContent=e.message}
}
$('query').onclick=check
function configure(c){
  $('mode').textContent=c.text?'通义千问 · 在线配置':'模板试稿 · 免费'
  $('plan').disabled=false
  $('hint').textContent=c.text?'生成文案将使用百炼额度。':'当前使用内置模板，不调用 AI。'
  $('info').textContent=c.video?'视频按 0.30 元/秒估算，文案另计，以实际账单为准。':'打开右上角「API 设置」，解锁并启用视频生成。'
  $('render').disabled=!c.video; $('query').disabled=!c.text
  $('plan').onclick=async()=>{
    const {idea,audience}=draft(),duration=Number($('duration').value)
    if(!idea||!audience)return $('hint').textContent='请填写想法和受众'
    $('plan').disabled=true
    try{
      const d=c.text?await api('plan',{idea,audience,duration}):example(idea,audience)
      for(const key of ['title','script','description'])$(key).value=d[key]
      refresh();$('hint').textContent=c.text?'通义千问已生成文案，可编辑后合成。':'模板示例，可编辑后导出。'
    }catch(e){$('hint').textContent=e.message}finally{$('plan').disabled=false}
  }
  $('render').onclick=async()=>{
    const {title,script}=draft(),duration=Number($('duration').value)
    if(!title||!script)return $('status').textContent='请先填写标题和口播稿'
    if(script.length>duration*4)return $('status').textContent='台词超长，请缩短至 '+duration*4+' 字符以内'
    if(!confirm('提交 Wan 3.0 480P '+duration+' 秒口播，视频估算 '+(duration*0.3).toFixed(2)+' 元，实际以百炼账单为准。确认生成？'))return
    clearResult();$('render').disabled=true
    try{
      const {id}=await api('render',{title,script,duration,confirm:true})
      $('task').value=id;refresh();check()
    }catch(e){$('status').textContent=e.message+' 请先核对云端任务。'}
    finally{$('render').disabled=!Vault.current()?.video}
  }
}
Vault.init(credentials=>{
  clearResult()
  configure({text:!!credentials,video:credentials?.video})
  if(!credentials&&Vault.saved())$('mode').textContent='API 已锁定'
})
