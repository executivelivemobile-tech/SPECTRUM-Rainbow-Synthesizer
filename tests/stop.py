"""Regressão de 1.1.0. Verifica o sinal que efetivamente chega à saída Web Audio."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
    page=browser.new_page(has_touch=True)
    page.set_default_timeout(12000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("""const connect=AudioNode.prototype.connect
    AudioNode.prototype.connect=function(destination,...args){
      if(destination instanceof AudioDestinationNode){
        const meter=window.levelMeter??=this.context.createAnalyser()
        meter.fftSize=1024
        connect.call(this,meter)
      }
      return connect.call(this,destination,...args)
    }
    window.peak=()=>{
      if(!window.levelMeter)return 0
      const a=new Float32Array(levelMeter.fftSize)
      levelMeter.getFloatTimeDomainData(a)
      return Math.max(...a.map(Math.abs))
    }""")
    page.goto(os.getenv('URL','http://127.0.0.1:3000/'))
    def click(k):
        page.locator('[data-a="'+k+'"]:visible').last.click()
    def playing():
        page.wait_for_function('peak()>.001')
    def silent():
        page.wait_for_timeout(200)
        samples=page.evaluate("""async()=>{const results=[]
          for(let j=0;j<11;j++){results.push(peak());await new Promise(r=>setTimeout(r,50))}
          return results}""")
        assert max(samples)<.000001,samples
    def stored():
        page.wait_for_timeout(430)
        return page.evaluate("JSON.parse(localStorage.getItem('spectrum.v1')).project")
    def gesture():
        page.click('[data-m=demo]')
        playing()
    def check_stopped():
        assert page.get_attribute('#play','aria-label')=='Reproduzir'
        assert not page.locator('[data-m=live]').count()
        silent()
    page.wait_for_selector('#play')
    initial=stored()
    gesture()
    page.click('#play')
    check_stopped()
    page.click('#play')
    silent()
    page.keyboard.down('a')
    playing()
    page.keyboard.up('a')
    page.keyboard.press('Space')
    check_stopped()
    print('OK · parar, play sem dedos, tocar pessoalmente e parar com Espaço')
    gesture()
    page.click('[data-m=live]')
    check_stopped()
    gesture()
    page.keyboard.press('Escape')
    check_stopped()
    gesture()
    page.wait_for_selector('[data-m=demo]',timeout=7000)
    check_stopped()
    assert stored()==initial
    print('OK · botão Parar exemplo, Esc, fim automático e sessão intacta')
    click('projects')
    for name in ['travessia','demo']:
        click(name)
        page.wait_for_selector('#songProgress')
        playing()
        assert stored()==initial
        click('stopSong')
        check_stopped()
        assert stored()==initial
    click('travessia')
    playing()
    click('close')
    check_stopped()
    assert stored()==initial
    print('OK · ouvir Travessia e Horizonte, encerrar pela pasta ou fechar janela')
    click('projects')
    click('demo')
    page.wait_for_selector('#songProgress')
    playing()
    page.wait_for_selector('#songProgress',state='detached',timeout=13500)
    check_stopped()
    assert stored()==initial
    click('editSong-travessia')
    page.wait_for_selector('#playback [data-a=backing]')
    check_stopped()
    music=stored()
    assert sum(len(t['events']) for t in music['tracks'])==114
    print('OK · Horizonte encerra no fim e Editar abre o arranjo sem autoplay')
    # Simulate a 1.1.0 browser that saved the example after preview.
    page.evaluate("""()=>{const data=JSON.parse(localStorage.getItem('spectrum.v1'))
      delete data.layersOn; localStorage.setItem('previous',JSON.stringify(data))}""")
    page.add_init_script("""const old=localStorage.getItem('previous')
      if(old){localStorage.setItem('spectrum.v1',old);localStorage.removeItem('previous')}""")
    page.reload()
    page.wait_for_selector('[data-a=backing]')
    assert 'Ouvir fundo' in page.inner_text('#playback')
    page.click('#play')
    silent()
    click('backing')
    playing()
    click('backing')
    silent()
    assert stored()==music
    page.set_viewport_size({'width':360,'height':750})
    gesture()
    page.tap('#playback button')
    check_stopped()
    assert page.evaluate('document.body.scrollWidth')<=360
    assert stored()==music
    assert not errors,errors
    print('OK · fundo antigo silenciado, edição preservada e parada no celular')
    page.set_viewport_size({'width':1280,'height':800})
    click('projects')
    click('new')
    click('confirm')
    click('metro')
    click('play')
    playing()
    click('play')
    check_stopped()
    click('metro')
    click('mute')
    page.click('[data-m=demo]')
    silent()
    page.click('[data-m=live]')
    click('mute')
    gesture()
    page.evaluate("window.dispatchEvent(new Event('blur'))")
    check_stopped()
    print('OK · metrônomo, volume, parada ao perder foco')
    if page.evaluate('!window.spectrumFiles'):
        # Slow download must not restart audio after the dialog closes.
        pending=[]
        page.route('**/Horizonte.json',lambda route:pending.append(route))
        click('projects')
        click('demo')
        page.wait_for_timeout(180)
        click('close')
        assert len(pending)==1
        pending[0].continue_()
        check_stopped()
        assert stored()==initial
        print('OK · cancelar enquanto Horizonte está carregando')
    assert not errors,errors
    browser.close()
