// Uruchamianie z katalogu repozytorium: node tests/cele.cjs
const assert = require('node:assert/strict')
const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const { chromium } = require('playwright')

const root = path.resolve('docs')
const baseVersion = fs.readFileSync('docs/sw.js','utf8').match(/cacheName = prefix \+ '([^']+)'/)[1]
let version = baseVersion, broken = false
const server = http.createServer((req, res) => {
  const name = new URL(req.url,'http://localhost').pathname
  const file = path.resolve(root, name.slice('/cele/'.length) || 'index.html')
  if (!name.startsWith('/cele/') || !file.startsWith(root + '/') || !fs.existsSync(file) ||
      !fs.statSync(file).isFile() || (broken && file.endsWith('gory.webp'))) {
    res.writeHead(404).end()
    return
  }
  const types = {js:'text/javascript', html:'text/html', css:'text/css', woff2:'font/woff2',
    png:'image/png', svg:'image/svg+xml', webp:'image/webp', webmanifest:'application/manifest+json'}
  res.setHeader('content-type', types[file.split('.').pop()] || 'text/plain')
  res.setHeader('cache-control','no-store')
  res.end(file.endsWith('sw.js') ? fs.readFileSync(file,'utf8').replace(baseVersion, version) : fs.readFileSync(file))
})

async function run() {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const url = 'http://127.0.0.1:' + server.address().port + '/cele/'
  const context = await chromium.launchPersistentContext('', {executablePath:process.env.CHROMIUM || '/usr/bin/chromium',viewport:{width:1280,height:840}})
  try {
    const p = await context.newPage()
    const errors = []
    p.setDefaultTimeout(7500)
    p.on('pageerror', err => errors.push(err.message))
    const see = selector => p.locator(selector).waitFor({state:'visible'})
    const ready = () => see('#offline svg')
    const theme = name => p.waitForFunction(value => document.documentElement.dataset.theme === value, name)
    const navigate = async id => {await p.goto(url + '#' + id); await see('#'+id)}
    await p.goto(url)
    await ready()
    await theme('light')
    await p.evaluate(() => document.fonts.ready)
    const cdp = await context.newCDPSession(p)
    const manifest = await cdp.send('Page.getAppManifest')
    assert.deepEqual(manifest.errors, [])
    assert.deepEqual((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors, [])
    assert.equal(await p.evaluate(async () => (await navigator.serviceWorker.ready).scope), url)
    console.log('Manifest, zakres i kryteria instalacji OK')
    if (process.env.PREVIEW) await p.screenshot({path:'/tmp/desktop.png'})
    for (const width of [320,360,760,1024,1280]) {
      await p.setViewportSize({width,height:800})
      await p.evaluate(()=>{ document.activeElement.blur(); document.documentElement.style.fontSize = '' })
      if (width===360 && process.env.PREVIEW) await p.screenshot({path:'/tmp/mobile.png',fullPage:true})
      for (const percent of [100,200]) {
        await p.evaluate(v => document.documentElement.style.fontSize = v+'%', percent)
        for (const id of ['start','marzenia','czytanie','zadania','ustawienia','kopia','instalacja','informacje']) {
          await navigate(id)
          assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), [width,percent,id].join(' '))
        }
        await navigate('start')
        await p.click('#open-menu')
        const menu = await p.locator('#menu').boundingBox()
        assert(menu.x>=0 && menu.x+menu.width<=width+1, 'Menu poza ekranem '+[width, percent, menu.x])
        await p.keyboard.press('Escape')
        assert.equal(await p.evaluate(()=>document.activeElement.id),'open-menu')
      }
    }
    await p.evaluate(() => document.documentElement.style.fontSize = '')
    await p.keyboard.press('Enter')
    await p.keyboard.press('Tab')
    await p.keyboard.press('Enter')
    await see('#ustawienia')
    for (const key of ['dark','oled','sepia','light','sage']) {
      await p.check('[value='+key+']')
      await theme(key)
    }
    await p.check('[value=large]')
    await p.waitForFunction(()=>document.documentElement.dataset.size==='large')
    await p.reload()
    await theme('sage')
    assert.equal(await p.locator('html').getAttribute('data-size'),'large')
    console.log('Pięć szerokości, tekst 200%, menu, klawiatura i zapis motywów OK')
    await p.click('#ustawienia a')
    const download = p.waitForEvent('download')
    await p.click('#kopia [data-export]')
    const copy = JSON.parse(fs.readFileSync(await (await download).path(),'utf8'))
    assert.deepEqual(copy.settings,{theme:'sage',size:'large'})
    await p.waitForFunction(()=>document.querySelector('#last').textContent.includes('Ostatnio'))
    await navigate('ustawienia')
    await p.check('[value=dark]')
    await theme('dark')
    await navigate('kopia')
    const upload = content => p.setInputFiles('#file',{name:'cele.json',mimeType:'application/json',buffer:Buffer.from(content)})
    for (const invalid of ['{',JSON.stringify({...copy,schema:2}),JSON.stringify({...copy,goals:[]}),
      JSON.stringify({...copy,settings:{theme:'wrong',size:'normal'}})]) {
      await p.evaluate(()=>document.querySelector('#result').textContent='')
      await upload(invalid)
      await p.waitForFunction(()=>document.querySelector('#result').textContent.includes('bez zmian'))
      await theme('dark')
    }
    await upload(JSON.stringify(copy))
    await p.click('#cancel')
    await theme('dark')
    await upload(JSON.stringify(copy))
    await p.click('#restore')
    await theme('sage')
    await p.reload()
    await theme('sage')
    // Oddzielny magazyn danych symuluje drugie urządzenie.
    const empty = await context.browser().newContext()
    const fresh = await empty.newPage()
    fresh.setDefaultTimeout(7500)
    await fresh.goto(url+'#kopia')
    await fresh.waitForFunction(()=>document.documentElement.dataset.theme==='light')
    await fresh.setInputFiles('#file',{name:'cele.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(copy))})
    await fresh.click('#restore')
    await fresh.waitForFunction(()=>document.documentElement.dataset.theme==='sage')
    assert.equal(await fresh.locator('html').getAttribute('data-size'),'large')
    await empty.close()
    const other = await context.newPage()
    await other.goto(url+'#ustawienia')
    await other.waitForFunction(()=>document.documentElement.dataset.theme==='sage')
    await navigate('ustawienia')
    await p.check('[value=sepia]')
    await theme('sepia')
    await other.check('[value=dark]')
    await other.waitForSelector('#error')
    assert.match(await other.textContent('#error'), /innej karcie/)
    assert.equal(await other.locator('html').getAttribute('data-theme'),'sepia')
    await other.close()
    await p.check('[value=sage]')
    await theme('sage')
    const noDB = await context.newPage()
    await noDB.addInitScript(()=>Object.defineProperty(window, 'indexedDB', {value:undefined}))
    await noDB.goto(url+'#ustawienia')
    await noDB.waitForSelector('#error')
    assert.equal(await noDB.locator('[value=sepia]').isDisabled(),true)
    await noDB.close()
    await p.evaluate(()=>{
      IDBObjectStore.prototype.put = function () {throw new DOMException('Brak miejsca', 'QuotaExceededError')}
    })
    await p.check('[value=dark]')
    await see('#error')
    await p.reload()
    await theme('sage')
    console.log('Konflikt kart, brak bazy i brak miejsca OK')
    console.log('Eksport, walidacja, anulowanie i przywrócenie ustawień OK')
    await navigate('marzenia')
    await p.click('summary')
    await p.click('[href="#czytanie"]')
    await p.click('#czytanie a')
    assert.equal(await p.locator('details[open]').count(),1)
    await navigate('zadania')
    await p.check('#samples input >> nth=0')
    await p.check('[value=all]')
    assert.equal(await p.textContent('#count'),'Wykonano 1 z 4')
    await p.evaluate(async () => {
      localStorage.setItem('fiszka-theme','dark')
      await caches.open('fiszka-offline-test')
    })
    await context.setOffline(true)
    await p.reload()
    await ready()
    await theme('sage')
    await navigate('start')
    assert(await p.evaluate(()=>Array.from(document.images).every(i=>i.naturalWidth>0)))
    console.log('Przykłady i wznowienie bez sieci OK')
    await context.setOffline(false)
    await navigate('instalacja')
    version = 'test-ok'
    await p.click('#check-update')
    await see('#refresh')
    await Promise.all([p.waitForEvent('load'),p.click('#refresh')])
    await ready()
    await theme('sage')
    assert.equal(await p.evaluate(()=>localStorage.getItem('fiszka-theme')),'dark')
    assert.deepEqual((await p.evaluate(()=>caches.keys())).sort(),['cele-assets-test-ok','fiszka-offline-test'])
    version = 'test-broken'
    broken = true
    await p.click('#check-update')
    await p.waitForFunction(()=>document.querySelector('#update-note').textContent.includes('Nie pobrano'))
    await context.setOffline(true)
    await p.reload()
    await ready()
    await theme('sage')
    assert(await p.evaluate(()=>caches.has('cele-assets-test-ok')))
    assert.deepEqual(errors,[])
    console.log('Aktualizacja, zachowanie danych, oddzielenie Fiszki i przerwane pobieranie OK')
  } finally { await context.close() }
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close())
