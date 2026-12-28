"""Ensaios do instrumento em Chromium. URL também pode apontar para o portátil."""
import os,json,tempfile,struct,array,math
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw,tempfile.TemporaryDirectory() as tmp:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
 pg=browser.new_page(viewport={'width':1280,'height':800},has_touch=True)
 pg.set_default_timeout(10000)
 errors=[]
 pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.on('console',lambda msg:print(msg.text[:220]) if msg.type=='error' else None)
 pg.goto(os.getenv('URL','http://127.0.0.1:3000/'))
 def click(cmd):pg.click('[data-m="'+cmd+'"]')
 def change(cmd,val):pg.select_option('[data-move="'+cmd+'"]:visible >> nth=-1',val)
 def snapshot():
  pg.wait_for_timeout(530)
  return pg.evaluate("JSON.parse(localStorage.getItem('spectrum.v1')).project")
 def download(cmd):
  with pg.expect_download(timeout=30000) as d:pg.click('[data-a='+cmd+']')
  path=Path(tmp)/cmd
  d.value.save_as(path)
  return path
 pg.wait_for_selector('[data-m=shared].chosen')
 assert pg.locator('[data-block]').count()==16
 change('pattern','Limpar')
 pg.locator('[data-block="2"]').tap()
 assert pg.locator('#steps .attack').count()==1
 a=pg.locator('[data-block="0"]').bounding_box()
 b=pg.locator('[data-block="7"]').bounding_box()
 pg.mouse.move(a['x']+5,a['y']+5)
 pg.mouse.down()
 pg.mouse.move(b['x']+5,b['y']+5,steps=9)
 pg.mouse.up()
 assert pg.locator('#steps .tie').count()==7
 assert not snapshot()['tracks'][0]['events']
 pg.click('#record')
 pg.wait_for_timeout(400)
 pg.click('#record')
 pg.click('#play')
 assert not snapshot()['tracks'][0]['events']
 print('OK · toque, arraste e silêncio sem dedos')
 change('pattern','Contínuo')
 field=pg.locator('#field').bounding_box()
 def move(x,y,steps=1):
  pg.mouse.move(field['x']+x*field['width'],field['y']+y*field['height'],steps=steps)
 pg.keyboard.down('a')
 move(.25,.70)
 pg.mouse.down()
 pg.keyboard.press('Space')
 pg.wait_for_timeout(260)
 assert pg.locator('#markers .hit').count()==2
 move(.45,.3,steps=12)
 pg.mouse.up()
 pg.keyboard.up('a')
 pg.click('#play')
 pg.keyboard.down('a')
 pg.click('#record')
 pg.wait_for_timeout(450)
 pg.keyboard.up('a')
 pg.click('#record')
 pg.click('#play')
 ev=snapshot()['tracks'][0]['events']
 assert len(ev)==1 and ev[0]['notes']==[48],ev
 print('OK · duas vozes ao vivo e captura de ataque na camada')
 click('options')
 click('capture')
 move(.12,.40);pg.mouse.down()
 move(.82,.68,steps=27)
 pg.wait_for_timeout(440)
 pg.mouse.up()
 pg.wait_for_selector('[data-m=live]')
 pg.click('#play')
 p=snapshot()
 assert len(p['vibe']['take'])==256
 assert len(p['tracks'][0]['events'])==1
 assert any(row for row in p['vibe']['take'])
 assert 'pts' not in json.dumps(p['vibe'])
 click('options')
 change('reverse','true')
 change('speed','2')
 change('magnet','1')
 pg.click('[data-a=close]')
 assert pg.locator('[data-m=demo]').is_visible()
 click('fingers')
 change('lane','6')
 click('options')
 change('preset','4');change('shift','-1')
 pg.click('[data-a=close]')
 change('pattern','Pulso')
 change('lane','1')
 change('pattern','Fluxo')
 s=snapshot()
 assert s['vibe']['lanes'][6]['preset']==4 and s['vibe']['lanes'][6]['shift']==-1
 assert s['vibe']['reverse'] and s['vibe']['speed']==2
 assert s['vibe']['lanes'][6]['cells']!=s['vibe']['lanes'][1]['cells']
 print('OK · trajetória, inversão, velocidade e dois padrões')
 saved=download('save')
 pg.reload()
 pg.wait_for_selector('[data-m=fingers].chosen')
 assert snapshot()==s
 corrupt=json.loads(saved.read_text())
 corrupt['project']['vibe']['take']=[[[12,0,1]]]
 pg.set_input_files('#file',{'name':'bad.json','mimeType':'application/json','buffer':json.dumps(corrupt).encode()})
 assert snapshot()==s
 pg.set_input_files('#file',{'name':'ok.json','mimeType':'application/json','buffer':saved.read_bytes()})
 assert snapshot()==s
 click('demo')
 pg.wait_for_selector('#markers .hit')
 pg.click('#play')
 assert snapshot()==s
 click('demo')
 click('options')
 click('print')
 pg.click('#play')
 notes=snapshot()['tracks'][0]['events']
 assert len(notes)>5 and any(pt['b'] for e in notes for pt in e['auto'])
 pg.click('[data-a=projects]')
 for fmt in ['wav24','wav32','mid']:
  data=download(fmt).read_bytes()
  if fmt=='mid':
   assert data.startswith(b'MThd') and len(data)>200
   continue
  bits=struct.unpack_from('<H',data,34)[0]
  tag=struct.unpack_from('<H',data,20)[0]
  samples=176400*2
  assert bits==int(fmt[3:]) and tag==(3 if bits==32 else 1)
  assert len(data)==(56 if bits==32 else 44)+samples*(bits//8)
  if bits==32:
   pcm=array.array('f',data[56:])
   assert all(map(math.isfinite,pcm)) and .01<max(map(abs,pcm))<1
   print('WAV estéreo · pico float',max(map(abs,pcm)))
  else:
   assert any(data[44:])
 pg.click('[data-a=close]')
 print('OK · projeto, arquivo inválido, fixação, WAV 24/32 e MIDI')
 for width in [320,360,390,768,900,1024,1280]:
  pg.set_viewport_size({'width':width,'height':780})
  assert pg.evaluate('document.body.scrollWidth')<=width,width
  click('options')
  assert pg.evaluate("document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth+1"),width
  pg.click('[data-a=close]')
 assert not errors,errors
 print('OK · larguras de 320 a 1280 px')
 browser.close()
