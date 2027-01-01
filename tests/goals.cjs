const assert = require('node:assert/strict')
const fs = require('node:fs')

module.exports = async function testGoals({p, context, url, navigate, theme, upload, ready}) {
  const shot = async name => {
    if (process.env.PREVIEW) await p.screenshot({path:'/tmp/'+name+'.png',fullPage:true})
  }
  const screen = (width=360) => p.setViewportSize({width,height:800})
  const titles = page => page.locator('#goals .row-copy span').allTextContents()
  const waitSave = () => p.waitForSelector('#editor[open], #card[open]', {state:'hidden'})
  const setGroup = value => p.selectOption('#group',value)
  const add = async (value, idea=false) => {
    await p.click('[data-add]:visible')
    await p.fill('[name=title]',value)
    await p.click(idea ? '#save-idea' : '#save-goal')
    await waitSave()
  }
  const row = i => p.locator('#goals li').nth(i)
  const action = async (i, selector) => {
    await row(i).locator('.actions').click()
    await p.click(selector)
    await waitSave()
  }
  const transition = async (i,value) => {
    await row(i).locator('.title-button').click()
    await p.click('#status')
    await p.click('#choices [value='+value+']')
    await waitSave()
  }

  await screen()
  await navigate('ustawienia')
  await p.check('[value=normal]')
  await p.check('[value=light]')
  await theme('light')
  await navigate('start')
  await p.click('.personal .go')
  await p.waitForSelector('#empty')
  await shot('empty')
  await p.click('#empty button')
  await p.fill('[name=title]','  ')
  await p.click('#save-goal')
  assert(await p.isVisible('#editor'))
  const a = 'Przejść z plecakiem przez Bieszczady'
  const b = 'Swobodnie rozmawiać po włosku'
  const c = 'Nauczyć się piec chleb na zakwasie'
  await p.fill('[name=title]', a)
  await p.click('#extras summary')
  await p.fill('textarea[name=description]', 'Jesienny szlak od Cisnej do Wołosatego')
  await p.fill('[name=criterion]', 'Cztery dni w górach')
  await p.fill('[name=target]', '2030-09-10')
  await shot('editor')
  await p.evaluate(()=>{const b=document.querySelector('#save-goal');b.click();b.click()})
  await waitSave()
  assert.deepEqual(await titles(p),[a])
  await add(b)
  await add(c)
  await add('Zobaczyć zorzę polarną', true)
  assert.equal(await p.inputValue('#group'),'idea')
  await setGroup('active')
  await p.fill('#query','SZLAK')
  assert.deepEqual(await titles(p),[a])
  assert.equal(await p.locator('.handle:visible').count(),0)
  await row(0).locator('.title-button').click()
  assert.match(await p.textContent('#goal-info'), /Cztery dni/)
  await p.click('#edit')
  await p.fill('textarea[name=description]','Odrzucony tekst')
  await p.keyboard.press('Escape')
  await p.click('#continue-edit')
  assert.equal(await p.inputValue('textarea[name=description]'),'Odrzucony tekst')
  await p.click('#cancel-edit')
  await p.click('#drop-edit')
  assert.equal(await p.inputValue('#query'),'SZLAK')
  await row(0).locator('.title-button').click()
  await p.click('#edit')
  await p.fill('textarea[name=description]','Szlak na wrzesień')
  await p.click('#save-goal')
  await waitSave()
  await p.click('#clear')
  await p.waitForSelector('#feedback',{state:'hidden'})
  await p.evaluate(()=>document.activeElement.blur())
  await shot('goals')
  // Zmiana kolejności dotykiem na telefonie, powrót klawiaturą.
  const touch = await context.newCDPSession(p)
  const handle = await row(0).locator('.handle').boundingBox()
  const dest = await row(2).locator('.handle').boundingBox()
  const x = handle.x + handle.width/2
  for (const [type,y] of [['touchStart',handle.y+20],['touchMove',dest.y+38],['touchEnd',null]]) {
    await touch.send('Input.dispatchTouchEvent',{type,touchPoints:y ? [{x,y}] : []})
  }
  await p.waitForSelector('#feedback:not([hidden])')
  await p.waitForFunction(t=>document.querySelector('#goals li:first-child .row-copy span')?.textContent===t,b)
  assert.deepEqual(await titles(p),[b,c,a])
  await action(2,'[data-move=first]')
  await touch.detach()
  for (const width of [320,360,1200]) {
    await screen(width)
    await p.evaluate(()=>document.documentElement.style.fontSize='200%')
    await row(0).locator('.title-button').click()
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
      document.querySelector('#card').scrollWidth<=document.querySelector('#card').clientWidth))
    await p.click('#edit')
    assert(await p.evaluate(()=>document.querySelector('#editor').scrollWidth<=document.querySelector('#editor').clientWidth))
    await p.click('#cancel-edit')
    await p.evaluate(()=>document.documentElement.style.fontSize='')
  }
  await row(2).locator('.actions').press('Enter')
  await p.locator('[data-move=first]').press('Enter')
  await waitSave()
  assert.deepEqual(await titles(p),[c,a,b])
  assert(await p.evaluate(()=>document.activeElement.classList.contains('actions')))
  await row(0).locator('.handle').dragTo(row(2),{targetPosition:{x:50,y:55}})
  await p.waitForFunction(title=>document.querySelector('#goals li:first-child .row-copy span')?.textContent===title,a)
  assert.deepEqual(await titles(p),[a,b,c])
  await action(1,'[data-move=down]')
  await p.click('#read-list')
  await p.waitForSelector('#reading p')
  assert.deepEqual(await p.locator('#reading p').allTextContents(),[a,c,b])
  await p.click('#czytanie a')
  await transition(1,'done')
  await setGroup('done')
  assert.match(await p.textContent('#goals'),/Osiągnięto/)
  await transition(0,'later')
  await setGroup('later')
  await transition(0,'active')
  await setGroup('active')
  assert.deepEqual(await titles(p),[a,b,c])
  await action(1,'#trash')
  await p.click('#undo')
  await p.waitForFunction(()=>document.querySelectorAll('#goals li').length===3)
  assert.deepEqual(await titles(p),[a,b,c])
  await action(1,'#trash')
  await setGroup('trash')
  await action(0,'#recover')
  await setGroup('active')
  assert.deepEqual(await titles(p),[a,b,c])
  await add('<b>Test</b>')
  assert.equal(await p.locator('#goals b').count(),0)
  await action(3,'#trash')
  await setGroup('trash')
  await row(0).locator('.actions').click()
  await p.click('#delete')
  await p.click('#keep')
  await p.click('#delete')
  await p.click('#erase')
  await waitSave()
  assert.deepEqual(await titles(p),[])
  await setGroup('active')
  await action(1,'#trash')
  await context.setOffline(true)
  await p.reload()
  await ready()
  await theme('light')
  assert.deepEqual(await titles(p),[a,c])
  await add('Założyć ogród na balkonie')
  await context.setOffline(false)
  // Błąd drugiego zapisu transakcji nie może pozostawić zmian ani usunąć szkicu.
  await p.evaluate(()=>{
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function(...args) {
      if (this.name==='lists') {
        IDBObjectStore.prototype.put=put
        throw new DOMException('Brak miejsca','QuotaExceededError')
      }
      return put.apply(this,args)
    }
  })
  await row(0).locator('.actions').click()
  await p.click('#edit')
  await p.fill('[name=title]','Niezapisany szkic')
  await p.click('#save-goal')
  await p.waitForSelector('#form-error')
  assert.equal(await p.inputValue('[name=title]'),'Niezapisany szkic')
  await p.click('#cancel-edit')
  await p.click('#drop-edit')
  await p.reload()
  await theme('light')
  assert.equal((await titles(p))[0],a)
  console.log('Dodawanie, edycja, anulowanie, wyszukiwanie, kolejność, stany, kosz i zapis offline OK')

  await navigate('kopia')
  const download = p.waitForEvent('download')
  await p.click('#kopia [data-export]')
  const copy = JSON.parse(fs.readFileSync(await (await download).path(),'utf8'))
  assert.equal(copy.schema,10)
  assert.equal(copy.goals.length,5)
  assert.equal(copy.goals.find(g=>g.title===c).achievements.length,1)
  assert.equal(copy.goals.find(g=>g.title===a).description,'Szlak na wrzesień')
  const legacy = {app:'cele', schema:1, settings:{theme:'dark',size:'normal'},exportedAt:copy.exportedAt}
  await upload(JSON.stringify(legacy))
  await p.click('#restore')
  await theme('dark')
  await navigate('marzenia')
  assert.deepEqual(await titles(p),[a,c,'Założyć ogród na balkonie'])
  await navigate('kopia')
  for (const bad of [{...copy, goals:copy.goals.concat(copy.goals[0])},
    {...copy,order:[...copy.order,copy.order[0]]},{...copy,order:copy.order.slice(1)}]) {
    await p.evaluate(()=>document.querySelector('#result').textContent='')
    await upload(JSON.stringify(bad))
    await p.waitForFunction(()=>document.querySelector('#result').textContent.includes('bez zmian'))
  }

  for (const version of [1,2,3,4,5,6,7,8,9]) {
    const other = await context.browser().newContext()
    try {
      const restored = await other.newPage()
      restored.setDefaultTimeout(7500)
      await restored.goto(url+'makiety.html')
      await restored.evaluate(({version,goals,order})=>new Promise((resolve,reject)=>{
        const req=indexedDB.open('cele',version)
        req.onupgradeneeded=()=>{
          req.result.createObjectStore('preferences')
          if (version>=2) {
            const data={goals,order}
            if (version>=3) data.sessions=[]
            if (version>=4) {
              const created='2030-02-01T22:00:00.000Z'
              data.tasks=['Bilet','Mapa'].map((title,i)=>({
                id:'task-'+i, title, created, note:'Opis', goalId:order[0], completed:i ? created : null
              }))
              if (version>=5) data.tasks = data.tasks.map(t=>({...t,
                modified:created,list:'next',contexts:['Telefon'],day:'',time:'',due:'2030-03-01',
                waiting:'',review:'',cancelled:null,trashed:null}))
              if (version>=6) {
                if (version>=7) data.recovery=[]
                if (version>=8) {
                  data.notes=[{id:'n',text:'Szlak',created,modified:created,taskId:'task-0',goalId:null}]
                  data.shopping=[{id:'s',title:'Wyjazd',created,modified:created,later:true,
                    items:[{id:'a',text:'Woda',bought:true}]}]
                }
                if (version>=9) {
                  data.notes[0].shoppingId=null
                  data.shopping[0].taskId=data.shopping[0].goalId=null
                }
                data.tasks=data.tasks.map(t=>({...t,projectId:null}))
                data.weekly={current:{started:created,step:1,skipped:[0]},history:[]}
                data.projects=[{id:'p1',goalId:order[0],title:'Wyprawa',note:'',created,modified:created,closed:null,...(version>=7 ? {trashed:null} : {})}]
              }
            }
            req.result.createObjectStore('lists').put(data,'goals')
          }
        }
        req.onsuccess=()=>{
          const tx=req.result.transaction('preferences','readwrite')
          const settings={theme:'oled',size:'large'}
          if (version>=3) settings.counter=false
          tx.objectStore('preferences').put({settings,revision:7,lastExport:null},'current')
          tx.oncomplete=()=>{req.result.close();resolve()}
          tx.onabort=reject
        }
      }),{version,goals:version>=3 ? copy.goals : copy.goals.map(({comments,history,...rest})=>rest),order:copy.order})
      await restored.goto(url+'#kopia')
      await restored.waitForSelector('html[data-theme=oled][data-size=large]')
      assert.equal(await restored.isChecked('#counter'),version<3)
      if (version>=8) {
        const {notes,shopping}=await restored.evaluate(async()=>{
          const store=await import('./store.js')
          const db=await store.openDatabase(()=>{},()=>{})
          try {return await store.snapshot(db)} finally {db.close()}
        })
        assert.equal(notes[0].taskId,'task-0')
        assert.equal(notes[0].shoppingId,null)
        assert.equal(shopping[0].goalId,null)
        assert.equal(shopping[0].taskId,null)
        assert(shopping[0].later && shopping[0].items[0].bought)
      }
      if (version>=4) {
        if (version>=6) {
          await restored.goto(url+'#projekty')
          await restored.waitForSelector('#project-list button')
          assert.match(await restored.textContent('#project-list'),/Wyprawa/)
        }
        await restored.goto(url+'#zadania')
        await restored.waitForSelector('#tasks .task-target')
        assert.deepEqual(await restored.locator('#tasks .task-edit').allTextContents(),['Bilet','Mapa'])
        assert.deepEqual(await restored.locator('#tasks .task-target').allTextContents(),[a,a])
        assert(await restored.locator('#tasks input').last().isChecked())
        if (version>=5) assert.match(await restored.locator('#tasks .task-info').first().textContent(),/Termin.*Telefon/)
        await restored.selectOption('#task-view','next')
        assert.deepEqual(await restored.locator('#tasks .task-edit').allTextContents(),['Bilet'])
      }
      if (version>=2) {
        await restored.goto(url+'#marzenia')
        assert.deepEqual(await titles(restored),[a,c,'Założyć ogród na balkonie'])
        await restored.locator('.title-button').nth(1).click()
        await restored.click('[data-panel=history]')
        const history = await restored.textContent('#journal-content')
        if (version===2) assert.match(history,/Osiągnięto cel/)
        else assert.match(history,/Odłożone → Na liście.*Osiągnięte → Odłożone.*Na liście → Osiągnięte/)
        await restored.click('#close-card')
        await restored.goto(url+'#kopia')
      }
      await restored.setInputFiles('#file',{name:'cele.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(copy))})
      await restored.click('#restore')
      await restored.waitForSelector('html[data-theme=light]')
      await restored.goto(url+'#marzenia')
      assert.deepEqual(await titles(restored),[a,c,'Założyć ogród na balkonie'])
      await restored.selectOption('#group','idea')
      assert.deepEqual(await titles(restored),['Zobaczyć zorzę polarną'])
      await restored.selectOption('#group','trash')
      assert.deepEqual(await titles(restored),[b])
    } finally { await other.close() }
  }
  await navigate('ustawienia')
  await p.check('[value=sage]')
  await theme('sage')
  console.log('Migracja z baz 1–9, kopie ustawień i wpisów oraz odtworzenie w drugim profilu OK')
}
