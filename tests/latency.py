"""Mede o caminho digital. A execução opcional de câmera usa um arquivo Y4M."""
from playwright.sync_api import sync_playwright
import sys,os
flags=['--no-sandbox']
if len(sys.argv)>1:
 flags+=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+os.path.abspath(sys.argv[1])]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=flags)
 pg=b.new_page()
 errors=[]
 pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.goto(os.getenv('URL','http://127.0.0.1:3000/'))
 # Use an impulse to separate master look-ahead from envelope and device buffering.
 delays=pg.evaluate("""async()=>{
  const {Rack}=await import('./audio.js'), {initial}=await import('./music.js')
  const delays=[]
  for(let fast of [false,true]){
   const c=new OfflineAudioContext(2,4096,48000),rack=new Rack(c,1),p=initial()
   p.vibe.fast=fast;rack.tempo(p)
   const buf=c.createBuffer(1,4096,48000),source=c.createBufferSource()
   buf.getChannelData(0)[0]=.5;source.buffer=buf;source.connect(rack.buses[4]);source.start(0)
   const samples=(await c.startRendering()).getChannelData(0)
   delays.push(samples.findIndex(x=>Math.abs(x)>.02)/48)
  }
  return delays
 }""")
 print('Impulso no master em ms · compressor e resposta rápida',delays)
 assert 0<=delays[1]<delays[0]
 pg.select_option('[data-move=pattern]','Todos')
 if len(sys.argv)>1:
  pg.click('#camera')
  pg.wait_for_selector('#markers > div')
 else:
  pg.keyboard.down('a')
 pg.click('#play')
 pg.wait_for_timeout(6300)
 pg.click('[data-a=settings]')
 pg.click('[data-a=tab-2]')
 pg.wait_for_timeout(500)
 print(pg.inner_text('#perf'))
 assert 'Atraso ao disparar bloco · sem dados' not in pg.inner_text('#perf')
 if len(sys.argv)>1:
  pg.click('[data-a=hands]')
  pg.wait_for_selector('#markers > div')
  pg.wait_for_timeout(5700)
  assert 0<pg.locator('#markers > div').count()<=5
  print('Uma mão',pg.inner_text('#perf'))
 pg.click('[data-a=timing]')
 if len(sys.argv)>1:
  pg.wait_for_selector('#markers > div')
 pg.wait_for_timeout(400)
 assert 'Ligar' in pg.inner_text('[data-a=timing]')
 pg.click('[data-a=measure]')
 pg.wait_for_timeout(420)
 assert 'Atraso ao disparar bloco · sem dados' in pg.inner_text('#perf')
 pg.keyboard.press('Escape')
 assert not errors,errors
 b.close()
