import { themes, sizes, preferences, openDatabase, readBackup, exportText } from './store.js'
import { setupPwa } from './pwa.js'

const el = id => document.getElementById(id)
const textElement = (tag, text) => {
  const node = document.createElement(tag)
  node.textContent = text
  return node
}

function showDate() {
  const date = new Date()
  el('today').textContent = date.toLocaleDateString('pl-PL', {weekday:'long', day:'numeric', month:'long'})
  el('today').dateTime = date.toISOString()
  setTimeout(showDate, new Date(date.getFullYear(), date.getMonth(), date.getDate()+1) - date + 100)
}
showDate()

const menu = el('menu')
const trigger = el('open-menu')
function setMenu(open) {
  menu.hidden = !open
  trigger.setAttribute('aria-expanded', String(open))
}
trigger.onclick = () => setMenu(menu.hidden)
document.addEventListener('click', event => {
  if (!trigger.contains(event.target)) setMenu(false)
})
document.addEventListener('focusin', event => {
  if (!event.target.closest('nav')) setMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !menu.hidden) {
    setMenu(false)
    trigger.focus()
  }
})

const pages = Array.from(document.querySelectorAll('main section'))
let current
const positions = new Map()
function renderRoute() {
  const page = pages.find(node => '#' + node.id === location.hash) || el('start')
  if (current) positions.set(current, window.scrollY)
  if (document.querySelector('dialog[open]')) el('confirm').close()
  for (const node of pages) node.hidden = node !== page
  el('back').hidden = page.id === 'start'
  el('back').href = page.id === 'czytanie' ? '#marzenia' : '#start'
  const title = page.querySelector('h1')
  document.title = page.id === 'start' ? 'Cele' : title.textContent + ' – Cele'
  if (current) title.focus({preventScroll:true})
  const resume = page.id === 'start' || (page.id === 'marzenia' && current?.id === 'czytanie')
  window.scrollTo(0, resume ? positions.get(page) || 0 : 0)
  current = page
}
history.scrollRestoration = 'manual'
window.addEventListener('hashchange', renderRoute)
renderRoute()

// Przykłady nie trafiają do bazy ani do kopii zapasowej.
const goals = [
  ['Przejść z plecakiem przez Bieszczady', 'Przejdę z Cisnej do Wołosatego w cztery dni.'],
  ['Swobodnie rozmawiać po włosku', 'Porozmawiam przez kwadrans bez przechodzenia na polski.'],
  ['Nauczyć się piec chleb na zakwasie', 'Upiekę pierwszy bochenek na własnym zakwasie.'],
  ['Założyć ogród na balkonie', 'Zbiorę pierwsze pomidory i zioła.'],
  ['Nagrać opowieści babci', 'Przygotuję album z nagraniami dla rodziny.']
]
goals.forEach(([title, note], i) => {
  const entry = document.createElement('details')
  entry.append(textElement('summary', (i+1) + '. ' + title), textElement('p', note))
  el('goals').append(entry)
  el('reading').append(textElement('p', title))
})
const tasks = [
  ['today','Sprawdź połączenia do Cisnej'],
  ['today','Zaznacz schroniska na mapie'],
  ['waiting','Potwierdzenie rezerwacji noclegu'],
  ['next','Przygotuj listę rzeczy do spakowania']
]
for (const [group, title] of tasks) {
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
  el('count').textContent = 'Wykonano ' + done + ' z ' + total
}
el('zadania').onchange = filterTasks
filterTasks()

for (const [value, name] of Object.entries(themes)) {
  const label = document.createElement('label')
  const input = document.createElement('input')
  input.type = 'radio'
  input.name = 'theme'
  input.value = value
  const swatch = document.createElement('i')
  swatch.dataset.theme = value
  label.append(input, swatch, name)
  el('themes').append(label)
}

let db, state, pending
const dialog = el('confirm')
const controls = document.querySelectorAll('#ustawienia input, [data-export], #choose, #restore')
const lock = locked => controls.forEach(node => { node.disabled = locked })
function showError(message) {
  el('error').hidden = !message
  el('error').textContent = message
}
function paint() {
  const { theme, size } = state.settings
  document.documentElement.dataset.theme = theme
  document.documentElement.dataset.size = size
  document.querySelector('meta[name=theme-color]').content =
    getComputedStyle(document.documentElement).getPropertyValue('--header').trim()
  for (const input of document.querySelectorAll('#ustawienia input')) {
    input.checked = state.settings[input.name] === input.value
  }
  el('last').textContent = state.lastExport
    ? 'Ostatnio utworzona kopia — ' + new Date(state.lastExport).toLocaleString('pl-PL')
    : 'Na tym urządzeniu nie utworzono jeszcze kopii.'
}
function unavailable() {
  db = null
  lock(true)
  showError('Brak dostępu do bazy Cele. Zamknij pozostałe karty aplikacji, sprawdź ustawienia przeglądarki i odśwież stronę. Zapis i kopie są wyłączone.')
}
// Zachowaj kolejność szybkich zmian motywu i rozmiaru z tej samej karty.
let queue = Promise.resolve()
function save(getPatch) {
  queue = queue.then(() => commit(getPatch()))
  return queue
}

async function commit(patch) {
  try {
    state = await preferences(db, patch, state.revision)
    showError('')
    paint()
    return true
  } catch (error) {
    if (error?.message === 'conflict') {
      try { state = await preferences(db) } catch { unavailable(); return false }
      showError('Ustawienia zmieniono w innej karcie. Sprawdź bieżący stan i ponów zmianę.')
    } else {
      showError('Nie udało się zapisać ustawień. Sprawdź wolne miejsce i spróbuj ponownie.')
    }
    paint()
    return false
  }
}

el('ustawienia').onchange = event => {
  const {name, value} = event.target
  save(() => ({settings:{...state.settings, [name]:value}}))
}
for (const button of document.querySelectorAll('[data-export]')) {
  button.onclick = async () => {
    const date = new Date().toISOString()
    const file = new Blob([exportText(state.settings, date)], {type:'application/json'})
    const link = document.createElement('a')
    link.href = URL.createObjectURL(file)
    link.download = 'cele-' + date.slice(0,10) + '.json'
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(link.href), 60000)
    if (!await save(() => ({lastExport:date}))) dialog.close()
  }
}
el('choose').onclick = () => el('file').click()
el('file').onchange = async event => {
  const file = event.target.files[0]
  event.target.value = ''
  if (!file) return
  el('result').textContent = ''
  try {
    pending = await readBackup(file)
    el('summary').textContent = 'Plik zawiera dwa ustawienia. Motyw „' + themes[pending.theme] +
      '”, rozmiar tekstu „' + sizes[pending.size] + '”.'
    dialog.showModal()
  } catch (error) {
    el('result').textContent = error.message + ' Ustawienia pozostały bez zmian.'
  }
}
el('cancel').onclick = () => dialog.close()
el('restore').onclick = async () => {
  dialog.close()
  const settings = pending
  if (await save(() => ({settings}))) el('result').textContent = 'Przywrócono ustawienia z pliku.'
}

setupPwa()
lock(true)
try {
  db = await openDatabase(unavailable)
  state = await preferences(db)
  paint()
  lock(false)
} catch { unavailable() }
