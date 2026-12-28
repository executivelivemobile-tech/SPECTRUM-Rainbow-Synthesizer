"""Testes integrados. Inicie o servidor antes da suíte."""
import os,json,wave,tempfile,array
from pathlib import Path
from playwright.sync_api import sync_playwright
url=os.environ.get('URL','http://127.0.0.1:3000/')
with sync_playwright() as pw,tempfile.TemporaryDirectory() as td:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':1280,'height':800})
 page.set_default_timeout(8000)
 errors=[]
 page.on('pageerror',lambda err:errors.append(str(err)))
 page.on('console',lambda m: print(m.text[:200]) if m.type=='error' else None)
 page.goto(url)
 def click(k):
  page.locator('[data-a="'+k+'"]:visible').last.click()
 def download(k,ext):
  with page.expect_download(timeout=30000) as res: click(k)
  path=Path(td)/('out.'+ext)
  res.value.save_as(path)
  return path
 def project():
  page.wait_for_timeout(500)
  return page.evaluate("JSON.parse(localStorage.getItem('spectrum.v1')).project")
 page.wait_for_selector('#camera')
 assert page.locator('.note').count()==10
 page.click('[data-m=free]')
 print('Superfícies, escalas e timbres')
 for i in range(7):
  page.select_option('[data-k=space]',str(i))
  page.mouse.click(492,350)
  page.wait_for_timeout(90)
 page.select_option('[data-k=space]','0')
 for i in range(12):
  page.select_option('[data-k=preset]',str(i))
  page.keyboard.down('a')
  page.wait_for_timeout(90)
  page.keyboard.up('a')
 page.select_option('[data-k=preset]','0')
 assert not errors,errors
 click('synth')
 for i in [1,2,3,0]:
  click('tab-'+str(i))
  click('audition')
 click('close')
 click('assist')
 page.select_option('[data-k=harmony]','Tríade')
 click('close')
 click('record')
 page.keyboard.down('s')
 page.wait_for_timeout(400)
 page.keyboard.up('s')
 page.mouse.move(390,355)
 page.mouse.down()
 page.mouse.move(402,250,steps=6)
 page.mouse.up()
 click('record')
 click('play')
 obj=project()
 events=obj['tracks'][0]['events']
 print('Notas e automação',[(e['start'],e['notes'],len(e['auto'])) for e in events])
 assert events[0]['notes']==[50,53,57] and any(e['auto'] for e in events)
 click('loops')
 click('track-1')
 click('tab-1')
 click('pattern')
 assert len(project()['tracks'][1]['events'])==26
 click('undo')
 assert not project()['tracks'][1]['events']
 click('redo')
 click('tab-2')
 click('store-0')
 click('tab-0')
 click('muteT-0')
 click('solo-1')
 click('tab-2')
 click('recall-0')
 click('tab-0')
 assert not project()['tracks'][0]['mute']
 click('edit-0-0')
 click('transposeUp')
 click('loops')
 click('close')
 click('projects')
 saved=download('save','json')
 assert json.loads(saved.read_text())['project']['tracks'][0]['events'][0]['notes']==[51,54,58]
 audio=download('wav','wav')
 mid=download('mid','mid').read_bytes()
 assert mid.startswith(b'MThd') and mid.endswith(bytes([255,47,0])) and int.from_bytes(mid[18:22],'big')==len(mid)-22
 with wave.open(str(audio)) as wav:
  assert (wav.getnframes(),wav.getframerate(),wav.getnchannels())==(176400,44100,2)
  data=array.array('h',wav.readframes(176400));peak=max(map(abs,data))
  print('WAV pico',peak,'MIDI bytes',len(mid))
  assert 500<peak<32767
 click('new')
 click('confirm')
 assert not project()['tracks'][0]['events']
 page.set_input_files('#file',saved)
 assert project()==json.loads(saved.read_text())['project']
 page.reload()
 assert project()==json.loads(saved.read_text())['project']
 assert not errors,errors
 click('projects')
 click('demo')
 page.wait_for_selector('#songProgress')
 click('stopSong')
 assert project()==json.loads(saved.read_text())['project']
 click('editSong-demo')
 page.wait_for_function("document.getElementById('bpm').value==='102'")
 assert page.get_attribute('#play','aria-label')=='Reproduzir'
 click('loops')
 click('undo')
 click('close')
 assert project()==json.loads(saved.read_text())['project']
 print('Persistência, exemplo e exportação OK')
 click('synth')
 click('tab-2')
 page.select_option('[data-k=blend]','3')
 click('audition')
 click('close')
 click('assist')
 click('tab-1')
 page.select_option('[data-k=tempo]','Estrita')
 page.select_option('[data-k=arp]','Pendular')
 click('close')
 before=len(project()['tracks'][0]['events'])
 click('record')
 page.keyboard.down('a')
 page.wait_for_timeout(650)
 page.keyboard.up('a')
 click('record')
 click('play')
 after=project()['tracks'][0]['events']
 assert len(after)>=before+3 and len(after[-1]['notes'])==1
 print('Mistura e arpejo sincronizado OK')
 print('Energia por timbre')
 energies=page.evaluate("""async()=>{
 const {initial,presets}=await import('./music.js'),{render}=await import('./audio.js')
 const p=initial();p.bars=1;let arr=[]
 for(let patch of presets){
 p.patch=patch
 p.tracks[0].events=[{start:0,notes:[patch.engine==='Bateria'?36:60],x:.84,m:patch.morph,patch,auto:[],dur:.8}]
 const pcm=new Int16Array(await (await render(p)).arrayBuffer(),44)
 let rms=Math.sqrt(pcm.reduce((s,x)=>s+x*x,0)/pcm.length)
 arr.push([patch.name,rms.toFixed(1)])
 }
 return arr
 }""")
 print(energies)
 assert all(float(x)>30 for _,x in energies)
 print('Pinça, histerese e desligamento')
 assert page.evaluate("""async()=>{
 const {Camera}=await import('./camera.js'),{initial}=await import('./music.js')
 let held=new Map(),count=0
 const cam=new Camera(initial(),{held,offAll:()=>held.clear(),up:k=>held.delete(k),down:(k,i)=>{held.set(k,{i});count++},mod:()=>{}},{hit:()=>3},()=>{},()=>{})
 const frame=(n,time)=>{const pts=Array.from({length:21},()=>({x:.5,y:.5,z:0}));pts[9].y=.3;pts[4].x=.5+n*.2;cam.process([{side:'Direita',pts}],time)}
 frame(.1,100);if(held.size)return false
 frame(.1,165);if(!held.size)return false
 frame(.4,200);if(!held.size)return false
 cam.process([],400);if(held.size)return false
 frame(.1,600);frame(.1,690);if(!held.size)return false
 cam.stop();return !held.size&&count===2
 }""")
 for w,h in [(320,680),(360,740),(390,844),(768,960),(900,700),(1024,768),(1440,900)]:
  page.set_viewport_size(dict(width=w,height=h))
  assert page.evaluate('document.body.scrollWidth')<=w,w
 assert not errors,errors
 print('Todos os testes passaram')
 browser.close()

