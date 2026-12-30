const assert = require('node:assert/strict')
const { chromium, webkit } = require('playwright')

module.exports = async function updates(url, release) {
  const safari = process.argv.includes('--webkit')
  const browser = safari
    ? await webkit.launch({executablePath:webkit.executablePath()})
    : await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
  try {
    const context = await browser.newContext({viewport:{width:360,height:620},isMobile:true,hasTouch:true})
    await context.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}))
    const p = await context.newPage()
    const errors = []
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(9000)
    const button = p.locator('#check-update')
    const message = text => p.waitForFunction(t=>document.getElementById('update-note').textContent.includes(t),text)
    const ready = () => p.waitForSelector('#offline svg')
    const apply = async (version, before) => {
      await p.waitForSelector('#check-update.primary:not([aria-disabled])')
      assert.equal(await button.textContent(),'Zaktualizuj teraz')
      assert.equal(await p.isVisible('#refresh'),false)
      const box = await button.boundingBox()
      assert.deepEqual(box,before)
      if (process.env.UPDATE_PREVIEW) await p.screenshot({path:process.env.UPDATE_PREVIEW})
      assert(box.y >= 0 && box.y+box.height <= 620, 'Aktualizacja poza ekranem')
      await p.evaluate(()=>{
        const send = ServiceWorker.prototype.postMessage
        ServiceWorker.prototype.postMessage = function(...args) {
          if (args[0]!=='activate') return send.apply(this,args)
          ServiceWorker.prototype.postMessage = send
          throw new Error('TEST_SECRET')
        }
      })
      await button.tap()
      await message('Nie udało się uruchomić aktualizacji')
      assert.equal(await p.textContent('#update-message'),await p.textContent('#update-note'))
      assert(await button.isEnabled())
      await Promise.all([p.waitForEvent('load'),button.tap()])
      await ready()
      assert.equal(await p.textContent('#app-version'),version)
    }
    await p.goto(url+'#instalacja')
    await ready()
    assert.equal(await p.isVisible('.install'),false)
    await button.tap()
    await message('Masz aktualną wersję')
    console.log('Sprawdzenie aktualnej wersji w trybie samodzielnym OK')

    const draft = await context.newPage()
    await draft.goto(url+'#marzenia')
    await draft.tap('#empty button')
    await draft.fill('[name=title]','Niezapisany szkic')
    await p.bringToFront()
    release('8.0.1')
    const before = await button.boundingBox()
    await button.tap()
    await apply('8.0.1',before)
    await draft.waitForSelector('#refresh')
    assert.equal(await draft.inputValue('[name=title]'),'Niezapisany szkic')
    await draft.close()
    console.log('Jeden przycisk w tym samym miejscu i ochrona szkicu OK')

    // Odłącz serwer. Emulacja offline w Playwright WebKit blokuje też nawigację.
    release(null)
    const response = await p.reload()
    assert(response.fromServiceWorker())
    await ready()
    assert.equal(await p.textContent('#app-version'),'8.0.1')
    assert.deepEqual(errors,[])
    console.log('Uruchomienie zaktualizowanej aplikacji offline OK')
  } finally {await browser.close()}
}
