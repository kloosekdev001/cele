const assert = require('node:assert/strict')
const { chromium, webkit } = require('playwright')

module.exports = async function layout(url) {
  const safari = process.argv.includes('--webkit')
  const browser = safari ? await webkit.launch({executablePath:webkit.executablePath()})
    : await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
  try {
    const p = await browser.newPage({viewport:{width:360,height:800},isMobile:true,hasTouch:true})
    const errors = []
    p.on('pageerror',err=>errors.push(err.message))
    p.setDefaultTimeout(9000)
    await p.goto(url)
    await p.waitForSelector('#capture:enabled')
    await p.evaluate(()=>document.fonts.ready)
    await safeArea(p,safari)
    await installedHeader(browser,url)
    await backToTop(p,url)
    await p.evaluate(async()=>{
      const store = await import('./store.js')
      const trial = await import('./trial-store.js')
      const {state} = await trial.openDatabase()
      const now = new Date().toISOString()
      const title = 'Mapa'+'x'.repeat(65)
      state.goals[0].title = title
      state.tasks[0].title = title
      state.projects = [{id:'p1',goalId:null,title,note:title,created:now,modified:now,closed:null,trashed:null}]
      state.tasks[0].projectId = 'p1'
      state.notes = [{id:'n1',text:title,goalId:'g1',taskId:null,shoppingId:null,created:now,modified:now}]
      state.shopping = [{id:'s1',title,goalId:null,taskId:null,later:false,created:now,modified:now,items:[{id:'one',text:title,bought:false}]}]
      const db = await store.openDatabase(()=>{},()=>{})
      try { await store.snapshot(db,state,0) } finally {db.close()}
    })
    await p.reload()
    await p.waitForSelector('#capture:enabled')
    await p.evaluate(()=>document.fonts.ready)
    const problems = new Set()
    const sizes = [[320,568,200],[360,740,100],[360,740,200],[390,844,150],[667,320,135],[820,1180,200],[1280,800,100]]
    for (const lang of ['pl','en']) {
      if (lang==='en') {
        await p.click('#open-menu')
        await p.selectOption('#uiLanguage',lang)
      }
      for (const [width,height,size] of sizes) {
        await p.setViewportSize({width,height})
        const issues = await p.evaluate(async percent=>{
          document.documentElement.style.fontSize = percent+'%'
          const q = sel=>document.querySelector(sel)
          const issues = new Set()
          const name = el=>el.id || el.className || el.getAttribute('aria-label') || el.localName
          function check(root,view) {
            const issue = text=>issues.add(view+' '+text)
            const panel = root.matches('dialog')
            const outer = panel ? root : document.documentElement
            if (outer.scrollWidth>outer.clientWidth+1) issue('overflow '+(outer.scrollWidth-outer.clientWidth))
            if (panel) {
              const r = root.getBoundingClientRect()
              if (r.left< -1 || r.right>innerWidth+1 || r.top< -1 || r.bottom>innerHeight+1) issue('outside dialog')
            }
            const rects = []
            for (const control of root.querySelectorAll('button,a[href],select,input,textarea,summary')) {
              if (!control.getClientRects().length || control.matches('#skip-content,[disabled]')) continue
              const r = control.getBoundingClientRect()
              if (r.left< -1 || r.right>innerWidth+1) issue('outside '+name(control))
              // Znacznik bieżącego motywu wystaje o 3 px poza kafelek.
              if (control.matches('button,summary,a') && control.clientWidth &&
                  control.scrollWidth>control.clientWidth+(control.matches('#theme-choices [aria-pressed=true]') ? 3 : 2))
                issue('clipping '+name(control)+' '+(control.scrollWidth-control.clientWidth))
              if (control.closest('#feedback') || getComputedStyle(control).display==='inline') continue
              const sticky = !!control.closest('.spread,.buttons') && getComputedStyle(control.closest('.spread,.buttons')).position==='sticky'
              if (!sticky) {
                for (const [el,b] of rects) {
                  if (!el.contains(control) && Math.min(b.right,r.right)-Math.max(b.left,r.left)>1 &&
                      Math.min(b.bottom,r.bottom)-Math.max(b.top,r.top)>1) issue('overlap '+name(el)+' '+name(control))
                }
                rects.push([control,r])
              }
            }
            if (panel) for (const [control] of rects) {
              control.scrollIntoView({block:'center'})
              const r = control.getBoundingClientRect()
              const hit = document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
              if (!control.contains(hit)) issue('covered '+name(control)+' by '+(hit ? name(hit) : 'viewport'))
            }
          }
          function show(button,id,extra) {
            q(button).click()
            const dialog = q('#'+id)
            if (!dialog.open) throw new Error(id)
            if (extra) extra()
            check(dialog,id)
            dialog.close()
          }
          for (const id of ['discard','remove-comment','permanent','confirm','review-confirm']) {
            const panel = q('#'+id)
            panel.showModal()
            check(panel,id)
            panel.close()
          }
          check(q('header'),'header')
          show('#open-menu','menu')
          show('#menu [data-share=message]','invitation')
          show('#capture','task-editor')
          for (const section of document.querySelectorAll('main section')) {
            if (location.hash!=='#'+section.id) {
              const changed = new Promise(resolve=>window.addEventListener('hashchange',resolve,{once:true}))
              location.hash = section.id
              await changed
            }
            for (const details of section.querySelectorAll('details')) details.open = true
            check(section,section.id)
            if (section.id==='notatki') {
              for (const mode of ['note','task','tasks','list','append']) show('#notes button','note-editor',()=>{
                q('#note-action').value = mode
                q('#note-action').onchange()
                if (mode==='task') {
                  q('#convert-destination').value = 'now'
                  q('#convert-destination').onchange()
                }
                if (mode==='list') {
                  q('#convert-type').value = 'task'
                  q('#convert-type').onchange()
                }
              })
            }
            if (section.id==='zakupy') show('#current-lists button','shopping-editor',()=>{
              q('#shopping-meta').open = true
              q('#shopping-type').value = 'new'
              q('#shopping-type').onchange()
              show('#delete-shopping','notebook-remove')
            })
            if (section.id==='marzenia') {
              show('#goals .title-button','card',()=>{
                show('.add-comment','comment')
                show('#link-project','project-picker')
                show('#link-task','task-picker')
              })
              show('#goals .actions','card',()=>q('#status').click())
              show('#add','editor',()=>{q('#extras').open = true})
            }
            if (section.id==='zadania') {
              show('#tasks .task-edit','task-editor',()=>show('#delete-task','remove-task'))
              const view = q('#task-view')
              for (const value of [...Array.from(view.options,o=>o.value).filter(v=>v!=='all'),'all']) {
                view.value = value
                view.onchange()
                check(section,'zadania-'+value)
              }
              for (const list of ['calendar','waiting','now']) show('#add-task','task-editor',()=>{
                const select = q('#task-list')
                select.value = list
                select.onchange()
              })
            }
            if (section.id==='projekty') {
              show('#project-list button','project-card',()=>{
                show('#finish-project','project-close')
                show('#trash-project','project-decision')
              })
              show('#new-project','task-editor')
            }
          }
          const {feedback,clearFeedback} = await import('./feedback.js')
          const {msg} = await import('./i18n.js')
          feedback(msg('Ostatni krok wykonany.'),()=>{},msg('Otwórz projekt'))
          const bar = q('#feedback').getBoundingClientRect()
          const button = q('#undo').getBoundingClientRect()
          if (bar.top<0 || bar.bottom>innerHeight || bar.left<0 || bar.right>innerWidth ||
              button.height>parseFloat(getComputedStyle(q('#undo')).fontSize)*2.5+24 ||
              q('#feedback span').scrollHeight>q('#feedback span').clientHeight+1)
            issues.add('feedback '+Math.round(bar.height)+' / '+Math.round(button.height))
          clearFeedback()
          return [...issues]
        },size)
        if (issues.length) console.log(lang,width,height,size,issues.slice(0,20))
        issues.forEach(issue=>problems.add(issue))
      }
    }
    assert.deepEqual(errors,[])
    assert.deepEqual([...problems],[])
    console.log('Układ stron, okien i dostęp do kontrolek, polski i angielski, 320–1280 px OK')
  } finally { await browser.close() }
}

async function safeArea(p,safari) {
  // Chromium pozwala zmieniać env(). WebKit na Linuksie dostaje te same
  // wymiary przez zmienne CSS, bo nie ma systemowego paska iPhone'a.
  const cdp = safari ? null : await p.context().newCDPSession(p)
  const setInsets = async insets=>{
    if (cdp) return cdp.send('Emulation.setSafeAreaInsetsOverride',{insets})
    await p.evaluate(({top,topMax,left,right,bottom})=>{
      const style = document.documentElement.style
      for (const [edge,value] of Object.entries({top:Math.max(top,topMax),left,right,bottom}))
        style.setProperty('--safe-'+edge,value+'px')
    },insets)
  }
  for (const [width,height,top,topMax,left,right,bottom,gap] of [
    [360,740,0,0,0,0,0,12],
    [393,852,59,59,0,0,34,12],
    [393,852,0,59,0,0,34,12],
    [852,393,0,0,59,59,21,12],
    [375,812,44,0,0,0,34,12],
    [1280,800,0,0,0,0,0,0]
  ]) {
    await p.setViewportSize({width,height})
    await setInsets({top,topMax,left,right,bottom})
    await p.evaluate(()=>window.scrollTo(0,0))
    const offset = Math.max(top,topMax)+gap
    const bar = await p.locator('.bar').boundingBox()
    assert.equal(bar.y,offset,'Pozycja paska '+[width,height,top,topMax])
    for (const control of await p.locator('header a,header button').all()) {
      const r = await control.boundingBox()
      assert(r.y>=offset+8 && r.x>=left && r.x+r.width<=width-right, 'Skrót pod paskiem lub wycięciem')
    }
    await p.tap('#open-menu')
    const menu = await p.locator('#menu').boundingBox()
    assert(menu.y>=offset && menu.y+menu.height<=height-bottom && menu.x>=left && menu.x+menu.width<=width-right,
      'Menu poza bezpiecznym obszarem '+[width,height,JSON.stringify(menu)])
    await p.tap('#close-menu')
  }
  if (cdp) await cdp.detach()
  console.log('Pasek i menu, wycięcie, zmienny odstęp, obrót telefonu i komputer OK')
}

async function installedHeader(browser,url) {
  const size = {width:393,height:852}
  const p = await browser.newPage({viewport:size,screen:size,isMobile:true,hasTouch:true})
  await p.addInitScript(height=>{
    Object.defineProperty(navigator,'standalone',{value:true})
    // Playwright domyślnie zmienia również screen.height przy zmianie okna.
    Object.defineProperty(screen,'height',{value:height})
  },size.height)
  await p.goto(url)
  await p.waitForSelector('#capture:enabled')
  // Symulacja zerowego odczytu. Gdy system już wydzielił pasek,
  // zostawiamy tylko dodatkowe 12 px.
  for (const [height,expected] of [[852,64],[793,12],[852,64]]) {
    await p.setViewportSize({width:393,height})
    await p.waitForFunction(y=>document.querySelector('.bar').getBoundingClientRect().top===y,expected,{timeout:3000})
    await p.tap('#open-menu')
    assert((await p.locator('#menu').boundingBox()).y>=expected)
    await p.tap('#close-menu')
  }
  await p.close()
  console.log('Praca z ikony, zerowy odstęp i miejsce wydzielone przez system OK')
}

async function backToTop(p,url) {
  const button = p.locator('main > .to-top')
  const go = async route=>{
    await p.goto(url+'#'+route)
    await p.waitForSelector('#'+route)
    await p.evaluate(()=>scrollTo(0,0))
  }
  const scroll = async()=>{
    await button.waitFor({state:'visible'})
    await p.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight))
  }
  const top = async()=>{
    await p.waitForFunction(()=>window.scrollY===0 && document.activeElement.matches('.brand'))
    assert((await button.boundingBox()).y>=p.viewportSize().height)
  }
  await go('start')
  await p.setViewportSize({width:360,height:740})
  await p.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight))
  await p.waitForFunction(()=>window.scrollY>0)
  assert(await button.isHidden())
  await p.setViewportSize({width:360,height:480})
  await p.evaluate(()=>{document.documentElement.style.fontSize='200%'})
  await button.waitFor({state:'visible'})
  await p.setViewportSize({width:1280,height:1100})
  await button.waitFor({state:'hidden'})
  await p.setViewportSize({width:360,height:480})
  const routes = await p.locator('main section').evaluateAll(nodes=>nodes.map(node=>node.id))
  for (const route of routes) {
    await go(route)
    const long = await p.evaluate(()=>document.querySelector('footer').getBoundingClientRect().bottom>2*innerHeight)
    if (!long) {
      await button.waitFor({state:'hidden'})
      continue
    }
    await scroll()
    const box = await button.boundingBox()
    assert(box.y>=0 && box.y+box.height<=480 && box.width>=44 && box.height>=44,route)
    assert.equal(await button.getAttribute('title'),'Na górę')
    await button.tap()
    await top()
    assert.equal(p.url(),url+'#'+route)
  }
  await p.evaluate(()=>{document.documentElement.style.fontSize=''})
  await p.setViewportSize({width:360,height:740})
  await go('samouczek')
  await p.tap('#topic-notes')
  await p.tap('#lesson-next')
  await scroll()
  if (process.env.TOP_PREVIEW) await p.screenshot({path:process.env.TOP_PREVIEW+'-page.png'})
  await button.press('Enter')
  await top()
  assert.equal(await p.textContent('#lesson-count'),'Krok 2 z 5')
  await p.tap('#open-menu')
  const menu = p.locator('#menu')
  await menu.evaluate(node=>{node.scrollTop=node.scrollHeight})
  await menu.locator('.to-top').tap()
  assert(await menu.evaluate(node=>node.open && !node.scrollTop))
  await p.tap('#close-menu')
  await go('notatki')
  await p.tap('#notatki [data-new-note]')
  await p.fill('#note-text','Bazylia\nMięta')
  await p.selectOption('#note-action','list')
  const editor = p.locator('#note-editor')
  await editor.evaluate(node=>{node.scrollTop=node.scrollHeight})
  await editor.locator('.to-top').waitFor({state:'visible'})
  await editor.locator('.to-top').scrollIntoViewIfNeeded()
  if (process.env.TOP_PREVIEW) await p.screenshot({path:process.env.TOP_PREVIEW+'-editor.png'})
  await editor.locator('.to-top').press('Enter')
  assert(await editor.evaluate(node=>node.open && !node.scrollTop))
  assert.equal(await p.inputValue('#note-text'),'Bazylia\nMięta')
  assert.equal(await p.inputValue('#note-action'),'list')
  await p.tap('#cancel-note')
  await p.tap('#drop-edit')
  await p.setViewportSize({width:1280,height:800})
  await p.goto(url+'proba.html?lang=en#samouczek')
  await p.waitForSelector('#capture:enabled')
  await p.evaluate(()=>{for (const item of document.querySelectorAll('#guide-faq details')) item.open=true})
  await scroll()
  assert.equal(await button.getAttribute('title'),'Back to top')
  await button.click()
  await top()
  await p.goto(url)
  await p.waitForSelector('#capture:enabled')
  console.log('Powrót na górę, '+routes.length+' ekranów, klawiatura, menu, szkic i angielska próba OK')
}
