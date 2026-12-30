import { msg, locale, setupLanguage, translateStatus } from './i18n.js'
import { icon } from './icon.js'
import { setupGoals } from './goals.js'
import { themes, sizes, readBackup, exportText } from './store.js'
import { setupSharing } from './share.js'
import { setupPwa } from './pwa.js'

const el = id => document.getElementById(id)
const trial = !!el('trial')
const {openDatabase,snapshot} = await import(trial ? './trial-store.js' : './store.js')
let dateTimer
function showDate() {
  clearTimeout(dateTimer)
  goals.reading.counter()
  goals.tasks.tick()
  const date = new Date()
  el('today').textContent = date.toLocaleDateString(locale, {weekday:'long', day:'numeric', month:'long'})
  el('today').dateTime = date.toISOString()
  dateTimer = setTimeout(showDate, new Date(date.getFullYear(), date.getMonth(), date.getDate()+1) - date + 100)
}

const menu = el('menu')
const trigger = el('open-menu')
trigger.onclick = () => {
  menu.showModal()
  trigger.setAttribute('aria-expanded', 'true')
}
menu.onclose = () => trigger.setAttribute('aria-expanded', 'false')
el('close-menu').onclick = () => menu.close()
menu.onclick = event => {
  if (event.target.closest('a')) menu.close()
}
for (const panel of [menu, el('invitation')]) {
  panel.addEventListener('click', event => {
    if (event.target !== panel) return
    const {left, top, right, bottom} = panel.getBoundingClientRect()
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) panel.close()
  })
}

const pages = Array.from(document.querySelectorAll('main section'))
let current
const auxiliary = new Set(['szukaj','ustawienia','kopia','instalacja','samouczek','informacje'])
const trail = []
el('skip-content').onclick = () => current.querySelector('h1').focus()
const positions = new Map()
function renderRoute() {
  const destination = pages.find(node => '#' + node.id === location.hash)
  const blocked = trial && ['kopia','instalacja'].includes(destination?.id)
  const page = blocked || !destination ? el('start') : destination
  const from = current?.id
  if (current) positions.set(current, window.scrollY)
  if (el('editor').open || el('comment').open || el('task-editor').open) {
    history.replaceState(null, '', '#' + current.id)
    if (el('remove-task').open) el('remove-task').close()
    else if (!el('discard').open) {
      const cancel = el('task-editor').open ? 'cancel-task' : el('comment').open ? 'cancel-comment' : 'cancel-edit'
      el(cancel).click()
    }
    return
  }
  for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close()
  el('feedback').hidden = true
  el('task-result').textContent = ''
  for (const node of pages) node.hidden = node !== page
  for (const link of document.querySelectorAll('nav a, #menu a')) {
    if (link.hash === '#' + page.id) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  }
  // Powrót przez ekrany pomocnicze zachowuje moduł i pozycję przewijania.
  const previous = trail.indexOf(page.id)
  if (previous>=0) trail.splice(previous)
  else if (!auxiliary.has(page.id)) trail.length = 0
  else if (from && from!==page.id) trail.push(from)
  if (trial && current) el('trial').querySelector('details').open = false
  el('back').hidden = page.id === 'start'
  el('back').href = trail.length ? '#'+trail.at(-1) : page.id === 'czytanie' ? '#marzenia' :
    ['projekty','przeglad'].includes(page.id) ? '#zadania' : '#start'
  const title = page.querySelector('h1')
  setPageTitle(page)
  if (current) title.focus({preventScroll:true})
  const resume = previous>=0 || page.id === 'start' || (page.id==='zadania' && ['projekty','przeglad'].includes(from)) || (page.id === 'marzenia' && current?.id === 'czytanie')
  current = page
  if (page.id === 'czytanie') goals.reading.enter()
  window.scrollTo(0, resume ? positions.get(page) || 0 : 0)
}
history.scrollRestoration = 'manual'
window.addEventListener('hashchange', renderRoute)

// Samouczek zmienia wyłącznie widok przykładu. Nie korzysta z magazynu wpisów.
function setupLesson() {
  const lesson = el('samouczek').querySelector('.lesson')
  const steps = lesson.querySelectorAll('article')
  const last = steps.length - 1
  const next = el('lesson-next')
  const prev = el('lesson-prev')
  const reset = el('lesson-reset')
  const count = el('lesson-count')
  const progress = el('lesson-progress')
  let index = 0

  function translateLesson() {
    count.textContent = index === last ? msg('Gotowe') : msg('Krok ') + (index + 1) + msg(' z ') + last
    next.querySelector('span').textContent = index === last - 1 ? msg('Zakończ samouczek') : msg('Dalej')
  }
  function show(step) {
    if (step < 0 || step > last) return
    steps[index].hidden = true
    index = step
    const current = steps[index]
    current.hidden = false
    const done = index === last
    translateLesson()
    progress.value = Math.min(index + 1, last)
    next.hidden = done
    prev.hidden = !index
    reset.hidden = el('lesson-list').hidden = !done
    current.querySelector('h3').focus({preventScroll:true})
    if (lesson.getBoundingClientRect().top < 0) lesson.scrollIntoView({block:'start'})
  }
  prev.onclick = () => show(index - 1)
  next.onclick = () => show(index + 1)
  reset.onclick = () => show(0)
  return translateLesson
}
const translateLesson = setupLesson()

// Przykłady nie trafiają do bazy ani do kopii zapasowej.
const sampleTasks = [
  ['today','Sprawdź połączenia do Cisnej'],
  ['today','Zaznacz schroniska na mapie'],
  ['waiting','Potwierdzenie rezerwacji noclegu'],
  ['next','Przygotuj listę rzeczy do spakowania']
]
for (const [group, title] of sampleTasks) {
  const label = document.createElement('label')
  const box = document.createElement('input')
  box.type = 'checkbox'
  label.dataset.group = group
  label.append(box, title)
  el('samples').append(label)
}
function filterTasks() {
  const filter = document.querySelector('[name=filter]:checked').value
  let total = 0, done = 0
  for (const item of el('samples').children) {
    item.hidden = filter !== 'all' && item.dataset.group !== filter
    if (!item.hidden) {
      total++
      if (item.firstChild.checked) done++
    }
  }
  el('count').textContent = msg('Wykonano ') + done + msg(' z ') + total
}
el('task-demo').onchange = filterTasks
filterTasks()

const systemDark = matchMedia('(prefers-color-scheme: dark)')
const themeIcons = {light:'day', dark:'moon', sage:'leaf', sepia:'book', oled:'bolt', system:'auto'}
for (const [value, symbol] of Object.entries(themeIcons)) {
  const name = themes[value]
  const choice = document.createElement('button')
  choice.dataset.choice = value
  if (value === 'system') {
    choice.append(icon(symbol), name, icon('mark'))
    el('theme-choices').after(choice)
  } else {
    const preview = document.createElement('span')
    preview.dataset.theme = value
    preview.append(icon(symbol), icon('mark'))
    choice.append(preview, name)
    el('theme-choices').append(choice)
  }
  choice.onclick = () => save(() => ({settings:{...state.settings, theme:value}}))

  const label = document.createElement('label')
  const input = document.createElement('input')
  input.type = 'radio'
  input.name = 'theme'
  input.value = value
  const swatch = document.createElement('i')
  if (value !== 'system') swatch.dataset.theme = value
  else input.setAttribute('aria-describedby', 'system-hint')
  swatch.append(icon(symbol))
  label.append(input, swatch, name)
  el('themes').append(label)
}

let db, opening, state, pending, outdated = false
const dialog = el('confirm')
const controls = document.querySelectorAll('#task-view, #task-tools input, #task-tools select, #task-tools button, #global-query, [data-add], [data-planning], #add-task, #first-task, #capture, #group, #query, #ustawienia input, [data-choice], [data-export], #choose, #restore')
const lock = locked => controls.forEach(node => { node.disabled = locked })
function showError(message) {
  if (message && menu.open) menu.close()
  el('error').hidden = !message
  el('error').textContent = message
}
// Błąd może pojawić się poza ekranem, zwłaszcza przy powiększeniu tekstu.
// Fokus w aktywnym oknie prowadzi od komunikatu do kolejnej próby zapisu.
const alerts = new MutationObserver(records=>{
  for (const {target} of records) {
    if (!target.textContent || !target.getClientRects().length) continue
    const panel = target.closest('dialog')
    if (!panel && document.querySelector('dialog[open]')) continue
    target.focus({preventScroll:true})
    if (document.activeElement===target) target.scrollIntoView({block:'center'})
  }
})
for (const alert of document.querySelectorAll('[role=alert]')) {
  alert.tabIndex = -1
  alerts.observe(alert,{childList:true})
}
function applyTheme(theme) {
  const active = theme === 'system' ? (systemDark.matches ? 'dark' : 'light') : theme
  document.documentElement.dataset.theme = active
  document.querySelector('meta[name=theme-color]').content =
    getComputedStyle(document.documentElement).getPropertyValue('--header').trim()
}
// Zmiana wyglądu systemu nie zapisuje ustawień i nie przebudowuje otwartych formularzy.
function syncSystemTheme() {
  if (state?.settings.theme === 'system') applyTheme('system')
}
if (systemDark.addEventListener) systemDark.addEventListener('change', syncSystemTheme)
else systemDark.addListener(syncSystemTheme)

function paint() {
  goals.render()
  const { theme, size } = state.settings
  applyTheme(theme)
  document.documentElement.dataset.size = size
  for (const input of document.querySelectorAll('#ustawienia input')) {
    input.checked = input.type === 'checkbox' ? state.settings[input.name] : state.settings[input.name] === input.value
  }
  for (const choice of menu.querySelectorAll('[data-choice]')) {
    choice.setAttribute('aria-pressed', String(choice.dataset.choice === theme))
  }
  el('last').textContent = state.lastExport
    ? msg('Ostatnio utworzona kopia — ') + new Date(state.lastExport).toLocaleString(locale)
    : msg('W tym profilu nie utworzono jeszcze kopii.')
  el('settings-last').textContent = el('last').textContent
}
// Po uśpieniu telefonu przeglądarka może zamknąć połączenie z IndexedDB.
// Otwieramy je raz dla wszystkich oczekujących operacji. Rewizja pozostaje
// bez zmian, więc wznowiony zapis nadal wykrywa konflikt z drugą kartą.
async function connection() {
  if (outdated) throw new Error(msg('Zmieniono wersję bazy.'))
  if (db) return db
  if (!opening) {
    opening = openDatabase(() => {
      outdated = true
      unavailable()
    }, closed => {
      if (db === closed) db = null
    }).then(opened => {
      db = opened
      return db
    }).finally(() => { opening = null })
  }
  return opening
}

function unavailable() {
  db = null
  lock(true)
  el('retry-storage').hidden = outdated
  showError(outdated ? msg('Baza Cele została zaktualizowana. Skopiuj niezapisany tekst i odśwież stronę.') :
    msg('Brak dostępu do bazy Cele. Zamknij inne karty aplikacji i sprawdź ustawienia przeglądarki. Zapis i kopie są wyłączone.'))
}
// Zachowaj kolejność szybkich zmian motywu i rozmiaru z tej samej karty.
let queue = Promise.resolve()
function save(getPatch) {
  queue = queue.then(() => commit(getPatch()))
  return queue
}

async function saveSnapshot(database, patch, original) {
  try {
    return await snapshot(database, patch, original.revision)
  } catch (error) {
    if (error?.message!=='conflict') throw error
    // Po przerwaniu transakcji sprawdź, czy konflikt rzeczywiście wystąpił.
    // Jedna ponowna próba tylko dla identycznych danych, z pierwotną rewizją.
    const check = await snapshot(database)
    if (check.revision!==original.revision || JSON.stringify(check)!==JSON.stringify(original)) throw error
    return snapshot(database, patch, original.revision)
  }
}

async function commit(patch) {
  try {
    state = await saveSnapshot(await connection(), patch, state)
    showError('')
    paint()
    return true
  } catch (error) {
    if (outdated) return false
    if (!db) {
      showError(msg('Nie można połączyć się z bazą. Zachowaj wpisany tekst i ponów zapis.'))
    } else if (error?.message === 'conflict') {
      try { state = await snapshot(await connection()) } catch { unavailable(); return false }
      showError(msg('Dane zmieniono w innej karcie. Sprawdź bieżący stan i ponów zmianę.'))
    } else if (error?.name==='QuotaExceededError') {
      showError(msg('Brak miejsca na urządzeniu. Nie zapisano zmian. Zwolnij miejsce bez usuwania danych Cele i ponów zapis.'))
    } else {
      showError(msg('Nie udało się zapisać danych. Sprawdź wolne miejsce i spróbuj ponownie.'))
    }
    paint()
    return false
  }
}

el('ustawienia').onchange = event => {
  const {name} = event.target
  const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value
  save(() => ({settings:{...state.settings, [name]:value}}))
}
for (const button of document.querySelectorAll('[data-export]')) {
  button.onclick = async () => {
    if (trial) return
    // Nie eksportuj nieaktualnej listy po edycji w drugiej karcie.
    await queue
    let current
    try { current = await snapshot(await connection()) } catch {
      dialog.close()
      showError(msg('Nie można odczytać bieżących danych. Spróbuj ponownie utworzyć kopię.'))
      return
    }
    if (current.revision !== state.revision) {
      dialog.close()
      state = current
      paint()
      showError(msg('Dane zmieniono w innej karcie. Sprawdź bieżący stan i ponów pobieranie kopii.'))
      return
    }
    const date = new Date().toISOString()
    const file = new Blob([exportText(current, date)], {type:'application/json'})
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = 'cele-' + date.slice(0,19).replaceAll(':','-') + '.json'
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(link.href), 60000)
    if (!await save(() => ({lastExport:date}))) dialog.close()
  }
}
el('choose').onclick = () => el('file').click()
el('file').onchange = async event => {
  if (trial) return
  const file = event.target.files[0]
  event.target.value = ''
  if (!file) return
  el('result').textContent = ''
  try {
    pending = await readBackup(file)
    const {settings,goals} = pending
    el('confirm-title').textContent = goals ? msg('Zastąpić wszystkie dane?') : msg('Zastąpić ustawienia?')
    const counts = goals
      ? msg('Kopia zastąpi wszystkie obecne cele (') + state.goals.length + msg(') i sprawy (') + state.tasks.length +
        msg('). Cele w kopii — ') + goals.length + msg(', w tym w koszu — ') + goals.filter(g => g.trashed).length +
        msg('. Sprawy w kopii (w tym skrzynka, materiały i kosz) — ') + pending.tasks.length + '. ' +
        msg('Projekty — ')+pending.projects.length+msg('. Przeglądy tygodnia — ')+pending.weekly.history.length+
        (pending.weekly.current ? msg(' i jeden w toku. ') : '. ') +
        (state.projects.length && !pending.projects.length ? msg('Kopia usunie wszystkie obecne projekty. ') : '') +
        ((state.weekly.current || state.weekly.history.length) && !pending.weekly.current && !pending.weekly.history.length ?
          msg('Kopia usunie dotychczasowe przeglądy tygodnia. ') : '') +
        (state.tasks.length && !pending.tasks.length ? msg('Ta kopia usunie wszystkie obecne zadania i ich powiązania. ') : '')
      : msg('Kopia z wersji 0.1. Twoje wpisy pozostaną bez zmian. ')
    const details = goals ? msg('Komentarze — ') + goals.reduce((n,g) => n + g.comments.length,0) +
      msg('. Przeglądy — ') + pending.sessions.length + msg('. Obecne komentarze, historia i przeglądy zostaną zastąpione. ') : ''
    el('summary').textContent = counts + details + msg('Motyw „') + msg(themes[settings.theme]) + msg('”, rozmiar tekstu „') + msg(sizes[settings.size]) + '”.'
    dialog.showModal()
  } catch (error) {
    el('result').textContent = error.message + msg(' Dane pozostały bez zmian.')
  }
}
el('cancel').onclick = () => dialog.close()
el('restore').onclick = async () => {
  if (trial) return
  dialog.close()
  const copy = pending
  if (await save(() => copy.goals ? copy : {settings:{...state.settings, ...copy.settings}})) {
    if (copy.goals) {
      el('group').value = 'active'
      el('group').onchange()
      goals.tasks.selectView('all')
    }
    el('result').textContent = msg('Przywrócono dane z pliku.')
  } else {
    el('result').textContent = msg('Nie przywrócono kopii. Wpisy nie zostały zastąpione. Wybierz plik ponownie po rozwiązaniu problemu.')
  }
}

const goals = setupGoals(() => state, save)
function setPageTitle(page) {
  document.title = (trial ? msg('Próba · ') : '') +
    (page.id==='start' ? 'Cele' : page.querySelector('h1').textContent+' – Cele')
}
function localiseView() {
  translateLesson()
  filterTasks()
  showDate()
  setPageTitle(current)
}
setupLanguage(trial, previous=>{
  for (const id of ['network','update-note','version-label','check-update','error','session-error','review-error']) {
    translateStatus(el(id),previous)
  }
  translateStatus(el('offline').querySelector('span'),previous)
  el('feedback').hidden = true
  el('task-result').textContent = ''
  el('result').textContent = ''
  if (trial && db && state) db.translateExamples(previous,state)
  if (state) paint()
  localiseView()
})
if (!trial) setupSharing()
renderRoute()
localiseView()
async function resume() {
  if (document.hidden) return
  syncSystemTheme()
  showDate()
  // Nie podmieniaj danych pod otwartym formularzem ani w trakcie zapisu.
  const idle = () => !document.querySelector('dialog[open], .dragging')
  if (!state || outdated || !idle()) return
  await queue
  const before = state
  const writes = queue
  try {
    const current = await snapshot(await connection())
    if (state !== before || queue !== writes || !idle() || current.revision === before.revision) return
    state = current
    paint()
  } catch {
    if (!outdated && queue === writes) showError(msg('Nie udało się odświeżyć danych. Sprawdź dostęp do pamięci urządzenia.'))
  }
}
document.addEventListener('visibilitychange', resume)
window.addEventListener('pageshow', event => { if (event.persisted) resume() })
if (!trial) setupPwa(goals.dirty)
lock(true)
async function loadData() {
  const retry = el('retry-storage')
  retry.disabled = true
  try {
    state = await snapshot(await connection())
    paint()
    lock(false)
    showError('')
    if (!retry.hidden) current.querySelector('h1').focus()
    retry.hidden = true
  } catch {
    db?.close()
    unavailable()
  } finally { retry.disabled = false }
}
el('retry-storage').onclick = loadData
await loadData()
