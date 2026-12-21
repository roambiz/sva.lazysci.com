process.env.SVA_LOCAL='1'
const port=Number(process.env.PORT||18737)
process.env.PORT=String(port)
require('./server').listen(port,'127.0.0.1',()=>{
 const url='http://127.0.0.1:'+port+'/film'
 console.log(url+'  Keep this window open.')
 if(process.platform==='win32')require('node:child_process').execFile('explorer.exe',[url],()=>{})
})
