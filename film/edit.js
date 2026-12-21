const fs=require('node:fs'),path=require('node:path')
const run=require('node:util').promisify(require('node:child_process').execFile)
const shots=require('./shots.json')
async function ff(cwd,args){
 const exe=process.env.FFMPEG_PATH||require('@ffmpeg-installer/ffmpeg').path
 return run(exe,['-nostdin','-y','-hide_banner','-loglevel','error',...args],{cwd,timeout:600000,windowsHide:true})
}
function cues(s){
 const parts=s.lines.flatMap(l=>{
  const out=[]
  while(l.length>17){
   let i=17
   while(i>7&&!/[，！？。…]/.test(l[i-1]))i--
   if(i===7)i=16
   out.push(l.slice(0,i));l=l.slice(i)
  }
  return [...out,l]
 })
 let t=.13
 return parts.map(line=>{
  const a=t;t+=(s.d-.32)*line.length/s.lines.join('').length
  return [a,t,line]
 })
}
function stamp(t,ass=false){
 const v=new Date(Math.round(t*1000)).toISOString().slice(11,23)
 return ass?v.slice(1,-1):v.replace('.',',')
}
function overlay(s){
 const header='[Script Info]\nScriptType: v4.00+\nPlayResX: 1280\nPlayResY: 720\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding\nStyle: Default,Noto Sans CJK SC,52,&H00FFFFFF,&H00FFFFFF,&H00141210,&H88000000,0,0,0,0,100,100,0,0,1,2,1,2,40,40,52,1\n[Events]\nFormat: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text\n'
 const arr=cues(s)
 if(s.tag)arr.push([.3,s.d-.2,'{\\an8\\fs34\\c&H79DFFF&}'+s.tag])
 if(s.n==='18')arr.push([s.d,s.d+1,'{\\an5\\fs58}决计营销   外贸 SEO'])
 return header+arr.map(([a,b,l])=>'Dialogue: 0,'+stamp(a,true)+','+stamp(b,true)+',Default,,0,0,0,,'+l).join('\n')+'\n'
}
async function preflight(dir){
 fs.mkdirSync(path.join(dir,'fonts'),{recursive:true})
 fs.copyFileSync(path.join(__dirname,'sub.otf'),path.join(dir,'fonts/sub.otf'))
 fs.writeFileSync(path.join(dir,'test.ass'),overlay(shots[0]))
 await ff(dir,['-f','lavfi','-i','color=s=320x180:d=0.5','-vf','ass=test.ass:fontsdir=fonts','-c:v','libx264','-f','null','-'])
}
async function edit(dir,progress){
 let offset=0,subs=[],list=[]
 for(const s of shots){
  progress('剪辑与字幕 · '+s.n+'/18')
  const n=s.n,d=s.d+Number(n==='18')
  for(const [a,b,l] of cues(s))subs.push((subs.length+1)+'\n'+stamp(offset+a)+' --> '+stamp(offset+b)+'\n'+l)
  offset+=d
  list.push("file 'cut"+n+".mp4'\nduration "+d)
  if(fs.existsSync(path.join(dir,'cut'+n+'.mp4')))continue
  fs.writeFileSync(path.join(dir,n+'.ass'),overlay(s))
  const vf='scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=24,trim=duration='+s.d+',setpts=PTS-STARTPTS,tpad=stop=72:stop_mode=clone,'+(n==='18'?'drawbox=color=black:t=fill:enable=gte(t\\,5),':'')+'ass='+n+'.ass:fontsdir=fonts'
  await ff(dir,['-i',n+'.mp4','-map','0:v:0','-map','0:a:0','-vf',vf,'-af','aresample=48000,atrim=duration='+s.d+',asetpts=PTS-STARTPTS,afade=t=out:st='+(s.d-.08)+':d=0.08,apad','-t',String(d),'-c:v','libx264','-threads','2','-crf','19','-preset','veryfast','-pix_fmt','yuv420p','-c:a','aac','-ac','2','-b:a','160k','tmp.mp4'])
  fs.renameSync(path.join(dir,'tmp.mp4'),path.join(dir,'cut'+n+'.mp4'))
 }
 fs.writeFileSync(path.join(dir,'list.txt'),list.join('\n'))
 fs.writeFileSync(path.join(dir,'EP01.srt'),'\ufeff'+subs.join('\n\n'))
 await ff(dir,['-f','concat','-safe','1','-i','list.txt','-c','copy','-movflags','+faststart','result.mp4'])
 fs.renameSync(path.join(dir,'result.mp4'),path.join(dir,'EP01.mp4'))
}
module.exports={preflight,edit,cues}
