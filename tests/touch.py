from playwright.sync_api import sync_playwright
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
 pg=b.new_page(viewport={'width':390,'height':844},has_touch=True)
 errors=[]
 pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.goto(os.getenv('URL','http://127.0.0.1:3000/'))
 pg.click('#camera')
 pg.wait_for_function("!document.querySelector('#camMessage').hidden && !document.querySelector('#camActions').hidden")
 print(pg.inner_text('#camTitle'))
 pg.click('#camDismiss')
 assert pg.inner_text('#camera')=='Ativar câmera'
 pg.click('[data-m=free]')
 pg.click('#record')
 pg.touchscreen.tap(126,475)
 pg.click('#record')
 pg.click('#play')
 pg.wait_for_function("JSON.parse(localStorage.getItem('spectrum.v1'))?.project.tracks[0].events.length>0")
 pg.click('[data-a=projects]')
 pg.click('[data-a=demo]')
 pg.wait_for_selector('#songProgress')
 assert pg.input_value('#bpm')=='120'
 pg.wait_for_timeout(600)
 pg.keyboard.press("Escape")
 assert not errors,errors
 print('OK: câmera indisponível, toque, gravação e exemplo no celular')
