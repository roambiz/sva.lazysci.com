const test=require('node:test')
const assert=require('node:assert/strict')
Object.assign(process.env,{SVA_PASSWORD:'temporary-test-password',WORKSPACE_ID:'ws-test',DASHSCOPE_API_KEY:'fake',WAN_ENABLED:'true'})
const server=require('./server')
test('Wan 480P test with mocked Bailian requests',async t=>{
  server.listen(0,'127.0.0.1')
  await require('node:events').once(server,'listening')
  t.after(()=>server.close())
  const base='http://127.0.0.1:'+server.address().port
  const headers={authorization:'Basic '+Buffer.from('sva:'+process.env.SVA_PASSWORD).toString('base64'),'content-type':'application/json','x-sva':'1'}
  const request=fetch
  const post=(url,data,credentials={key:"local-key",workspace:"ws-test",video:true})=>request(base+url,{headers,method:'POST',body:JSON.stringify({...data,credentials})})
  let calls=0
  t.mock.method(global,'fetch',async(url,opts)=>{
    assert.equal(opts.headers.Authorization,"Bearer local-key")
    assert.ok(url.startsWith('https://ws-test.cn-beijing.maas.aliyuncs.com/'))
    if(url.endsWith('/tasks/abc'))return Response.json({output:{task_status:'SUCCEEDED',video_url:'https://example.com/v.mp4'}})
    if(url.endsWith('/chat/completions'))return Response.json({choices:[{message:{content:JSON.stringify({title:'标题',script:'口播',description:'描述'})}}]})
    calls++
    assert.equal(opts.headers['X-DashScope-Async'],'enable')
    const data=JSON.parse(opts.body)
    assert.equal(data.model,'wan3.0-video')
    assert.deepEqual(data.parameters,{duration:10,ratio:'9:16',resolution:'480P',audio:true,watermark:true})
    return Response.json({output:{task_id:'abc'}})
  })
  assert.equal((await request(base)).status,401)
  const job={title:'标题',script:'口播',duration:10,confirm:true}
  assert.equal((await (await post('/plan',{idea:'测试',audience:'老板',duration:10})).json()).script,'口播')
  assert.equal((await post("/render",job,null)).status,400)
  for(const bad of [{duration:60},{confirm:false},{script:'长'.repeat(41)}])assert.equal((await post('/render',{...job,...bad})).status,400)
  for(let i=0;i<2;i++)assert.deepEqual(await (await post('/render',job)).json(),{id:'abc'})
  assert.equal(calls,1)
  assert.equal((await (await post('/status',{id:'abc'})).json()).status,3)
})
