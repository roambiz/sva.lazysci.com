const test=require('node:test')
const assert=require('node:assert/strict')
process.env.SVA_PASSWORD='temporary-test-password'
const cloud=require('./aliyun')
const sdk=require('@alicloud/avatar20220130')
const server=require('./server')
test('auth, draft, render deduplication and signed SDK request shape',async t=>{
  server.listen(0,'127.0.0.1')
  await require('node:events').once(server,'listening')
  t.after(()=>server.close())
  const base='http://127.0.0.1:'+server.address().port
  const headers={authorization:'Basic '+Buffer.from('sva:'+process.env.SVA_PASSWORD).toString('base64'),'content-type':'application/json','x-sva':'1'}
  const post=(url,data)=>fetch(base+url,{headers,method:'POST',body:JSON.stringify(data)})
  assert.equal((await fetch(base)).status,401)
  assert.equal((await fetch(base+'/health')).status,200)
  assert.equal((await fetch(base,{headers})).status,200)
  cloud.config.video=true
  assert.equal((await post('/render',{title:'标题',script:'内容'})).status,400)
  process.env.AVATAR_ENDPOINT='avatar.example.aliyuncs.com'
  let calls=0
  sdk.default.prototype.callApi=async(params,req)=>{
    if(params.action==='GetVideoTaskInfo')return {body:{Data:{Status:'3',TaskResult:{VideoUrl:'https://example.org/v.mp4'}}}}
    calls++
    assert.equal(JSON.parse(req.query.VideoInfo).SubtitleEmbedded,true)
    return {body:{Data:{TaskUuid:'abc'}}}
  }
  for(let i=0;i<2;i++)assert.deepEqual(await (await post('/render',{title:'标题',script:'内容',confirm:true})).json(),{id:'abc'})
  assert.equal(calls,1)
  assert.equal((await (await post('/status',{id:'abc'})).json()).status,3)
})
