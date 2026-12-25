"""Testa bloqueio em iframe, permissão negada e cancelamento antes da resposta."""
from playwright.sync_api import sync_playwright
import os
url=os.getenv('URL','http://127.0.0.1:3000/')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':844})
 page.set_default_timeout(9000)
 errors=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.route(url+'host-test',lambda route:route.fulfill(status=200,content_type='text/html',body='<!doctype html>'))
 page.goto(url+'host-test')
 page.set_content("""<iframe title="prévia" src="/" style="border:none;width:365px;height:810px" allow="camera 'none'"></iframe>""")
 frame=page.frame_locator('iframe')
 frame.locator('#camera').click()
 assert 'bloqueada' in frame.locator('#camTitle').inner_text()
 assert frame.locator('#camExternal').get_attribute('href')==url
 assert frame.locator('#camExternal').get_attribute('target')=='_blank'
 frame.locator('#camDismiss').click()
 assert not frame.locator('#camMessage').is_visible()
 print('Bloqueio em prévia isolada OK')
 page.goto(url)
 page.evaluate("""()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('negada','NotAllowedError')}}""")
 page.click('#camera')
 assert 'negada' in page.inner_text('#camTitle')
 page.evaluate("""()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('em uso','NotReadableError')}}""")
 page.click('[data-a=retryCam]')
 assert 'outros aplicativos' in page.inner_text('#camHelp')
 page.evaluate("""()=>{navigator.mediaDevices.getUserMedia=()=>new Promise(resolve=>window.late=resolve)}""")
 page.click('[data-a=retryCam]')
 assert 'Aguardando' in page.inner_text('#camTitle')
 page.click('#camera')
 page.evaluate("""window.late({getTracks:()=>[{stop(){window.stopped=true}}]})""")
 assert page.evaluate('window.stopped') and page.is_hidden('#camMessage')
 assert not errors,errors
 print('Permissão negada, dispositivo ocupado e cancelamento OK')
