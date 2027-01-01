import { msg, locale, setupLanguage, translateStatus } from './i18n.js'
import { feedback, clearFeedback, activePanel, saving } from './feedback.js'
import { icon } from './icon.js'
import { setupNotebook } from './notebook.js'
import { setupDictation } from './dictation.js'
import { setupGoals } from './goals.js'
import { themes, sizes, readBackup, exportText, DataError } from './store.js'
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

// Okna przewijają się niezależnie od strony. Dodaj przyciski przed
// powiązaniem tłumaczeń, poza formularzami i listami wpisów.
const toTop = document.querySelector('main > .to-top')
const footer = document.querySelector('main > footer')
function sizeTopButton() {
  // Mierzymy do końca stopki, żeby sam przycisk nie wpływał na próg dwóch ekranów.
  const length = footer.getBoundingClientRect().bottom + window.scrollY
  toTop.hidden = length <= 2 * document.documentElement.clientHeight
}
window.addEventListener('resize',sizeTopButton)
new ResizeObserver(()=>requestAnimationFrame(sizeTopButton)).observe(document.body)
toTop.onclick = ()=>{
  document.querySelector('.brand').focus({preventScroll:true})
  window.scrollTo(0,0)
}
for (const panel of document.querySelectorAll('dialog')) {
  const button = toTop.cloneNode(true)
  panel.append(button)
  const heading = el(panel.getAttribute('aria-labelledby'))
  heading.tabIndex = -1
  panel.addEventListener('scroll',()=>{
    const hide = panel.scrollTop<=0
    if (button.hidden===hide) return
    // Po skoku na koniec (np. End) pozostaw przycisk w zasięgu.
    const end = !hide && panel.scrollTop+panel.clientHeight>=panel.scrollHeight-1
    button.hidden = hide
    if (end) panel.scrollTop = panel.scrollHeight
  },{passive:true})
  button.onclick = ()=>{
    heading.focus({preventScroll:true})
    panel.scrollTop = 0
  }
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
  if (notebook.active()) {
    history.replaceState(null,'','#'+current.id)
    notebook.cancel()
    return
  }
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
  clearFeedback()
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
  const topics = [el('topic-goals'),el('topic-notes')]
  const chapters = [lesson.querySelectorAll('article:not([data-notebook])'),lesson.querySelectorAll('article[data-notebook]')]
  const positions = [0,0]
  let topic = 0
  const next = el('lesson-next')
  const prev = el('lesson-prev')
  const reset = el('lesson-reset')
  const count = el('lesson-count')
  const progress = el('lesson-progress')
  const basket = el('lesson-basket')
  function countItems() {
    el('basket-count').textContent = basket.querySelectorAll(':checked').length+' / '+basket.querySelectorAll('input').length
  }
  basket.onchange = countItems
  countItems()

  function translateLesson() {
    const index = positions[topic]
    const last = chapters[topic].length - 1
    count.textContent = index === last ? msg('Gotowe') : msg('Krok ') + (index + 1) + msg(' z ') + last
    next.querySelector('span').textContent = index === last - 1 ? msg('Zakończ samouczek') : msg('Dalej')
  }
  function show(step, chapter = topic) {
    const last = chapters[chapter].length - 1
    if (step < 0 || step > last) return
    chapters[topic][positions[topic]].hidden = true
    topic = chapter
    positions[topic] = step
    topics.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===topic)))
    const current = chapters[topic][step]
    current.hidden = false
    const done = step === last
    translateLesson()
    progress.max = last
    progress.value = Math.min(step + 1, last)
    next.hidden = done
    prev.hidden = !step
    reset.hidden = !done
    el('lesson-list').hidden = el('lesson-more').hidden = !done || topic!==0
    el('lesson-practice').hidden = !done || topic!==1
    current.querySelector('h3').focus({preventScroll:true})
    if (lesson.getBoundingClientRect().top < 0) lesson.scrollIntoView({block:'start'})
    if (current.getBoundingClientRect().top > innerHeight/2) current.scrollIntoView({block:'start'})
  }
  topics.forEach((button,i)=>{ button.onclick = ()=>show(positions[i],i) })
  el('lesson-more').onclick = topics[1].onclick
  prev.onclick = () => show(positions[topic] - 1)
  next.onclick = () => show(positions[topic] + 1)
  reset.onclick = () => {
    if (topic===1) {
      for (const box of basket.querySelectorAll('input')) box.checked = false
      for (const details of lesson.querySelectorAll('details')) details.open = false
      countItems()
    }
    show(0)
  }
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
  choice.onclick = () => saveSetting('theme',value)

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
const controls = document.querySelectorAll('#practice-note, [data-new-note], [data-new-list], #note-query, #task-view, #task-tools input, #task-tools select, #task-tools button, #global-query, [data-add], [data-planning], #add-task, #first-task, #capture, #group, #query, #ustawienia input, [data-choice], [data-export], #choose, #restore')
const lock = locked => controls.forEach(node => { node.disabled = locked })
function showError(message) {
  if (message) {
    clearFeedback()
    if (menu.open) menu.close()
  }
  el('error').hidden = !message
  el('error').textContent = message
}
// Błąd może pojawić się poza ekranem, zwłaszcza przy powiększeniu tekstu.
// Fokus w aktywnym oknie prowadzi od komunikatu do kolejnej próby zapisu.
const alerts = new MutationObserver(records=>{
  for (const target of new Set(records.map(record=>record.target))) {
    if (target.getAttribute('role')!=='alert' || !target.textContent || !target.getClientRects().length) continue
    const panel = target.closest('dialog')
    if (!panel && document.querySelector('dialog[open]')) continue
    clearFeedback()
    target.focus({preventScroll:true})
    if (document.activeElement===target) target.scrollIntoView({block:'center'})
  }
})
function watchAlert(alert) {
  alert.tabIndex = -1
  alerts.observe(alert,{childList:true,attributeFilter:['hidden']})
}
for (const alert of document.querySelectorAll('[role=alert]')) watchAlert(alert)

// Systemowy dymek może mieć inny język niż aplikacja i nie otwiera
// zwiniętych szczegółów we wszystkich przeglądarkach.
function validationMessage(field) {
  if (field.validity.customError) return field.validationMessage
  if (field.type==='date') return msg('Podaj poprawną datę z rokiem od 1 do 9999.')
  if (field.type==='time') return msg('Podaj poprawną godzinę.')
  if (field.type==='number') return msg('Podaj całkowitą pozycję od 1 do ') + field.max + '.'
  if (field.localName==='select') return msg('Wybierz pozycję z listy.')
  return msg('Uzupełnij to pole.')
}
for (const form of document.querySelectorAll('dialog form')) {
  const notice = document.createElement('p')
  notice.id = form.id+'-validation'
  notice.className = 'validation-error'
  notice.setAttribute('role','alert')
  let invalid
  function clearValidation() {
    if (!invalid) return
    invalid.removeAttribute('aria-invalid')
    invalid.removeAttribute('aria-describedby')
    notice.remove()
    invalid = null
  }
  form.addEventListener('invalid', event=>{
    event.preventDefault()
    const field = event.target
    if (form.querySelector(':invalid')!==field) return
    clearFeedback()
    clearValidation()
    const details = field.closest('details')
    if (details) details.open = true
    invalid = field
    field.setAttribute('aria-invalid','true')
    field.setAttribute('aria-describedby',notice.id)
    const anchor = field.closest('label') || field
    anchor.after(notice)
    notice.textContent = validationMessage(field)
    field.focus({preventScroll:true})
    field.scrollIntoView({block:'center'})
  },true)
  form.addEventListener('input',event=>{ if (invalid===event.target) clearValidation() })
  form.addEventListener('change',()=>{ if (invalid && !invalid.matches(':invalid')) clearValidation() })
  form.addEventListener('submit',clearValidation,true)
  form.closest('dialog').addEventListener('close',clearValidation)
}

// Wyjątek może nastąpić również po zatwierdzeniu transakcji. Nigdy nie
// wstawiaj do widoku komunikatu wyjątku ani treści prywatnego wpisu.
function reportProblem(message) {
  showError(message)
  const panel = activePanel()
  if (!panel) return
  let alert = panel.querySelector('[role=alert]:not(.validation-error)')
  if (!alert) {
    alert = document.createElement('p')
    alert.setAttribute('role','alert')
    watchAlert(alert)
    panel.prepend(alert)
    panel.addEventListener('close',()=>alert.remove(),{once:true})
  }
  alert.textContent = message
}
function unexpected() {
  reportProblem(msg('Wystąpił nieoczekiwany błąd. Skopiuj wpisany tekst, odśwież aplikację i sprawdź ostatnią zmianę.'))
}
window.addEventListener('error', unexpected)
window.addEventListener('unhandledrejection', unexpected)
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

// Skróty ćwiczenia otwierają te same formularze co zwykłe wpisy.
function renderPractice() {
  const button = el('practice-note')
  if (!button) return
  const note = state.notes[0]
  button.textContent = note ? msg('Otwórz notatkę') : msg('Dodaj notatkę')
  button.onclick = ()=>notebook.openNote(note)
  const garden = state.goals.find(g=>g.id==='g1' && !g.trashed)
  el('practice-goal').disabled = !garden
  el('practice-goal').onclick = ()=>goals.openCard(garden,false)
}

function paint() {
  goals.render()
  notebook.render()
  if (trial) renderPractice()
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
  reportProblem(outdated ? msg('Baza Cele została zaktualizowana. Skopiuj niezapisany tekst i odśwież stronę.') :
    msg('Brak dostępu do bazy Cele. Zamknij inne karty aplikacji i sprawdź ustawienia przeglądarki. Zapis i kopie są wyłączone.'))
}
// Zachowaj kolejność szybkich zmian motywu i rozmiaru z tej samej karty.
let queue = Promise.resolve()
function save(getPatch) {
  queue = queue.then(() => commit(getPatch)).catch(() => {
    unexpected()
    return false
  })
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

async function commit(getPatch) {
  clearFeedback()
  const waiting = setTimeout(saving, 500)
  try {
    const patch = getPatch()
    state = await saveSnapshot(await connection(), patch, state)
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
  } finally {
    clearTimeout(waiting)
    clearFeedback()
  }
  showError('')
  try { paint() } catch {
    reportProblem(msg('Zapisano zmiany, ale nie udało się odświeżyć widoku. Odśwież aplikację, aby zobaczyć aktualne dane.'))
  }
  return true
}

async function saveSetting(name,value) {
  if (await save(() => ({settings:{...state.settings, [name]:value}}))) {
    feedback(msg('Zapisano ustawienia.'))
  }
}
el('ustawienia').onchange = event => {
  const {name} = event.target
  const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value
  saveSetting(name,value)
}
for (const button of document.querySelectorAll('[data-export]')) {
  button.onclick = async () => {
    if (trial) return
    clearFeedback()
    el('result').textContent = ''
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
    const link = document.createElement('a')
    try {
      const file = new Blob([exportText(current, date)], {type:'application/json'})
      link.href = URL.createObjectURL(file)
      link.download = 'cele-' + date.slice(0,19).replaceAll(':','-') + '.json'
      document.body.append(link)
      link.click()
    } catch {
      dialog.close()
      showError(msg('Nie udało się przygotować kopii do pobrania. Sprawdź wolne miejsce i spróbuj ponownie.'))
      return
    } finally {
      link.remove()
      if (link.href) setTimeout(() => URL.revokeObjectURL(link.href), 60000)
    }
    if (await save(() => ({lastExport:date}))) {
      feedback(msg('Przygotowano kopię. Sprawdź pobrane pliki.'))
    } else {
      dialog.close()
      // Dwa osobne zdania można ponownie przetłumaczyć przy zmianie języka.
      const detail = document.createElement('span')
      detail.textContent = el('error').textContent
      showError(msg('Przygotowano kopię, ale nie zapisano jej daty. Sprawdź pobrane pliki.'))
      el('error').append(' ',detail)
    }
  }
}
el('choose').onclick = () => el('file').click()
let backupRequest = 0
el('file').onchange = async event => {
  if (trial) return
  const file = event.target.files[0]
  event.target.value = ''
  if (!file) return
  const request = ++backupRequest
  pending = null
  clearFeedback()
  showError('')
  el('result').textContent = ''
  el('result').setAttribute('role','alert')
  try {
    const backup = await readBackup(file)
    if (request!==backupRequest) return
    pending = backup
    const {settings,goals} = pending
    el('confirm-title').textContent = goals ? msg('Zastąpić wszystkie dane?') : msg('Zastąpić ustawienia?')
    const counts = goals
      ? msg('Kopia zastąpi wszystkie obecne cele (') + state.goals.length + msg(') i sprawy (') + state.tasks.length +
        msg('). Cele w kopii — ') + goals.length + msg(', w tym w koszu — ') + goals.filter(g => g.trashed).length +
        msg('. Sprawy w kopii (w tym skrzynka, materiały i kosz) — ') + pending.tasks.length + '. ' +
        msg('Notatki — ')+pending.notes.length+msg('. Listy zakupów — ')+pending.shopping.length+'. '+
        ((state.notes.length || state.shopping.length) ? msg('Bieżące notatki i listy zakupów zostaną zastąpione. ') : '')+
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
    if (request!==backupRequest) return
    const reason = error instanceof DataError ? error.message : msg('Nie udało się odczytać pliku JSON.')
    el('result').textContent = reason + msg(' Dane pozostały bez zmian.')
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
    el('result').setAttribute('role','status')
    el('result').textContent = msg('Przywrócono dane z pliku.')
    el('result').scrollIntoView({block:'nearest'})
  } else {
    el('result').setAttribute('role','status')
    el('result').textContent = msg('Nie przywrócono kopii. Wpisy nie zostały zastąpione. Wybierz plik ponownie po rozwiązaniu problemu.')
  }
}

const notebook = setupNotebook(() => state,save,list=>{
  goals.tasks.selectView(list)
  location.hash = 'zadania'
},(task,refocus)=>goals.tasks.completionControl(task,'note',refocus))
const goals = setupGoals(() => state, save, notebook)
const dictation = setupDictation()
function setPageTitle(page) {
  document.title = (trial ? msg('Próba · ') : '') +
    (page.id==='start' ? 'Cele' : page.querySelector('h1').textContent+' – Cele')
}
function localiseView() {
  dictation.translate()
  translateLesson()
  filterTasks()
  showDate()
  setPageTitle(current)
}
// Ten sam przykład w pomocy i przy planowaniu. Każdy panel rozwija się niezależnie.
const taskGuide = document.querySelector('#samouczek .task-guide')
document.querySelector('#projekty .project-intro').after(taskGuide.cloneNode(true))
el('task-demo').before(taskGuide.cloneNode(true))
setupLanguage(trial, previous=>{
  for (const id of ['network','update-message','update-note','version-label','check-update','error','install-error','session-error','review-error']) {
    for (const part of el(id).childNodes) translateStatus(part,previous)
  }
  translateStatus(el('offline').querySelector('span'),previous)
  clearFeedback()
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
    if (!retry.hidden) {
      current.querySelector('h1').focus()
      feedback(msg('Odzyskano dostęp do danych.'))
    }
    retry.hidden = true
  } catch {
    db?.close()
    unavailable()
  } finally { retry.disabled = false }
}
el('retry-storage').onclick = loadData
await loadData()
