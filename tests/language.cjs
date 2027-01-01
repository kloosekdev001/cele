const assert = require('node:assert/strict')
const { chromium, webkit } = require('playwright')

module.exports = async function language(url, serverOnline) {
  const safari = process.argv.includes('--webkit')
  const browser = safari ? await webkit.launch({executablePath:webkit.executablePath()})
    : await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
  const options = {viewport:{width:360,height:800},hasTouch:true,isMobile:true,locale:'pl-PL'}
  const errors = []
  const preview = async (p,name)=>{
    const prefix=process.env.LANGUAGE_PREVIEW
    if (prefix) await p.screenshot({path:prefix+'-'+name+'.png',animations:'disabled'})
  }
  const listen = p=>{
    p.setDefaultTimeout(10000)
    p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
  }
  const change = async (p,code)=>{
    await p.tap('#open-menu')
    await p.selectOption('#uiLanguage',code)
    await p.waitForSelector('html[lang='+code+']')
    assert(await p.isHidden('#menu'))
  }
  const read = p=>p.evaluate(async()=>{
    const store=await import('./store.js')
    const db=await store.openDatabase(()=>{},()=>{})
    try {return await store.snapshot(db)} finally {db.close()}
  })
  try {
    const context=await browser.newContext(options)
    const p=await context.newPage()
    listen(p)
    const go=async id=>{await p.goto(url+'#'+id); await p.waitForSelector('#'+id)}
    const ready=async()=>{
      await p.waitForSelector('#offline svg')
      await p.waitForSelector('#capture:enabled')
    }
    await p.goto(url)
    await ready()
    assert.equal(await p.inputValue('#uiLanguage'),'pl')
    // Każdy nowy tekst szablonu powinien mieć odpowiednik lub być nazwą własną.
    const missing=await p.evaluate(async()=>{
      const {english}=await import('./en.js')
      const common = new Set(['Cele','Menu','Polski','English','Android','iPhone · Safari',
        'Android · Chrome','It Works!','Getting Things Done','Inter — SIL Open Font License 1.1'])
      const unknown=[]
      function check(text) {
        const key=text.trim()
        if (!/[a-zA-Z]/.test(key) || /^Cele [0-9.]+$/.test(key) || common.has(key)) return
        if (!Object.hasOwn(english,key)) unknown.push(key)
      }
      for (const name of ['index.html','proba.html']) {
        const html=await (await fetch(name)).text()
        const doc=new DOMParser().parseFromString(html,'text/html')
        for (const el of doc.querySelectorAll('noscript')) el.remove()
        for (const root of [doc,...[...doc.querySelectorAll('template')].map(t=>t.content)]) {
          const nodes=doc.createTreeWalker(root,NodeFilter.SHOW_TEXT)
          while (nodes.nextNode()) check(nodes.currentNode.data)
          for (const el of root.querySelectorAll('[title],[placeholder],[aria-label],[alt],[label]'))
            for(const attr of ['title','placeholder','aria-label','alt','label']) check(el.getAttribute(attr)||'')
        }
      }
      return unknown
    })
    assert.deepEqual(missing,[])
    await p.tap('#open-menu')
    await preview(p,'menu-pl')
    await p.selectOption('#uiLanguage','en')
    await p.waitForSelector('html[lang=en]')
    assert.equal(await p.textContent('#start h1'),'My space')
    assert.equal(await p.textContent('#task-tools [data-view=next]'),'To do')
    assert.equal(await p.textContent('[data-tasks=open]'),'All open')
    assert.equal(await p.textContent('#task-state option[value=open]'),'Open')
    assert.match(await p.textContent('#samouczek .task-guide'),/“To do”.*“All open”/s)
    assert.equal(await p.getAttribute('#capture','aria-label'),'Add to inbox')
    assert.equal(await p.textContent('#offline span'),'Ready to use offline')
    assert.equal(await p.getAttribute('link[rel=manifest]','href'),'manifest-en.webmanifest')
    await p.evaluate(()=>document.fonts.ready)
    await preview(p,'start')
    await p.tap('#open-menu')
    await preview(p,'menu')
    assert.equal(await p.textContent('[data-choice=sage]'),'Sage')
    await p.tap('#menu [href="#samouczek"]')
    await p.waitForSelector('#samouczek')
    assert.match(await p.title(),/How do I use Cele/)
    await p.tap('#lesson-next')
    await preview(p,'lesson')
    assert.equal(await p.textContent('#lesson-count'),'Step 2 of 5')
    await change(p,'pl')
    assert.equal(await p.textContent('#lesson-count'),'Krok 2 z 5')
    assert.equal(await p.textContent('#lesson-next span'),'Dalej')
    await change(p,'en')
    for(let i=2;i<=5;i++) {
      assert.equal(await p.textContent('#lesson-count'),'Step '+i+' of 5')
      assert.equal(await p.textContent('#lesson-next span'),i===5?'Finish tutorial':'Next')
      await p.press('#lesson-next','Enter')
    }
    assert.equal(await p.textContent('#lesson-count'),'Done')
    assert.match(await p.textContent('#guide-faq'),/How do I link a task to a goal/)
    assert.match(await p.textContent('#guide-faq'),/Choose Add later to save/)
    assert.match(await p.textContent('#guide-faq'),/Choose Reflection to see/)
    const untranslated = await p.evaluate(async()=>{
      const {english}=await import('./en.js')
      const missed=new Set()
      function inspect(text) {
        const key=text.trim()
        if (Object.hasOwn(english,key) && !Object.values(english).includes(key)) missed.add(key)
      }
      const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
      while(walker.nextNode()) inspect(walker.currentNode.data)
      for(const field of document.querySelectorAll('[title],[placeholder],[aria-label],[alt],[label]'))
        for (const attr of field.attributes) inspect(attr.value)
      return [...missed]
    })
    assert.deepEqual(untranslated,[])
    for (const width of [320,360,1280]) {
      await p.setViewportSize({width,height:800})
      await p.evaluate(()=>{document.documentElement.style.fontSize='200%';for(const el of document.querySelectorAll('#guide-faq details'))el.open=true})
      for (const id of ['samouczek','start','marzenia','zadania','projekty','przeglad','ustawienia','informacje','kopia','szukaj','instalacja']) {
        await go(id)
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id+' '+width)
      }
      await p.tap('#open-menu')
      assert(await p.locator('#menu').evaluate(el=>el.scrollWidth<=el.clientWidth))
      await p.tap('#close-menu')
    }
    await p.evaluate(()=>document.documentElement.style.fontSize='')
    await p.setViewportSize(options.viewport)
    serverOnline(false)
    assert((await p.reload()).fromServiceWorker())
    await ready()
    assert.equal(await p.inputValue('#uiLanguage'),'en')
    assert.equal(await p.textContent('#check-update'),'Check for updates')
    console.log('Menu, przełączanie w samouczku, FAQ, dostępność, 200% i start offline OK')
    await go('marzenia')
    await p.tap('#empty button')
    assert.equal(await p.textContent('#editor-title'),'New goal')
    await p.fill('[name=title]','Moje zadania')
    await p.tap('#save-goal')
    await p.waitForSelector('.title-button')
    await p.tap('.title-button')
    await p.tap('.add-comment')
    await p.fill('#comment-body','Dodaj projekt')
    await p.tap('#save-comment')
    await p.waitForSelector('#comment',{state:'hidden'})
    await p.tap('#new-goal-project')
    await p.fill('#task-title','Projekt')
    await p.fill('#first-title','Przegląd tygodnia')
    await p.tap('#save-task')
    await p.waitForSelector('#project-card')
    assert.equal(await p.textContent('#project-state'),'In progress')
    await p.tap('#project-tasks input')
    await p.waitForFunction(()=>document.querySelector('#project-state').textContent==='No next action')
    assert.match(await p.textContent('#project-advice'),/close the project/)
    await p.tap('#exit-project')
    await p.tap('#close-card')
    await p.fill('#query','Moje')
    const before=await read(p)
    await change(p,'pl')
    await change(p,'en')
    assert.equal(await p.inputValue('#query'),'Moje')
    assert.deepEqual(await read(p),before)
    assert.equal(await p.textContent('.row-copy span'),'Moje zadania')
    await p.tap('.title-button')
    assert.equal(await p.textContent('#goal-title'),'Moje zadania')
    assert.match(await p.textContent('#journal-content'),/Dodaj projekt/)
    await p.tap('#close-card')
    await go('przeglad')
    // Symuluj pojedynczy niespójny odczyt numeru rewizji w transakcji zapisu.
    await p.evaluate(()=>{
      const get = IDBObjectStore.prototype.get
      window.revisionTest = false
      IDBObjectStore.prototype.get = function(...args) {
        const request = get.apply(this,args)
        if (this.name==='preferences' && this.transaction.mode==='readwrite') {
          IDBObjectStore.prototype.get = get
          request.addEventListener('success',()=>{
            request.result.revision++
            window.revisionTest = true
          })
        }
        return request
      }
    })
    await p.press('#start-review','Enter')
    await p.waitForSelector('#review-work:visible, #error:visible')
    assert.equal(await p.textContent('#error'),'')
    assert(await p.evaluate(()=>window.revisionTest))
    assert.equal((await read(p)).revision,before.revision+1)
    assert.equal(await p.textContent('#review-title'),'Collect')
    await p.tap('#review-next')
    await p.waitForSelector('[data-group=missing]')
    assert.equal(await p.textContent('#review-title'),'Update')
    await go('kopia')
    await p.setInputFiles('#file',{name:'sample.json',mimeType:'application/json',buffer:Buffer.from('{}')})
    await p.waitForFunction(()=>document.querySelector('#result').textContent.includes('unchanged'))
    await p.tap('#open-menu')
    await p.tap('#menu [data-share=qr]')
    await p.waitForSelector('#invitation')
    const invitation=await p.inputValue('#invite-message')
    assert.match(invitation,/Install Cele on your phone/)
    assert.match(invitation,/Add to Home Screen/)
    assert.match(invitation,/instalacja=1&lang=en$/)
    assert(!invitation.includes('Moje zadania'))
    await p.waitForFunction(()=>document.querySelector('#invite-qr').naturalWidth===410)
    await preview(p,'share')
    await p.tap('#close-invite')
    console.log('Dane, komentarze i filtry zachowane, stan projektu, przegląd, błąd importu i udostępnianie offline OK')
    const trial=await context.newPage()
    listen(trial)
    await trial.goto(url+'proba.html')
    await trial.waitForSelector('#capture:enabled')
    await trial.tap('#trial summary')
    assert.match(await trial.textContent('#trial'),/Northern Lights/)
    await trial.tap('#open-list')
    await trial.waitForSelector('#goals li')
    assert.match(await trial.textContent('#goals'),/Start a balcony garden/)
    await change(trial,'pl')
    assert.match(await trial.textContent('#goals'),/ogród na balkonie/)
    assert.equal(await trial.evaluate(()=>localStorage.getItem('cele-ui-language')),'en')
    await trial.close()
    await change(p,'pl')
    await p.reload()
    await ready()
    assert.equal(await p.inputValue('#uiLanguage'),'pl')
    assert.equal(await p.textContent('#check-update'),'Sprawdź aktualizacje')
    serverOnline(true)
    const installed=await browser.newPage(options)
    listen(installed)
    await installed.goto(url+'?defaultLang=en')
    await installed.waitForSelector('#capture:enabled')
    assert.equal(await installed.inputValue('#uiLanguage'),'en')
    await change(installed,'pl')
    await installed.reload()
    await installed.waitForSelector('#capture:enabled')
    assert.equal(await installed.inputValue('#uiLanguage'),'pl')
    await installed.close()
    const guest=await browser.newPage(options)
    listen(guest)
    await guest.addInitScript(()=>{Storage.prototype.setItem=()=>{throw new Error('Storage unavailable')}})
    await guest.goto(url+'?instalacja=1&lang=en')
    await guest.waitForSelector('#install-guide')
    assert.equal(await guest.inputValue('#uiLanguage'),'en')
    await change(guest,'pl')
    assert(await guest.isVisible('#language-warning'))
    assert.deepEqual(errors,[])
    console.log('Tryb próbny, powrót do polskiego, angielskie zaproszenie i niedostępny zapis ustawień OK')
  } finally {serverOnline(true); await browser.close()}
}
