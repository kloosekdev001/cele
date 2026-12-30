const assert = require('node:assert/strict')
const { chromium, webkit } = require('playwright')

module.exports = async function share(url, serverOnline) {
  const safari = process.argv.includes('--webkit')
  const browser = safari
    ? await webkit.launch({executablePath:webkit.executablePath()})
    : await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
  try {
    const p = await browser.newPage({viewport:{width:360,height:800},hasTouch:true,isMobile:true,locale:'pl-PL'})
    const errors = []
    p.on('pageerror',error=>errors.push(error.message))
    p.setDefaultTimeout(7500)
    const address = 'https://kloosekdev001.github.io/cele/?instalacja=1'
    const preview = async name => {
      if (process.env.SHARE_PREVIEW) await p.screenshot({path:process.env.SHARE_PREVIEW+'-'+name+'.png'})
    }
    await p.addInitScript(()=>{
      if (location.search==='?instalacja=1') Object.defineProperty(navigator,'userAgent',{value:'iPhone Safari'})
      window.sent = []
      window.copied = []
      Object.defineProperties(navigator,{
        canShare:{value:()=>window.mode!=='unsupported'},
        share:{configurable:true,value:async payload=>{
          if (window.mode==='cancel') throw new DOMException('Anulowano','AbortError')
          if (window.mode==='denied') throw new DOMException('Odmowa','NotAllowedError')
          window.sent.push(payload)
        }},
        clipboard:{value:{writeText:async text=>{
          if (window.mode==='denied') throw new DOMException('Odmowa','NotAllowedError')
          window.copied.push(text)
        }}}
      })
    })
    const mode = value=>p.evaluate(v=>window.mode=v,value)
    const open = async kind => {
      await p.tap('#open-menu')
      await p.tap('#menu [data-share='+kind+']')
      await p.waitForSelector('#invitation[open]')
      assert(!await p.isVisible('#menu'))
    }
    const closed = () => p.waitForSelector('#invitation',{state:'hidden'})
    const message = () => p.inputValue('#invite-message')
    const note = () => p.textContent('#invite-note')
    const noOverflow = async () => assert(await p.locator('#invitation').evaluate(dialog =>
      dialog.scrollWidth<=dialog.clientWidth && document.documentElement.scrollWidth<=innerWidth))
    await p.goto(url+'?prywatny=Test123#marzenia')
    await p.waitForSelector('#offline svg')
    await p.tap('#empty button')
    await p.fill('[name=title]','Przykład prywatny 123')
    await p.tap('#save-goal')
    await p.waitForSelector('.title-button')
    await open('message')
    await noOverflow()
    const full = await message()
    assert(full.endsWith('\n\n'+address))
    assert.equal(full.split('https://').length,2)
    assert.doesNotMatch(full,/prywatny|Test123|#marzenia|localhost|127\.0\.0\.1/)
    for (const word of ['Safari','Android','Chrome','Kloosek','offline']) assert(full.includes(word))
    assert.deepEqual(await p.evaluate(()=>[sent,copied]),[[],[]])
    await preview('wiadomosc')
    await p.tap('#copy-invite')
    assert.match(await note(),/Skopiowano wiadomość/)
    await p.tap('#send-invite')
    await closed()
    assert.deepEqual(await p.evaluate(()=>sent),[{title:'Cele · Kloosek',text:full.split('\n\nhttps:')[0],url:address}])
    await open('qr')
    assert(await p.isVisible('#invite-hint + #invite-qr'))
    await preview('qr')
    await p.tap('#include-description')
    assert.equal(await message(),address)
    await p.tap('#copy-invite')
    assert.deepEqual(await p.evaluate(()=>copied),[full,address])
    await p.tap('#send-invite')
    await closed()
    assert.deepEqual(await p.evaluate(()=>sent[1]),{url:address})
    assert.equal(await p.textContent('.row-copy span'),'Przykład prywatny 123')
    await open('message')
    assert.equal(await message(),full)
    for (const value of ['cancel','denied','unsupported']) {
      await mode(value)
      await p.tap('#send-invite')
      assert(await p.isVisible('#invitation'))
      assert(await p.isEnabled('#send-invite'))
      if (value==='cancel') assert.equal(await note(),'')
      else assert.match(await note(),/kopiowania/)
    }
    await mode('denied')
    await p.tap('#copy-invite')
    assert.match(await note(),/zaznaczony/)
    assert(await p.locator('#invite-message').evaluate(m=>m.selectionStart===0 && m.selectionEnd===m.value.length))
    await p.keyboard.press('Escape')
    await closed()
    await p.goto(url+'?instalacja=1')
    await p.waitForSelector('#instalacja #install-guide + #updates')
    assert(await p.isVisible('#install-ios + #install-android'))
    await p.waitForSelector('#offline svg')
    await preview('instalacja')
    await p.tap('#install-guide [href="#start"]')
    await p.tap('.install')
    await p.waitForSelector('#updates + #install-guide')
    serverOnline(false)
    assert((await p.reload()).fromServiceWorker())
    await p.waitForSelector('#offline svg')
    await p.evaluate(()=>Object.defineProperty(navigator,'share',{value:undefined}))
    await p.locator('.share-row [data-share=qr]').press('Enter')
    assert.equal(await p.isVisible('#send-invite'),false)
    assert(await p.locator('#invite-qr').evaluate(img=>img.naturalWidth===410))
    await p.tap('#copy-invite')
    assert.deepEqual(await p.evaluate(()=>copied),[full])
    await p.tap('#close-invite')
    for (const width of [320,360,1280]) {
      await p.setViewportSize({width,height:640})
      for (const size of [100,200]) {
        await p.evaluate(n=>document.documentElement.style.fontSize=n+'%',size)
        await p.locator('.share-row [data-share=message]').press('Enter')
        await noOverflow()
        await p.keyboard.press('Escape')
        await closed()
      }
    }
    assert.deepEqual(errors,[])
    console.log('Zaproszenie i sam link, dane prywatne, anulowanie, schowek, QR offline, instalacja oraz powiększenie OK')
  } finally {await browser.close()}
}
