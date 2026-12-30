// Trzy symulowane dni. Próba na telefonach jest opisana w docs/proba-0.4.md.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { chromium, webkit } = require('playwright')

module.exports = async function mobile(url, serverOnline) {
  const safari = process.argv.includes('--webkit')
  const browser = safari
    ? await webkit.launch({executablePath:webkit.executablePath()})
    : await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
  const options = {viewport:{width:360,height:640},hasTouch:true,isMobile:true,locale:'pl-PL',timezoneId:'Europe/Warsaw'}
  const errors = []
  const page = async () => {
    const context = await browser.newContext(options)
    const p = await context.newPage()
    p.on('pageerror',error=>errors.push(error.message))
    p.setDefaultTimeout(7500)
    await p.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}))
    return p
  }
  const titles = p => p.locator('#goals .row-copy span').allTextContents()
  const a = 'Przebiec 5 km', b = 'Założyć ogród na balkonie', c = 'Przejść z plecakiem przez Bieszczady'
  try {
    const p = await page()
    const tap = selector => p.locator(selector).first().tap()
    const visible = selector => p.waitForSelector(selector)
    const hidden = selector => p.waitForSelector(selector,{state:'hidden'})
    const inView = async selector => {
      const box = await p.locator(selector).first().boundingBox()
      assert(box && box.y >= 0 && box.y + box.height <= 640, selector + ' poza ekranem')
    }
    const count = async n => assert((await p.textContent('#list-counter')).includes(n + ' z 3'))
    const preview = async name => {
      if (process.env.MOBILE_PREVIEW) await p.screenshot({path:process.env.MOBILE_PREVIEW+'-'+name+'.png'})
    }
    const changeDay = async when => {
      await p.clock.setFixedTime(new Date(when))
      await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
    }
    // C01. Ani białe znaki, ani drugie potwierdzenie nie dodają wpisu.
    await p.clock.setFixedTime(new Date('2030-03-30T09:00:00+01:00'))
    await p.goto(url+'#marzenia')
    await visible('#offline svg')
    await tap('#empty button')
    await p.fill('[name=title]','   ')
    await tap('#save-goal')
    await visible('#editor')
    await p.fill('[name=title]',a)
    await p.evaluate(()=>{const b=document.getElementById('save-goal');b.click();b.click()})
    await hidden('#editor')
    assert.deepEqual(await titles(p),[a])
    for (const title of [b,c]) {
      await tap('#add')
      await p.fill('[name=title]',title)
      await tap('#save-goal')
      await hidden('#editor')
    }
    // C02 i C03. Powrót po anulowaniu, opis, data i kolejność.
    await p.locator('.actions').last().press('Enter')
    await p.locator('[data-move=first]').press('Enter')
    await hidden('#card')
    assert.deepEqual(await titles(p),[c,a,b])
    await p.fill('#query','plecakiem')
    assert.equal(await p.locator('.handle:visible').count(),0)
    await tap('.title-button')
    await tap('#edit')
    await p.fill('textarea[name=description]','Odrzucony opis')
    await tap('#cancel-edit')
    await tap('#drop-edit')
    await tap('.title-button')
    await tap('#edit')
    assert.equal(await p.inputValue('textarea[name=description]'),'')
    await p.fill('textarea[name=description]','Z Cisnej do Wołosatego')
    await p.fill('[name=target]','2030-09-10')
    await tap('#save-goal')
    await hidden('#editor')
    await tap('#clear')
    serverOnline(false)
    assert((await p.reload()).fromServiceWorker())
    await visible('#goals li')
    assert.deepEqual(await titles(p),[c,a,b])
    await tap('.title-button')
    assert.match(await p.textContent('#goal-info'),/Z Cisnej do Wołosatego/)
    await tap('#close-card')
    await p.evaluate(()=>scrollTo(0,0))
    await inView('#read-list')
    await inView('#list-counter')
    for (const selector of ['.actions','.handle']) {
      const box = await p.locator(selector).first().boundingBox()
      assert(box.width>=44 && box.height>=44)
    }
    await p.evaluate(()=>document.activeElement.blur())
    await preview('lista')
    console.log('C01–C03. Dodawanie, edycja, zmiana kolejności i restart bez serwera OK')

    // C04. Pierwsze wyjście bez potwierdzenia, dwa przeglądy i zmiana dnia.
    await tap('#read-list')
    await visible('#reading button')
    assert.deepEqual(await p.locator('#reading button').allTextContents(),[c,a,b])
    await tap('#back')
    await visible('#marzenia')
    await count(0)
    for (const n of [1,2]) {
      await tap('#read-list')
      await tap('#finish')
      await visible('#marzenia')
      await count(n)
    }
    await changeDay('2030-03-31T00:02:00+01:00')
    await count(0)
    await tap('#read-list')
    await tap('#reading button')
    await tap('#edit')
    await p.fill('[name=criterion]','Cztery dni w górach')
    await tap('#save-goal')
    await hidden('#editor')
    await p.waitForFunction(()=>document.activeElement === document.querySelector('#reading button'))
    await tap('#finish')
    await visible('#marzenia')
    await count(1)
    console.log('C04. Powrót po edycji, przerwany przegląd i lokalna północ OK')

    await changeDay('2030-03-31T09:10:00+02:00')
    await count(1)
    // C05 i C06. Wyszukiwanie i usunięcie notatki. Refleksja nie kończy celu.
    await tap('.title-button')
    await tap('.add-comment')
    const saveNote = async text => {
      await p.fill('#comment-body',text)
      await tap('#save-comment')
      await hidden('#comment')
    }
    await saveNote('Stary komentarz')
    await tap('#journal-content article button')
    await saveNote('Mapa papierowa')
    await tap('#close-card')
    await p.fill('#query','mapa')
    assert.deepEqual(await titles(p),[c])
    await tap('.title-button')
    await p.getByRole('button',{name:'Usuń',exact:true}).tap()
    await tap('#erase-comment')
    await hidden('#journal-content article')
    await tap('[data-panel=history]')
    assert.doesNotMatch(await p.textContent('#journal-content'),/Mapa papierowa/)
    await tap('[data-panel=analysis]')
    await tap('#journal-content article button')
    await saveNote('Mam już trasę i plecak.')
    await tap('#close-card')
    assert.deepEqual(await titles(p),[])
    await tap('#clear')
    assert.deepEqual(await titles(p),[c,a,b])
    console.log('C05–C06. Komentarz, wyszukiwanie, usunięcie i refleksja OK')

    await changeDay('2030-03-31T18:15:00+02:00')
    // C07. Osiągnięcie, ponowna aktywacja, kosz i cofnięcie.
    for (const status of ['done','active']) {
      await tap('.title-button')
      await tap('#status')
      await tap('#choices [value='+status+']')
      await hidden('#card')
      await p.selectOption('#group',status)
    }
    await p.locator('.actions').last().tap()
    await tap('#trash')
    await tap('#undo')
    await p.waitForFunction(()=>document.querySelectorAll('#goals li').length===3)
    assert.deepEqual(await titles(p),[a,b,c])
    await p.locator('.title-button').last().tap()
    await tap('[data-panel=history]')
    assert.match(await p.textContent('#journal-content'),/Mam już trasę/)
    assert.match(await p.textContent('#journal-content'),/Na liście → Osiągnięte/)
    await p.evaluate(()=>{const card=document.getElementById('card');card.scrollTop=card.scrollHeight})
    await inView('#close-card')
    await preview('historia')
    await p.evaluate(()=>document.documentElement.style.fontSize='200%')
    await inView('#close-card')
    assert(await p.evaluate(()=>{
      const card=document.getElementById('card')
      return card.scrollWidth<=card.clientWidth && document.documentElement.scrollWidth<=innerWidth
    }))
    await p.evaluate(()=>document.documentElement.style.fontSize='')
    await tap('#close-card')
    await changeDay('2030-04-01T00:03:00+02:00')
    await count(0)
    await tap('.list-footer a[href="#kopia"]')
    const download = p.waitForEvent('download')
    await tap('#kopia [data-export]')
    const data = fs.readFileSync(await (await download).path())
    const copy = JSON.parse(data)
    assert.doesNotMatch(data.toString(),/Stary komentarz|Mapa papierowa|Odrzucony opis/)
    assert.deepEqual(copy.sessions.map(s=>s.day),['2030-03-30','2030-03-30','2030-03-31'])
    const goal = copy.goals.find(g=>g.title===c)
    assert.equal(goal.achievements.length,1)
    assert.equal(goal.comments.length,1)
    assert.equal(goal.target,'2030-09-10')
    serverOnline(true)
    const other = await page()
    // Utrata połączenia z IndexedDB po uśpieniu aplikacji podczas edycji.
    await other.addInitScript(()=>{
      // WebKit może utworzyć kolejny obiekt indexedDB po przeładowaniu strony.
      const open = IDBFactory.prototype.open
      IDBFactory.prototype.open = function (...args) {
        if (window.failNextOpen) {
          window.failNextOpen = false
          throw new DOMException('Przerwa w dostępie','UnknownError')
        }
        const request = open.apply(this,args)
        if (args[0]==='cele') request.addEventListener('success',()=>{
          window.interruptDatabase = () => {
            request.result.close()
            request.result.dispatchEvent(new Event('close'))
          }
        })
        return request
      }
    })
    await other.goto(url+'#kopia')
    await other.waitForSelector('#choose:enabled')
    await other.setInputFiles('#file',{name:'cele.json',mimeType:'application/json',buffer:data})
    await other.tap('#restore')
    await other.waitForFunction(()=>document.getElementById('result').textContent.includes('Przywrócono'))
    await other.goto(url+'#marzenia')
    await other.waitForSelector('#goals li')
    assert.deepEqual(await titles(other),[a,b,c])
    await other.locator('.title-button').last().tap()
    assert.match(await other.textContent('#goal-info'),/Osiągnięto/)
    await other.tap('[data-panel=history]')
    assert.match(await other.textContent('#journal-content'),/Mam już trasę/)
    assert.match(await other.textContent('#journal-content'),/Przywrócono z kosza/)
    console.log('C07. Osiągnięcie, cofnięcie kosza, eksport offline i odtworzenie w drugim profilu OK')
    const suspended = await other.context().newPage()
    suspended.setDefaultTimeout(7500)
    await suspended.goto(url+'#marzenia')
    await suspended.waitForSelector('#goals li')
    await other.bringToFront()
    await other.tap('#edit')
    await other.fill('[name=title]','Przejść przez Bieszczady we wrześniu')
    await other.evaluate(()=>window.interruptDatabase())
    await other.tap('#save-goal')
    await other.waitForFunction(()=>!document.getElementById('editor').open || document.getElementById('form-error').textContent)
    assert.equal(await other.textContent('#form-error'),'')
    await other.reload()
    await other.waitForSelector('#goals li')
    const expected = [a,b,'Przejść przez Bieszczady we wrześniu']
    assert.deepEqual(await titles(other),expected)
    await suspended.bringToFront()
    await suspended.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
    await suspended.waitForFunction(t=>document.getElementById('goals').textContent.includes(t),expected[2])
    assert.deepEqual(await titles(suspended),expected)
    console.log('Ponowne otwarcie bazy w trakcie edycji i odświeżenie drugiej karty OK')

    // Pierwsze otwarcie po przerwie nie udaje się. Szkic musi przetrwać błąd.
    await other.bringToFront()
    await other.locator('.title-button').first().tap()
    await other.tap('#edit')
    await other.fill('[name=title]','Przebiec 10 km')
    await other.evaluate(()=>{
      window.interruptDatabase()
      window.failNextOpen = true
    })
    await other.tap('#save-goal')
    await other.waitForSelector('#form-error')
    assert.match(await other.textContent('#form-error'),/ponów zapis/)
    assert.equal(await other.inputValue('[name=title]'),'Przebiec 10 km')
    await other.tap('#save-goal')
    await other.waitForSelector('#editor',{state:'hidden'})
    assert.deepEqual(await titles(other),['Przebiec 10 km',b,expected[2]])
    assert.deepEqual(errors,[])
    console.log('Ochrona szkicu po błędzie otwarcia bazy i ponowienie zapisu OK')
  } finally {await browser.close()}
}
