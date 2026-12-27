"""Confere a afinação no PCM estéreo renderizado pelo próprio instrumento."""
from playwright.sync_api import sync_playwright
import numpy as np
import tempfile, os
from pathlib import Path
with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
 pg=b.new_page()
 pg.goto(os.getenv('URL','http://127.0.0.1:3000/'))
 for wet in [False,True]:
  with pg.expect_download() as d:
   result=pg.evaluate("""async wet=>{
    const {initial}=await import('./music.js'),{freeze}=await import('./vibe.js'),{render}=await import('./audio.js')
    const p=initial();p.bars=1;p.vibe.magnet=1
    if(!wet)p.patch.verb=p.patch.delay=0
    p.vibe.lanes[10].cells=[1,...Array(15).fill(2)]
    p.vibe.take=Array.from({length:128},(_,i)=>[[1,.05,.4],[6,.25+.2*Math.max(0,Math.min(1,(i-36)/32)),.3]])
    const events=p.tracks[0].events=freeze(p,'take')
    const wav=await render(p,32),a=document.createElement('a')
    a.href=URL.createObjectURL(wav);a.download='pitch.wav';a.click()
    return events.map(e=>[e.notes[0],e.auto.at(-1)?.b||0])
   }""",wet)
  assert result==[[48,0],[52,300]],result
  path=Path(tmp)/'pitch.wav'
  d.value.save_as(path)
  samples=np.fromfile(path,offset=56,dtype='<f4').reshape(-1,2)
  assert np.isfinite(samples).all() and np.abs(samples).max()<1
  mono=samples.mean(axis=1)
  def peak(s,e,target):
   seg=mono[round(s*44100):round(e*44100)]
   power=np.abs(np.fft.rfft(seg*np.hanning(len(seg)),n=262144))
   freq=np.fft.rfftfreq(262144,d=1/44100)
   within=np.abs(freq-target)<8
   pos=np.argmax(power*within)
   assert power[pos]>power.max()*.11 and abs(freq[pos]-target)<1,(target,freq[pos],power[pos])
   return round(float(freq[pos]),2)
  print('Efeitos',wet,'C3 e E3',peak(.13,.53,130.81),peak(.13,.53,164.81),'C3 e G3',peak(1.46,1.87,130.81),peak(1.46,1.87,196.0))
 b.close()
