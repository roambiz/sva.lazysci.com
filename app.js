const $=id=>document.getElementById(id)
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d')
const fields=['idea','audience','title','script','description','task']
function draft(){return Object.fromEntries(fields.map(k=>[k,$(k).value.trim()]))}
function refresh(){
  const d=draft()
  localStorage.sva=JSON.stringify(d)
  $('count').textContent=d.script.length+' / 500 字符'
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
const saved=JSON.parse(localStorage.sva||'{}')
for(const k of fields)if(k in saved)$(k).value=saved[k]
document.addEventListener('input',refresh)
refresh()
async function api(path,data){
  const r=await fetch('/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-SVA':'1'},body:JSON.stringify(data)})
  const result=await r.json()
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
  return seo?{title:'独立站有流量却没询盘？先查这三处',script:'如果你是'+audience+'，先别急着加广告预算。打开一条带来访问的搜索词，看看对方是想采购，还是只想找教程。再用手机打开对应页面，十秒内能找到规格、起订量和交期吗？最后，用海外客户的身份试着发一次询盘，从提交表单到销售收到邮件，逐步确认。先把卡住的那一步修好，再比较下一周的有效询盘。',description:'从搜索词、落地页到表单，自己走一次采购流程。#外贸独立站 #询盘'}:
  {title:(idea.slice(0,32)+'，第一步怎么做？'),script:'今天和'+audience+'聊聊'+idea.slice(0,60)+'。先写下最想改善的一个结果，再找一个最近遇到的具体案例。记录改变前的数据，只调整一个环节，一周后用同样的指标再看一次。',description:idea+' #实操分享'}
}
let timer
function clearResult(){
  clearTimeout(timer)
  for(const id of ['mp4','subs']){$(id).hidden=true;$(id).removeAttribute('href')}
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
      for(const [k,url] of [['mp4',r.url],['subs',r.subs]])if(url){$(k).href=url;$(k).hidden=false}
      if(r.url){const v=document.querySelector('video');v.src=r.url;v.hidden=false}
    }
  }catch(e){$('status').textContent=e.message}
}
$('query').onclick=check
fetch('/config').then(r=>r.json()).then(c=>{
  $('mode').textContent=c.text?'通义千问 · 在线配置':'模板试稿 · 免费'
  $('plan').disabled=false
  $('hint').textContent=c.text?'生成文案将使用百炼额度。':'当前使用内置模板，不调用 AI。'
  $('info').textContent=c.video?'阿里云 2D 数字人 · 按实际套餐计费':'合成未启用，请配置阿里云数字人。'
  $('render').disabled=$('query').disabled=!c.video
  $('plan').onclick=async()=>{
    const {idea,audience}=draft()
    if(!idea||!audience)return $('hint').textContent='请填写想法和受众'
    $('plan').disabled=true
    try{
      const d=c.text?await api('plan',{idea,audience}):example(idea,audience)
      for(const key of ['title','script','description'])$(key).value=d[key]
      refresh();$('hint').textContent=c.text?'通义千问已生成文案，可编辑后合成。':'模板示例，可编辑后导出。'
    }catch(e){$('hint').textContent=e.message}finally{$('plan').disabled=false}
  }
  $('render').onclick=async()=>{
    const {title,script}=draft()
    if(!title||!script)return $('status').textContent='请先填写标题和口播稿'
    if(!confirm('将当前稿件提交阿里云合成，可能产生费用。确认提交？'))return
    clearResult();$('render').disabled=true
    try{
      const {id}=await api('render',{title,script,confirm:true})
      $('task').value=id;refresh();check()
    }catch(e){$('status').textContent=e.message+' 请先核对云端任务。'}
    finally{$('render').disabled=false}
  }
}).catch(()=> $('mode').textContent='服务连接失败，请刷新')
