const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const {pipeline}=require('node:stream/promises')
const shots=require('./shots.json'),{preflight,edit}=require('./edit')
const root=path.resolve(process.env.SVA_DATA||path.join(__dirname,'../.sva-data'))
const cloud='https://token-plan.cn-beijing.maas.aliyuncs.com/api/v1'
const active=new Map()
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
function fail(msg){throw Object.assign(Error(msg),{safe:true})}
const file=dir=>path.join(dir,'state.json')
function load(dir){
 return fs.existsSync(file(dir))?JSON.parse(fs.readFileSync(file(dir))):{count:0,msg:'等待开始'}
}
function save(dir,state){
 fs.writeFileSync(file(dir)+'.part',JSON.stringify(state),{mode:0o600})
 fs.renameSync(file(dir)+'.part',file(dir))
}
function payload(s){
 const media=s.refs.map(id=>({type:'reference_image',url:'data:image/jpeg;base64,'+fs.readFileSync(path.join(__dirname,'refs',id+'.jpg'),'base64')}))
 return {model:'happywan',input:{prompt:s.prompt,media},parameters:{reference_task_type:'reference',resolution:'720P',ratio:'16:9',duration:s.d,audio:true}}
}
async function request(key,id,body){
 const headers={Authorization:'Bearer '+key}
 if(!id)Object.assign(headers,{'Content-Type':'application/json','X-DashScope-Async':'enable'})
 const r=await fetch(cloud+(id?'/tasks/'+id:'/services/aigc/video-generation/video-synthesis'),{headers,method:id?'GET':'POST',body,redirect:'error',signal:AbortSignal.timeout(90000)})
 const data=await r.json()
 if(!r.ok||!data.output){
  const code=String(data.code||r.status).replace(/[^a-z0-9_.-]/gi,'').slice(0,60)
  const e=Error('百炼请求失败 '+code+'，请检查 Key、权限与额度。')
  e.safe=true;e.rejected=r.status>=400&&r.status<500
  throw e
 }
 return data.output
}
async function download(dir,n,url){
 if(new URL(url).protocol!=='https:')fail('视频链接无效')
 const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(180000)})
 if(!r.ok)fail('下载未完成，请续跑原任务')
 const tmp=path.join(dir,n+'.part')
 await pipeline(r.body,fs.createWriteStream(tmp))
 if(fs.statSync(tmp).size<1024)fail('视频文件不完整')
 fs.renameSync(tmp,path.join(dir,n+'.mp4'))
}
async function work(dir,key,state,ctl){
 const update=msg=>{state.msg=msg;save(dir,state)}
 try{
  update('检查剪辑环境')
  await preflight(dir)
  for(const s of shots.slice(state.count)) {
   if(ctl.stop){update('已暂停，已下载的镜头保留');return}
   const label=s.n+' · '+s.title
   if(!fs.existsSync(path.join(dir,s.n+'.mp4'))){
    if(!state.id){
     const body=JSON.stringify(payload(s))
     state.uncertain=true;update('提交 '+label)
     try{
      const o=await request(key,null,body)
      if(!/^[\w-]{4,150}$/.test(o.task_id||''))fail('未收到任务编号')
      state.id=o.task_id;state.uncertain=false;update('生成 '+label)
     }catch(e){if(e.rejected)state.uncertain=false;throw e}
    }
    let errors=0
    for(let poll=0;;poll++){
     if(poll>=720)fail('等待超时，点击续跑可继续查询')
     let o
     try{o=await request(key,state.id);errors=0}
     catch(e){if(e.rejected||++errors>=4)throw e;await sleep(10000);continue}
     if(o.task_status==='SUCCEEDED'){
      update('下载 '+label);await download(dir,s.n,o.video_url);break
     }
     if(['FAILED','CANCELED'].includes(o.task_status)){
      delete state.id;fail(label+' 生成失败，点击续跑将重新提交该镜并可能消耗额度')
     }
     if(!['PENDING','RUNNING'].includes(o.task_status))fail('请核对原任务状态，未重新提交')
     update((o.task_status==='RUNNING'?'生成中 ':'排队中 ')+label)
     await sleep(10000)
    }
   }
   state.count++;delete state.id;update('完成 '+label)
  }
  key=null
  await edit(dir,update)
  state.done=true;update('成片已完成')
 }catch(e){
  update(state.uncertain?'提交结果未知，为避免重复扣费已停止。核对百炼记录后填入原任务编号。':e.safe?e.message:state.count===18?'剪辑失败，请检查音轨、磁盘和 FFmpeg 后续跑':state.id?'查询或下载中断，可续跑原任务':'检查 FFmpeg 安装、素材和目录写入权限')
 }finally{active.delete(dir)}
}
module.exports=async function api(req,res,url){
 const json=(data,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
 res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
 res.setHeader('Referrer-Policy','no-referrer')
 try{
  if(req.method==='GET'){
   const name={'/film':'index.html','/film/':'index.html','/film/ui.js':'ui.js'}[url]
   if(name||/^\/film\/refs\/(0[1-9]|1[0-8]|cast[012])\.jpg$/.test(url)){
    const data=fs.readFileSync(path.join(__dirname,name||url.slice(6)))
    res.writeHead(200,{'Content-Type':!name?'image/jpeg':name==='ui.js'?'text/javascript; charset=utf-8':'text/html; charset=utf-8'})
    return res.end(data)
   }
   if(url==='/film/shots')return json(shots.map(({n,title,d})=>({n,title,d})))
  }
  if(req.method!=='POST'||req.headers['x-sva']!=='1'||req.headers['content-type']!=='application/json')return json({},403)
  if(!req.headers.origin||new URL(req.headers.origin).host!==req.headers.host||(!req.headers.origin.startsWith('https://')&&!/^127\.0\.0\.1:\d+$/.test(req.headers.host)))return json({error:'请通过 HTTPS 或本机地址访问'},403)
  let raw=''
  for await(const chunk of req){raw+=chunk;if(raw.length>2048)return json({},413)}
  let {key,ticket,recover}=JSON.parse(raw)
  if(url==='/film/start'){
   key=typeof key==='string'?key.trim().replace(/^Bearer\s+/i,'').trim():''
   if(!key)return json({error:'输入框为空，请粘贴完整的 Token Plan Key。本次未提交。'},400)
   if(!key.startsWith('sk-sp-'))return json({error:'请使用 sk-sp- 开头的 Token Plan 专属 Key。本次未提交。'},400)
   if(!/^sk-sp-[a-zA-Z0-9_.-]{6,1024}$/.test(key))return json({error:'请检查是否复制了引号、空格或脱敏星号。本次未提交。'},400)
   ticket=crypto.createHash('sha256').update('sva-ep01-v1:'+key).digest('hex')
  }
  if(typeof ticket!=='string'||!/^[a-f0-9]{64}$/.test(ticket))return json({},403)
  const dir=path.join(root,ticket)
  const state=load(dir)
  if(url==='/film/start'&&!state.done&&!active.has(dir)){
   if(active.size>=2)return json({error:'队列繁忙，请稍后再试'},429)
   if(state.uncertain){
    if(!/^[\w-]{4,150}$/.test(recover||''))return json({ticket,...state,running:false})
    if(recover!=='RETRY')state.id=recover
    state.uncertain=false
   }
   fs.mkdirSync(dir,{recursive:true,mode:0o700})
   const ctl={stop:false};active.set(dir,ctl)
   work(dir,key,state,ctl).catch(()=>active.delete(dir))
  }
  if(url==='/film/pause'&&active.has(dir))active.get(dir).stop=true
  if(state.done&&['/film/EP01.mp4','/film/EP01.srt'].includes(url)){
   const name=path.basename(url),src=path.join(dir,name)
   res.writeHead(200,{'Content-Disposition':'attachment; filename='+name,'Content-Type':name.endsWith('mp4')?'video/mp4':'application/octet-stream','Content-Length':fs.statSync(src).size})
   return await pipeline(fs.createReadStream(src),res)
  }
  json({...state,ticket,running:active.has(dir),stopping:active.get(dir)?.stop})
 }catch{if(!res.headersSent)json({error:'请求异常，请检查服务和存储状态'},500)}
}
