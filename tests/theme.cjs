const assert = require('node:assert/strict')
const fs = require('node:fs')
const { chromium, webkit } = require('playwright')

module.exports = async function theme(url, serverOnline) {
  const safari = process.argv.includes('--webkit')
  const browser = safari
    ? await webkit.launch({executablePath:webkit.executablePath()})
    : await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
  try {
    const p = await browser.newPage({viewport:{width:360,height:800},hasTouch:true,isMobile:true,locale:'pl-PL',colorScheme:'dark'})
    const errors = []
    p.on('pageerror',err=>errors.push(err.message))
    p.setDefaultTimeout(7500)
    const preview = async name => {
      if (process.env.THEME_PREVIEW) await p.screenshot({path:process.env.THEME_PREVIEW+'-'+name+'.png'})
    }
    const check = async (preference,active) => {
      await p.waitForFunction(([pref,color]) =>
        document.documentElement.dataset.theme === color &&
        document.querySelector('[data-choice][aria-pressed=true]')?.dataset.choice === pref &&
        document.querySelector('[name=theme]:checked')?.value === pref,[preference,active])
      assert.equal(await p.locator('[data-choice][aria-pressed=true]').count(),1)
      const header = {light:'#f5f4f0',dark:'#222529',sage:'#eaeee7'}
      assert.equal(await p.getAttribute('meta[name=theme-color]','content'),header[active])
    }
    const saved = () => p.evaluate(async()=>{
      const {openDatabase,snapshot} = await import('./store.js')
      const db = await openDatabase(()=>{},()=>{})
      try { return await snapshot(db) } finally {db.close()}
    })
    await p.goto(url)
    await p.waitForSelector('#offline svg')
    await check('light','light')
    await p.tap('#open-menu')
    await p.locator('[data-choice=system]').press('Enter')
    await check('system','dark')
    await preview('menu')
    const before = await saved()
    await p.emulateMedia({colorScheme:'light'})
    await check('system','light')
    await p.tap('#menu a[href="#ustawienia"]')
    await p.waitForSelector('#themes')
    await preview('ustawienia')
    await p.emulateMedia({colorScheme:'dark'})
    await check('system','dark')
    assert.deepEqual(await saved(),before)
    await p.goto(url+'#marzenia')
    await p.tap('#empty button')
    await p.fill('[name=title]','Przejść górskim szlakiem')
    await p.emulateMedia({colorScheme:'light'})
    await check('system','light')
    assert.equal(await p.inputValue('[name=title]'),'Przejść górskim szlakiem')
    await p.tap('#save-goal')
    await p.waitForSelector('.title-button')
    await p.goto(url+'#kopia')
    const download = p.waitForEvent('download')
    await p.tap('#kopia [data-export]')
    const data = fs.readFileSync(await (await download).path())
    assert.equal(JSON.parse(data).settings.theme,'system')
    await p.waitForFunction(()=>document.querySelector('#last').textContent.includes('Ostatnio'))
    await p.goto(url+'#ustawienia')
    await p.check('[name=theme][value=sage]')
    await check('sage','sage')
    await p.emulateMedia({colorScheme:'dark'})
    await check('sage','sage')
    await p.goto(url+'#kopia')
    await p.setInputFiles('#file',{name:'cele.json',mimeType:'application/json',buffer:data})
    await p.waitForSelector('#confirm[open]')
    assert.match(await p.textContent('#summary'),/Systemowy/)
    await p.tap('#restore')
    await check('system','dark')
    serverOnline(false)
    assert((await p.reload()).fromServiceWorker())
    await check('system','dark')
    await p.goto(url+'#ustawienia')
    await p.check('[name=theme][value=light]')
    await check('light','light')
    await p.check('[name=theme][value=system]')
    await check('system','dark')
    await p.setViewportSize({width:1280,height:840})
    await p.emulateMedia({colorScheme:'light'})
    await check('system','light')
    assert.equal((await saved()).goals[0].title,'Przejść górskim szlakiem')
    assert.deepEqual(errors,[])
    console.log('Motyw systemowy, stały wybór, edycja, kolor paska, kopia i ponowne otwarcie offline OK')
  } finally {await browser.close()}
}
