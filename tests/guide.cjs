const assert = require('node:assert/strict')
const { chromium, webkit } = require('playwright')

module.exports = async function guide(url, serverOnline) {
  const safari = process.argv.includes('--webkit')
  const browser = safari
    ? await webkit.launch({executablePath:webkit.executablePath()})
    : await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
  try {
    const p = await browser.newPage({viewport:{width:360,height:800},isMobile:true,hasTouch:true,locale:'pl-PL'})
    const errors = []
    p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(7500)
    const preview = async (name,selector) => {
      if (!process.env.GUIDE_PREVIEW) return
      const path = process.env.GUIDE_PREVIEW+'-'+name+'.png'
      if (selector) await p.locator(selector).screenshot({path})
      else await p.screenshot({path})
    }
    const saved = () => p.evaluate(async()=>{
      const {openDatabase,snapshot} = await import('./store.js')
      const db = await openDatabase(()=>{},()=>{})
      try { return await snapshot(db) } finally {db.close()}
    })
    await p.goto(url)
    await p.waitForSelector('#offline svg')
    const checkHome = async () => {
      assert(await p.locator('.module img').evaluateAll(imgs=>imgs.length===2 && imgs.every(img=>img.naturalWidth>0)))
      assert.equal(await p.getAttribute('nav [aria-current=page]','href'),'#start')
    }
    await checkHome()
    for (const id of ['marzenia','zadania','start']) {
      await p.tap('nav [href="#'+id+'"]')
      await p.waitForSelector('#'+id)
      assert.equal(await p.getAttribute('nav [aria-current=page]','href'),'#'+id)
    }
    await preview('start')
    await p.tap('.guide-link')
    await p.waitForSelector('#samouczek')
    assert.match(await p.title(),/Jak korzystać/)
    await p.tap('#back')
    await p.tap('#open-menu')
    await preview('menu')
    await p.tap('#menu [href="#samouczek"]')
    await p.waitForSelector('#samouczek')
    await p.tap('#back')
    await p.tap('#open-list')
    await p.tap('#empty button')
    await p.fill('[name=title]','Założyć ogród na balkonie')
    await p.tap('#save-goal')
    await p.waitForSelector('.title-button')
    await p.tap('#read-list')
    await p.tap('#finish')
    await p.waitForSelector('#marzenia')
    const before = await saved()
    assert.equal(before.sessions.length,1)
    await p.tap('footer [href="#informacje"]')
    await p.tap('#informacje [href="#samouczek"]')
    await p.waitForSelector('#samouczek')
    serverOnline(false)
    assert((await p.reload()).fromServiceWorker())
    await p.waitForSelector('#offline svg')
    await p.evaluate(()=>document.fonts.ready)
    assert(await p.evaluate(()=>document.querySelector('.example img').naturalWidth>0))
    await preview('poczatek')
    const action = p.locator('#lesson-next')
    const labels = ['Dodaj do mojej listy','Na początek','Kończę przegląd','Zapisz komentarz','Oznacz jako osiągnięte']
    for (let i=0;i<labels.length;i++) {
      assert.equal(await action.textContent(),labels[i])
      assert.equal(await p.textContent('#lesson-count'),'Krok '+(i+1)+' z 5')
      assert.equal(await p.locator('.lesson article:visible').count(),1)
      if (i===1) {
        await p.tap('#lesson-prev')
        assert.equal(await action.textContent(),labels[0])
        await action.press('Enter')
      }
      await preview('krok'+(i+1),'.lesson')
      if (i%2) await action.press('Enter')
      else await action.tap()
      assert(await p.evaluate(()=>document.activeElement.matches('.lesson h3')))
    }
    await p.waitForSelector('#lesson-list')
    await preview('koniec','.lesson')
    assert.deepEqual(await saved(),before)
    await p.tap('#lesson-reset')
    assert.equal(await action.textContent(),labels[0])
    await p.evaluate(()=>document.documentElement.style.fontSize='200%')
    for (let i=0;i<=labels.length;i++) {
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      if (i<labels.length) await action.press('Enter')
    }
    for (const summary of await p.locator('#guide-faq summary').all()) {
      await summary.press('Enter')
      assert(await summary.evaluate(el=>el.parentNode.open))
    }
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await p.tap('#lesson-list')
    await p.waitForSelector('#marzenia')
    await p.tap('nav [href="#start"]')
    await p.waitForSelector('#start')
    await checkHome()
    await p.tap('#quick-read')
    await p.waitForSelector('#czytanie')
    await p.tap('#back')
    await p.waitForSelector('#marzenia')
    assert.deepEqual(await saved(),before)
    // Sprawdź instrukcje na prawdziwych formularzach w tym samym profilu testowym.
    await p.evaluate(()=>document.documentElement.style.fontSize='')
    const hike = 'Przejść z plecakiem przez Bieszczady'
    await p.tap('#add')
    await p.fill('[name=title]',hike)
    await p.tap('#extras summary')
    await p.fill('[name=criterion]','Przejdę z Cisnej do Wołosatego w cztery dni.')
    await p.tap('#save-goal')
    await p.waitForSelector('#editor',{state:'hidden'})
    await p.locator('.actions').last().tap()
    await p.tap('[data-move=first]')
    await p.waitForSelector('#card',{state:'hidden'})
    assert.equal(await p.locator('.row-copy span').first().textContent(),hike)
    await p.tap('#read-list')
    await p.waitForSelector('#reading button')
    assert.equal(await p.locator('#reading button').first().textContent(),hike)
    await p.tap('#finish')
    await p.waitForSelector('#marzenia')
    await p.locator('.title-button').first().tap()
    await p.tap('[data-panel=analysis]')
    await p.locator('#journal-content article').filter({hasText:'Jaki krok mogę podjąć?'}).locator('button').tap()
    await p.fill('#comment-body','Sprawdzę dojazd do Cisnej na piątek.')
    await p.tap('#save-comment')
    await p.waitForSelector('#comment',{state:'hidden'})
    await p.tap('#status')
    await p.tap('#choices [value=done]')
    await p.waitForSelector('#card',{state:'hidden'})
    await p.selectOption('#group','done')
    await p.tap('.title-button')
    assert.match(await p.textContent('#journal-content'),/Sprawdzę dojazd do Cisnej/)
    assert.equal((await saved()).sessions.length,2)
    assert.deepEqual(errors,[])
    console.log('Samouczek offline, trzy wejścia, pięć kroków, FAQ, powtórka, tekst 200% i niezmienione dane OK')
  } finally {await browser.close()}
}
