const assert = require('node:assert/strict')
const { chromium, webkit } = require('playwright')

module.exports = async function feedback(url, serverOnline) {
  const safari = process.argv.includes('--webkit')
  const browser = safari ? await webkit.launch({executablePath:webkit.executablePath()})
    : await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
  try {
    const p = await browser.newPage({viewport:{width:360,height:800},isMobile:true,hasTouch:true})
    p.setDefaultTimeout(10000)
    const errors = []
    p.on('pageerror',err=>errors.push(err.message))
    const go = async route=>{
      await p.goto(url+'#'+route)
      await p.waitForSelector('#'+route)
    }
    const enter = sel=>p.locator(sel).press('Enter')
    const notice = async (text, parent='main')=>{
      const bar = p.locator(parent+' > #feedback')
      await bar.waitFor({state:'visible'})
      assert.equal(await bar.locator('span').textContent(),text)
      assert(await bar.evaluate(node=>{
        const r = node.getBoundingClientRect()
        return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight && !node.contains(document.activeElement)
      }))
    }
    const quota = (name='lists')=>p.evaluate(name=>{
      const put = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function(...args) {
        if (this.name===name) {
          IDBObjectStore.prototype.put = put
          throw new DOMException('TEST_SECRET','QuotaExceededError')
        }
        return put.apply(this,args)
      }
    },name)
    const alert = async (sel,pattern)=>{
      await p.waitForFunction(sel=>document.activeElement===document.querySelector(sel),sel)
      assert.match(await p.textContent(sel),pattern)
      assert(!(await p.textContent('body')).includes('TEST_SECRET'))
      assert(await p.isHidden('#feedback'))
    }

    const broken = await browser.newPage()
    await broken.route('**/i18n.js',route=>route.abort())
    for (const path of ['','proba.html']) {
      await broken.goto(url+path)
      await broken.waitForSelector('#boot-error',{timeout:5000})
      assert.match(await broken.textContent('#boot-error'),/Cele could not start/)
    }
    await broken.close()
    // Ogranicz datę w teście, bo nie każdy silnik pozwala wpisać rok 10000.
    const invalidDate = sel=>p.locator(sel).evaluate(field=>{
      field.min = '2031-02-01'
      field.value = '2028-01-01'
    })
    await go('zadania')
    await p.waitForSelector('#offline svg')
    await p.selectOption('#task-view','calendar')
    await invalidDate('#calendar-day')
    await p.tap('#add-task')
    await p.waitForSelector('#calendar-day[aria-invalid=true]:focus')
    assert.match(await p.textContent('#calendar-error'),/poprawną datę/)
    await p.tap('#any-day')
    assert(await p.isHidden('#calendar-error'))
    await p.tap('#add-task')
    await p.fill('#task-title','Wybrać trasę')
    await p.selectOption('#task-list','calendar')
    await invalidDate('#task-day')
    await p.selectOption('#task-list','next')
    assert(await p.isDisabled('#task-day'))
    await enter('#save-task')
    await notice('Zapisano na liście „Do zrobienia”.')
    await quota()
    await p.tap('#tasks input[type=checkbox]')
    await alert('#error',/Brak miejsca/)
    assert.equal(await p.isChecked('#tasks input[type=checkbox]'),false)
    await p.tap('#tasks input[type=checkbox]')
    await notice('Oznaczono jako wykonane.')
    assert(await p.isHidden('#error'))

    await go('marzenia')
    await p.tap('#empty button')
    await p.fill('[name=title]','Przejść szlak')
    await p.tap('#extras summary')
    await invalidDate('[name=target]')
    await p.tap('#extras summary')
    await enter('#save-goal')
    await p.waitForSelector('#extras[open] [name=target][aria-invalid=true]:focus')
    assert.match(await p.textContent('#goal-form-validation'),/poprawną datę/)
    assert.equal(await p.inputValue('[name=title]'),'Przejść szlak')
    await p.fill('[name=target]','2032-01-01')
    assert(await p.isHidden('#goal-form-validation'))
    await p.tap('#save-goal')
    await p.tap('.title-button')
    await p.tap('.add-comment')
    await p.fill('#comment-body','Trasa próbna')
    await p.evaluate(()=>document.documentElement.style.fontSize='200%')
    await quota()
    await enter('#save-comment')
    await alert('#comment-error',/Nie zapisano/)
    assert.equal(await p.inputValue('#comment-body'),'Trasa próbna')
    await enter('#save-comment')
    await notice('Zapisano komentarz.','#card')
    assert.equal(await p.textContent('#card-error'),'')
    await enter('#close-card')
    serverOnline(false)
    await p.reload()
    await p.tap('.title-button')
    assert.match(await p.textContent('#journal-content'),/Trasa próbna/)
    await p.tap('#close-card')
    // Wstrzymaj sygnał zakończenia transakcji. Potwierdzenie musi zaczekać.
    await p.evaluate(()=>{
      const descriptor = Object.getOwnPropertyDescriptor(IDBTransaction.prototype,'oncomplete')
      Object.defineProperty(IDBTransaction.prototype,'oncomplete',{...descriptor,set(fn) {
        if (this.mode!=='readwrite') return descriptor.set.call(this,fn)
        Object.defineProperty(IDBTransaction.prototype,'oncomplete',descriptor)
        descriptor.set.call(this,()=>{ window.finishWrite = fn })
      }})
    })
    await p.tap('#open-menu')
    await p.tap('[data-choice=sage]')
    await notice('Zapisywanie…','#menu')
    await p.waitForFunction(()=>!!window.finishWrite)
    await p.evaluate(()=>window.finishWrite())
    await p.waitForSelector('html[data-theme=sage]')
    await notice('Zapisano ustawienia.','#menu')
    await p.selectOption('#uiLanguage','en')
    console.log('Błąd odhaczania, ponowienie zapisu komentarza, 200%, menu i restart offline OK')

    await p.tap('#capture')
    await enter('#save-task')
    await p.waitForSelector('#capture-text[aria-invalid=true]:focus')
    assert.match(await p.textContent('#task-form-validation'),/Fill in this field/)
    await p.keyboard.press('Escape')
    await p.waitForSelector('#task-editor',{state:'hidden'})
    await go('kopia')
    await p.evaluate(()=>{
      const create = URL.createObjectURL
      URL.createObjectURL = function() {
        URL.createObjectURL = create
        throw new Error('TEST_SECRET')
      }
    })
    const download = '#kopia [data-export]'
    const before = await p.textContent('#last')
    await p.tap(download)
    await alert('#error',/prepare the backup/)
    assert.equal(await p.textContent('#last'),before)
    await quota('preferences')
    await Promise.all([p.waitForEvent('download'),p.tap(download)])
    await p.waitForFunction(()=>document.querySelector('#error').textContent.includes('its date'))
    await alert('#error',/Check your downloads/)
    assert.equal(await p.textContent('#last'),before)
    await Promise.all([p.waitForEvent('download'),p.tap(download)])
    await notice('Backup prepared. Check your downloads.')
    assert.notEqual(await p.textContent('#last'),before)
    // Spóźniona odpowiedź z poprzedniego pliku nie może zastąpić wyniku drugiego.
    await p.evaluate(()=>{
      const read = File.prototype.text
      File.prototype.text = function(){
        File.prototype.text = read
        return new Promise(resolve=>{ window.completeRead = ()=>resolve('{"app":"other"}') })
      }
    })
    await p.setInputFiles('#file',{name:'slow.json',mimeType:'application/json',buffer:Buffer.from('{}')})
    await p.waitForFunction(()=>!!window.completeRead)
    await p.setInputFiles('#file',{name:'cele.json',mimeType:'application/json',buffer:Buffer.from('TEST_SECRET')})
    await alert('#result',/unchanged/)
    const latest = await p.textContent('#result')
    await p.evaluate(()=>window.completeRead())
    assert.equal(await p.textContent('#result'),latest)
    await alert('#result',/unchanged/)
    console.log('Awaria eksportu, osobny błąd zapisu daty, poprawna kopia i błędny import OK')

    await p.setViewportSize({width:1280,height:800})
    await go('instalacja')
    await p.evaluate(()=>{
      const event = new Event('beforeinstallprompt')
      event.prompt = async ()=>{throw new Error('TEST_SECRET')}
      window.dispatchEvent(event)
    })
    await enter('#install-now')
    await alert('#install-error',/installer/)
    await p.tap('#capture')
    await p.fill('#capture-text','Plan trasy')
    await p.evaluate(()=>window.dispatchEvent(new ErrorEvent('error',{message:'TEST_SECRET'})))
    await alert('#task-error',/check your last change/)
    assert.equal(await p.inputValue('#capture-text'),'Plan trasy')
    await enter('#save-task')
    await notice('Added to inbox.')
    // Błąd odświeżenia po zapisie nie oznacza odrzucenia danych.
    await go('ustawienia')
    await p.evaluate(()=>{
      const list = document.querySelector('#goals')
      list.replaceChildren = () => { throw new Error('TEST_SECRET') }
    })
    await p.tap('#themes input[value=dark]')
    await alert('#error',/Changes saved/)
    await p.reload()
    await p.waitForSelector('html[data-theme=dark]')
    assert.deepEqual(errors,[])
    console.log('Instalacja, nieoczekiwany wyjątek i zachowanie szkicu OK')
  } finally {
    serverOnline(true)
    await browser.close()
  }
}
