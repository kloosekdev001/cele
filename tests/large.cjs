const assert = require('node:assert/strict')
const { chromium, webkit } = require('playwright')

module.exports = async function large(url, serverOnline) {
  const safari = process.argv.includes('--webkit')
  const browser = safari ? await webkit.launch({executablePath:webkit.executablePath()}) :
    await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
  try {
    const p = await browser.newPage({viewport:{width:360,height:720},hasTouch:true,isMobile:true,locale:'pl-PL'})
    p.setDefaultTimeout(9000)
    const errors=[]
    p.on('pageerror',err=>errors.push(err.message))
    const go = async name=>{await p.goto(url+'#'+name); await p.waitForSelector('#'+name)}
    await go('start')
    await p.waitForSelector('#offline svg')
    await p.waitForSelector('#capture:enabled')
    await p.evaluate(async()=>{
      const store = await import('./store.js')
      const {taskDefaults} = await import('./planner.js')
      const db = await store.openDatabase(()=>{},()=>{})
      const created='2030-01-01T10:00:00.000Z'
      const dates={created,modified:created,trashed:null}
      const array=(count,build)=>Array.from({length:count},(_,i)=>build(i+1))
      const goals=array(500,i=>({...dates,id:'g'+i,title:'Cel numer '+i,description:'',target:'',criterion:'',
        status:'active',statusAt:created,achievements:[],position:null,comments:[],history:[]}))
      const projects=array(100,i=>({...dates,id:'p'+i,goalId:'g'+i,title:'Projekt numer '+i,note:'',closed:null}))
      const tasks=array(3000,i=>({...dates,...taskDefaults,id:'t'+i,title:'Zadanie numer '+i,
        note:'Plan wyprawy',goalId:null,projectId:'p'+(1+(i-1)%100),completed:null,contexts:['Dom']}))
      const weekly={current:{started:created,step:1,skipped:[]},history:[]}
      try { await store.snapshot(db,{goals,order:goals.map(g=>g.id),projects,tasks,weekly},0) }
      finally { db.close() }
    })
    serverOnline(false)
    assert((await p.reload()).fromServiceWorker())
    await p.waitForSelector('#capture:enabled')
    const metrics = await p.evaluate(()=>({
      startMs:Math.round(performance.now()),nodes:document.getElementsByTagName('*').length
    }))
    await go('szukaj')
    metrics.searchMs=await p.evaluate(()=>{
      const input=document.getElementById('global-query')
      const start=performance.now()
      input.value='numer'
      input.dispatchEvent(new Event('input'))
      document.body.getBoundingClientRect()
      return Math.round(performance.now()-start)
    })
    metrics.results=await p.locator('#global-results button').count()
    console.log(safari?'WebKit':'Chromium', metrics)
    assert(metrics.nodes < 10000)
    assert.equal(metrics.results,50)
    assert.match(await p.textContent('#global-count'),/3600/)
    const pageOf = (root,index)=>p.locator(root+' .list-pages select').first().selectOption(String(index))
    const enter = sel=>p.locator(sel).first().press('Enter')
    const closed = sel=>p.waitForSelector(sel,{state:'hidden'})
    const preview = async name=>{
      if (process.env.LARGE_PREVIEW) await p.screenshot({path:process.env.LARGE_PREVIEW+'-'+name+'.png',animations:'disabled'})
    }
    await pageOf('#szukaj',71)
    assert.equal(await p.locator('#global-results strong').last().textContent(),'Zadanie numer 3000')
    await p.fill('#global-query','numer 3000')
    assert.equal(await p.locator('#global-results button').count(),1)
    assert.equal(await p.locator('#szukaj .list-pages').count(),0)
    await enter('#global-results button')
    assert.equal(await p.inputValue('#task-title'),'Zadanie numer 3000')
    await p.keyboard.press('Escape')
    await closed('#task-editor')
    await go('projekty')
    await pageOf('#projekty',1)
    await enter('#project-list button')
    assert.equal(await p.textContent('#project-title'),'Projekt numer 51')
    await p.keyboard.press('Escape')
    await closed('#project-card')
    await go('przeglad')
    const group='[data-group=next]'
    assert.equal(await p.locator(group+' [data-task]').count(),0)
    await enter(group+' summary')
    await p.waitForSelector(group+' [data-task]')
    await pageOf(group,15)
    assert.equal(await p.locator(group+' .task-edit').first().textContent(),'Zadanie numer 751')
    await go('marzenia')
    await enter('#marzenia .list-pages button:last-child')
    assert.equal(await p.evaluate(()=>document.activeElement.closest('li')?.dataset.id),'g51')
    await p.locator('#goals .title-button').first().blur()
    await preview('lista')
    await enter('#goals .actions')
    await p.fill('#move-position','501')
    await enter('#move-form button')
    assert(await p.isVisible('#card'))
    await p.fill('#move-position','500')
    await preview('pozycja')
    await enter('#move-position')
    await closed('#card')
    assert.equal(await p.evaluate(()=>document.activeElement.closest('li')?.dataset.id),'g51')
    assert.equal(await p.locator('#goals .rank').last().textContent(),'500')
    await p.locator('#goals .actions').last().press('Enter')
    await enter('[data-move=first]')
    await closed('#card')
    assert.equal(await p.locator('#goals li').first().getAttribute('data-id'),'g51')
    await enter('#read-list')
    await p.waitForSelector('#reading button')
    assert.equal(await p.locator('#reading button').count(),500)
    assert.equal(await p.locator('#reading button').first().textContent(),'Cel numer 51')
    await go('zadania')
    await pageOf('#zadania',59)
    assert.equal(await p.locator('#tasks .task-edit').first().textContent(),'Zadanie numer 2951')
    await enter('#tasks .task-edit')
    await p.fill('#task-note','Niezapisany szkic')
    await p.evaluate(()=>{
      const put=IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put=function(...args){
        if (this.name==='lists') {
          IDBObjectStore.prototype.put=put
          throw new DOMException('Brak miejsca','QuotaExceededError')
        }
        return put.apply(this,args)
      }
    })
    await enter('#save-task')
    await p.waitForSelector('#task-error')
    assert.match(await p.textContent('#task-error'),/Brak miejsca/)
    assert.equal(await p.inputValue('#task-note'),'Niezapisany szkic')
    assert.equal(await p.locator('#tasks .task-note').first().textContent(),'Plan wyprawy')
    assert(await p.locator('#task-error').evaluate(el=>{
      const rect=el.getBoundingClientRect()
      return el===document.activeElement && rect.top>=0 && rect.bottom<=innerHeight
    }))
    await preview('blad')
    await enter('#save-task')
    await closed('#task-editor')
    assert.equal(await p.evaluate(()=>document.activeElement.closest('li')?.dataset.task),'t2951')
    assert.equal(await p.locator('#tasks .task-note').first().textContent(),'Niezapisany szkic')
    for (const width of [320,360,1280]) {
      await p.setViewportSize({width,height:720})
      await p.evaluate(()=>document.documentElement.style.fontSize='200%')
      for (const name of ['zadania','projekty','przeglad','marzenia','szukaj']) {
        await go(name)
        if (name==='szukaj') await p.fill('#global-query','numer')
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' '+width)
        if (name==='marzenia') {
          await enter('#goals .actions')
          assert(await p.locator('#card').evaluate(el=>el.scrollWidth<=el.clientWidth))
          await p.keyboard.press('Escape')
          await closed('#card')
        }
      }
    }
    await p.evaluate(()=>document.documentElement.style.fontSize='')
    await p.setViewportSize({width:360,height:720})
    await go('zadania')
    await p.reload()
    await p.waitForSelector('#capture:enabled')
    await p.fill('#task-query','Niezapisany szkic')
    assert.equal(await p.locator('#tasks .task-edit').count(),1)
    assert.equal(await p.textContent('#tasks .task-edit'),'Zadanie numer 2951')
    await go('marzenia')
    assert.equal(await p.locator('#goals li').first().getAttribute('data-id'),'g51')
    console.log('3600 wpisów offline, strony, zmiana pozycji, wyszukiwanie, powrót z edycji i ponowienie zapisu OK')
    await p.addInitScript(()=>{
      const open=IDBFactory.prototype.open
      IDBFactory.prototype.open=function(...args) {
        IDBFactory.prototype.open=open
        throw new DOMException('Chwilowy błąd otwarcia','UnknownError')
      }
    })
    await p.reload()
    await p.waitForSelector('#retry-storage')
    assert(await p.isDisabled('#capture'))
    await enter('#retry-storage')
    await p.waitForSelector('#capture:enabled')
    assert.equal(await p.locator('#goals li').first().getAttribute('data-id'),'g51')
    await enter('#skip-content')
    assert.equal(await p.evaluate(()=>document.activeElement.tagName),'H1')
    await go('instalacja')
    const network = online=>p.evaluate(online=>{
      Object.defineProperty(navigator,'onLine',{value:online,configurable:true})
      dispatchEvent(new Event(online?'online':'offline'))
    },online)
    await network(false)
    await enter('#check-update')
    assert.match(await p.textContent('#update-note'),/Brak sieci/)
    assert(await p.isVisible('#network'))
    serverOnline(true)
    await network(true)
    await closed('#network')
    await enter('#check-update')
    await p.waitForFunction(()=>document.getElementById('update-note').textContent.includes('Masz aktualną'))
    console.log('Ponowne otwarcie bazy bez odświeżania, klawiatura, 200%, utrata sieci i powrót OK')
    assert.deepEqual(errors,[])
  } finally {serverOnline(true); await browser.close()}
}
