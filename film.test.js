const {test}=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const shots=require('./film/shots.json')
test('18 shots and per-shot caption bounds',()=>{
 assert.equal(shots.length,18)
 assert.equal(shots.reduce((t,s)=>t+s.d,0),122)
 for(const s of shots){
  assert.ok(s.lines.length)
  for(const [start,end,line] of require('./film/edit').cues(s))assert.ok(start>=0&&end<=s.d&&end>start&&line.length<=17)
 }
})
test('mock provider: duplicate, ambiguous submission, recovery, render and download',{skip:!process.env.SVA_TEST_VIDEO},async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ep01-'))
 process.env.SVA_DATA=dir
 delete process.env.SVA_PASSWORD
 delete process.env.SVA_LOCAL
 const server=require('./server')
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const origin='http://127.0.0.1:'+server.address().port
 const real=global.fetch,clip=fs.readFileSync(process.env.SVA_TEST_VIDEO)
 let count=0,valid=0
 t.after(()=>{global.fetch=real;server.close();fs.rmSync(dir,{recursive:true,force:true})})
 global.fetch=async(url,opt)=>{
  if(url==='https://mock.invalid/video')return new Response(clip)
  if(url.includes('/tasks/'))return Response.json({output:{task_status:'SUCCEEDED',video_url:'https://mock.invalid/video'}})
  const data=JSON.parse(opt.body)
  count++
  if(data.model==='happywan'&&data.parameters.duration===shots[count-1].d&&data.input.media.every(m=>m.url.startsWith('data:image/jpeg;base64,')))valid++
  if(count===2)throw Error('lost response')
  return Response.json({output:{task_id:'task-'+count}})
 }
 const key='sk-sp-test.only.mock-key_123'
 const call=(action,b)=>real(origin+'/film/'+action,{method:'POST',headers:{origin,'Content-Type':'application/json','X-SVA':'1'},body:JSON.stringify(b)})
 const start=async recover=>(await call('start',{key,recover})).json()
 for(const invalid of ['', 'sk-wrong-type','sk-sp-******','sk-sp-test bad']){
  const response=await call('start',{key:invalid})
  assert.equal(response.status,400)
  assert.match((await response.json()).error,/未提交/)
 }
 assert.equal(count,0)
 const {ticket}=await start()
 assert.equal((await (await call('start',{key:' Bearer '+key+' '})).json()).ticket,ticket)
 await start()
 async function wait(){
  for(let i=0;i<1500;i++){
   const s=await (await call('status',{ticket})).json()
   if(!s.running)return s
   await new Promise(r=>setTimeout(r,200))
  }
  throw Error('timeout')
 }
 const paused=await wait()
 assert.equal(paused.uncertain,true)
 await start();assert.equal(count,2)
 await start('task-2')
 const done=await wait()
 assert.equal(done.done,true,done.msg)
 assert.equal(valid,18)
 assert.equal((await start()).done,true)
 assert.equal(count,18)
 for(const ext of ['mp4','srt']){
  const data=await (await call('EP01.'+ext,{ticket})).arrayBuffer()
  assert.ok(data.byteLength>1024)
 }
 assert.ok(!fs.readFileSync(path.join(dir,ticket,'state.json'),'utf8').includes(key))
})
