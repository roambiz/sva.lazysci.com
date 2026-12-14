const Vault=(()=>{
  const slot='sva.api.v1', el=id=>document.getElementById(id)
  const dialog=el('vault'), bytes=new TextEncoder()
  const saved=()=>localStorage.getItem(slot)
  let current=null,unlockKey,salt,notify,timeout,epoch=0
  function touch(){
    clearTimeout(timeout)
    if(current||unlockKey)timeout=setTimeout(lock,900000)
  }
  function reset(){
    epoch++
    el('gate').reset()
    el('settings').reset()
    el('settings').hidden=true
    el('gate').hidden=false
    el('feedback').textContent=''
    unlockKey=salt=null
  }
  function lock(){
    current=null
    reset()
    dialog.close()
    notify(null)
  }
  function open(){
    reset()
    const exists=!!saved()
    el('repeat').hidden=exists
    el('lock').hidden=!current
    el('erase').hidden=!exists
    el('explain').textContent=exists?'输入密码打开本机配置。忘记密码可清除后重新设置。':'首次使用请设置至少 10 位密码。密码只用于本机加密，请妥善保管。'
    el('unlock').textContent=exists?'解锁设置':'设置密码并继续'
    dialog.showModal()
    el('pass').focus()
  }
  async function unlock(){
    const password=el('pass').value,record=saved(),version=++epoch
    if(!crypto.subtle)throw Error('请使用 HTTPS 打开工作台')
    if(!record&&password!==el('again').value)throw Error('两次密码不一致')
    const data=record?JSON.parse(record):null
    const s=data?new Uint8Array(data.salt):crypto.getRandomValues(new Uint8Array(16))
    const material=await crypto.subtle.importKey('raw',bytes.encode(password),'PBKDF2',false,['deriveKey'])
    const k=await crypto.subtle.deriveKey({name:'PBKDF2',salt:s,iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
    const credentials=data?JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(data.iv)},k,new Uint8Array(data.cipher)))):null
    if(version!==epoch||saved()!==record)return
    salt=s;unlockKey=k
    el('gate').reset()
    el('gate').hidden=true
    el('settings').hidden=false
    el('secret').value=credentials?.key||''
    el('space').value=credentials?.workspace||''
    el('wan').checked=!!credentials?.video
    if(credentials){
      current=credentials
      notify(current)
      el('lock').hidden=false
    }
    touch()
  }
  async function save(){
    const version=epoch
    const credentials={key:el('secret').value.trim(),workspace:el('space').value.trim(),video:el('wan').checked}
    if(!/^[-a-zA-Z0-9._]+$/.test(credentials.key)||!/^[-a-zA-Z0-9]+$/.test(credentials.workspace))throw Error('请检查密钥和空间 ID，勿填网址')
    const iv=crypto.getRandomValues(new Uint8Array(12))
    const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},unlockKey,bytes.encode(JSON.stringify(credentials)))
    if(version!==epoch)return
    localStorage.setItem(slot,JSON.stringify({salt:[...salt],iv:[...iv],cipher:[...new Uint8Array(cipher)]}))
    current=credentials
    reset()
    dialog.close()
    notify(current)
    touch()
  }
  function bind(id,action){
    el(id).onsubmit=async event=>{
      event.preventDefault()
      const button=el(id).querySelector('button')
      button.disabled=true
      el('feedback').textContent=''
      try{await action()}catch(e){
        el('feedback').textContent=e.name==='Error'?e.message:'密码错误、配置损坏或浏览器存储不可用'
      }finally{button.disabled=false}
    }
  }
  function init(fn){
    notify=fn
    bind('gate',unlock);bind('settings',save)
    el('manage').onclick=open
    el('close').onclick=()=>dialog.close()
    dialog.onclose=reset
    el('lock').onclick=lock
    el('erase').onclick=()=>{
      if(confirm('清除本浏览器的 API 密钥、空间 ID 和配置密码？保留草稿。此操作不会撤销百炼密钥或取消已提交任务。')){
        localStorage.removeItem(slot)
        lock()
      }
    }
    window.addEventListener('storage',e=>{if(e.key===slot||e.key===null)lock()})
    window.addEventListener('pagehide',lock)
    for(const name of ['pointerdown','keydown'])document.addEventListener(name,touch)
    notify(null)
  }
  return {init,current:()=>current,saved}
})()
