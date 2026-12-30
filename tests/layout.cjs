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
              for (const list of ['calendar','waiting']) show('#add-task','task-editor',()=>{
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
