const http=require('node:http')
const fs=require('node:fs')
const crypto=require('node:crypto')
const createCloud=require('./aliyun')
const jobs=new Map()
const password=process.env.SVA_PASSWORD
const hash=x=>crypto.createHash('sha256').update(x).digest()
const assets={'/vault.js':['vault.js','text/javascript'],'/':['index.html','text/html'],'/app.js':['app.js','text/javascript'],'/style.css':['style.css','text/css']}
const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','private, no-store')
  res.setHeader('X-Robots-Tag','noindex')
  res.setHeader('Content-Security-Policy',"default-src 'self'; media-src https:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'")
  function send(status,data){
    res.writeHead(status,{'Content-Type':'application/json'})
    res.end(JSON.stringify(data))
  }
  if(process.env.SVA_LOCAL && req.headers.host!=='127.0.0.1:'+(process.env.PORT||3000))return send(403,{})
  const path=req.url.split('?')[0]
  if(path==='/health') return send(200,{ok:true})
  if(password && !crypto.timingSafeEqual(hash(req.headers.authorization||''),hash('Basic '+Buffer.from('sva:'+password).toString('base64')))){
    res.setHeader('WWW-Authenticate','Basic realm="SVA"')
    return send(401,{error:'需要登录'})
  }
  if(path==='/film'||path.startsWith('/film/'))return require('./film/api')(req,res,path)
  if(req.method==='GET' && Object.hasOwn(assets,path)){
    const [file,type]=assets[path]
    res.writeHead(200,{'Content-Type':type+'; charset=utf-8'})
    return res.end(fs.readFileSync(__dirname+'/'+file))
  }
  if(path==='/config') return send(200,{storage:'browser',version:'0.3'})
  if(req.method!=='POST'||req.headers['content-type']!=='application/json'||req.headers['x-sva']!=='1')return send(404,{})
  let raw='',body
  try{
    req.setEncoding('utf8')
    for await(const chunk of req){raw+=chunk;if(raw.length>5000)return send(413,{})}
    body=JSON.parse(raw)||{}
  }catch{return send(400,{})}
  const valid=(v,n)=>typeof v==='string'&&v.trim()&&v.length<=n
  const {idea,audience,title,script,id,duration}=body
  const {key:token,workspace,video}=body.credentials||{}
  if(!valid(token,512)||!/^[-a-zA-Z0-9._]+$/.test(token)||!valid(workspace,120)||!/^[-a-zA-Z0-9]+$/.test(workspace))return send(400,{error:'请解锁本机 API 配置'})
  const cloud=createCloud({key:token,workspace})
  const allowed=[10,15,30].includes(duration)
  try{
    if(path==='/plan' && allowed && valid(idea,200)&&valid(audience,80))return send(200,await cloud.plan(idea,audience,duration))
    if(path==='/status' && valid(id,150)&&/^[A-Za-z0-9_-]+$/.test(id))return send(200,await cloud.check(id))
    if(path==='/render' && video===true && valid(title,64)&&allowed&&valid(script,duration*4)&&!/[<>]/.test(script)&&body.confirm===true){
      const key=hash(JSON.stringify([token,workspace,script,duration])).toString('hex')
      if(!jobs.has(key)){
        const pending=cloud.submit(title,script,duration)
        if(jobs.size>=500)jobs.delete(jobs.keys().next().value)
        jobs.set(key,pending)
        pending.catch(err=>{if(err.providerCode)jobs.delete(key)})
        setTimeout(()=>jobs.delete(key),86400000).unref()
      }
      return send(200,await jobs.get(key))
    }
    send(400,{error:'请检查输入、API 配置及合成确认状态，口播只支持纯文本。'})
  }catch(err){send(502,{error:err.providerCode?'百炼返回 '+err.providerCode+'，请检查模型权限、空间及余额。':path==='/render'?'提交结果未知，请先到阿里云核对任务，避免重复收费。':'云端请求失败，请检查权限、地域、额度或任务编号。'})}
})
if(require.main===module) server.listen(Number(process.env.PORT||3000),process.env.SVA_LOCAL?'127.0.0.1':'0.0.0.0')
module.exports=server

