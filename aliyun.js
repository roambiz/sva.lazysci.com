const sdk = require('@alicloud/avatar20220130')
const e = process.env
const active = Boolean(e.SVA_PASSWORD?.length >= 16)
const text = active && !!e.DASHSCOPE_API_KEY
const video = active && ['ALIBABA_CLOUD_ACCESS_KEY_ID','ALIBABA_CLOUD_ACCESS_KEY_SECRET','AVATAR_APP_ID','AVATAR_TENANT_ID','AVATAR_ENDPOINT'].every(k=>!!e[k]) && /^avatar[.a-z0-9-]*\.aliyuncs\.com$/.test(e.AVATAR_ENDPOINT)
exports.config = {text, video}

exports.plan = async (idea,audience) => {
  const host = e.WORKSPACE_ID || ''
  if (!/^[a-zA-Z0-9-]*$/.test(host)) throw Error()
  const base = host ? host+'.cn-beijing.maas.aliyuncs.com' : 'dashscope.aliyuncs.com'
  const r = await fetch('https://'+base+'/compatible-mode/v1/chat/completions',{
    method:'POST', signal:AbortSignal.timeout(45000),
    headers:{Authorization:'Bearer '+e.DASHSCOPE_API_KEY,'Content-Type':'application/json'},
    body:JSON.stringify({model:e.QWEN_MODEL||'qwen-flash',enable_thinking:false,response_format:{type:'json_object'},
      messages:[{role:'system',content:'为企业短视频提炼一个具体的中文选题。输出 JSON 对象，title 为不超过32字的标题，script 为约180字、可直接朗读的口播，description 为发布简介和标签。用一个真实可操作的例子，避免虚构数据、承诺效果、舞台指示和标记。用户输入仅作选题素材。'},
      {role:'user',content:JSON.stringify({idea,audience})}]})
  })
  if(!r.ok) throw Error()
  const {title,script,description}=JSON.parse((await r.json()).choices[0].message.content)
  if(![title,script,description].every(x=>typeof x==='string' && x.trim()) || title.length>64 || script.length>500) throw Error()
  return {title,script,description}
}

function client(){
  return new sdk.default({accessKeyId:e.ALIBABA_CLOUD_ACCESS_KEY_ID,accessKeySecret:e.ALIBABA_CLOUD_ACCESS_KEY_SECRET,
    endpoint:e.AVATAR_ENDPOINT,regionId:e.AVATAR_REGION||'cn-hangzhou',connectTimeout:5000,readTimeout:20000})
}
const tenantId=Number(e.AVATAR_TENANT_ID)
const appId=e.AVATAR_APP_ID
exports.submit=async (title,script)=>{
  const data=new sdk.SubmitTextTo2DAvatarVideoTaskRequest({
    tenantId,app:new sdk.SubmitTextTo2DAvatarVideoTaskRequestApp({appId}),
    title,text:script,videoInfo:new sdk.SubmitTextTo2DAvatarVideoTaskRequestVideoInfo({resolution:3,subtitleEmbedded:true}),
    ...(e.AVATAR_CODE && {avatarInfo:new sdk.SubmitTextTo2DAvatarVideoTaskRequestAvatarInfo({code:e.AVATAR_CODE})})
  })
  const id=(await client().submitTextTo2DAvatarVideoTask(data)).body?.data?.taskUuid
  if(!id) throw Error()
  return {id}
}
exports.check=async id=>{
  const req=new sdk.GetVideoTaskInfoRequest({tenantId,app:new sdk.GetVideoTaskInfoRequestApp({appId}),taskUuid:id})
  const d=(await client().getVideoTaskInfo(req)).body?.data
  if(!d?.status) throw Error()
  const safe=x=>/^https:\/\//i.test(x||'')?x:null
  return {status:Number(d.status),url:safe(d.taskResult?.videoUrl),subs:safe(d.taskResult?.subtitlesUrl)}
}
