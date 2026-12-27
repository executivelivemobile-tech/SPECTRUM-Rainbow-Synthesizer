"""Teste opcional com captura de vídeo simulada usando um arquivo Y4M local."""
from playwright.sync_api import sync_playwright
import sys,os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+os.path.abspath(sys.argv[1])])
 page=b.new_page()
 page.on('console',lambda m:print(m.text[:400]))
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 if os.getenv("FALLBACK"):
  page.add_init_script("window.createImageBitmap=undefined")
 page.goto(os.getenv('URL','http://127.0.0.1:3000/'))
 page.click('#camera')
 for i in range(24):
  page.wait_for_timeout(500)
  print(page.inner_text('#status'),page.inner_text('#toast'))
  if '2 mão' in page.inner_text('#status'):break
 assert '2 mão' in page.inner_text('#status'),errors
 assert page.locator('#camMonitor video').is_visible()
 assert page.evaluate("document.querySelector('#camMonitor video').videoWidth>0")
 if page.locator('[data-m=shared].chosen').count():
  page.wait_for_selector('#markers > div')
  print('Pontas',page.locator('#markers > div').count())
  page.click('#record')
  page.wait_for_timeout(1700)
  page.click('#record')
  page.click('#play')
  page.wait_for_timeout(500)
  notes=page.evaluate("JSON.parse(localStorage.getItem('spectrum.v1')).project.tracks[0].events")
  fingers=sorted(set(e['finger'] for e in notes))
  print('Dedos gravados',fingers)
  assert len(fingers)>=2
 page.evaluate("window.testTrack=document.querySelector('#camMonitor video').srcObject.getVideoTracks()[0]")
 page.click('#camera')
 assert page.evaluate("window.testTrack.readyState==='ended'")
 assert page.is_hidden('#camMonitor')
 assert 'Ativar' in page.inner_text('#camera') and not errors,errors
 print('OK')

