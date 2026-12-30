import { msg, locale } from './i18n.js'
import { icon } from './icon.js'
import { pages } from './pages.js'
import { feedback } from './feedback.js'

const el = id => document.getElementById(id)
const node = (tag,text)=>{
  const part = document.createElement(tag)
  part.textContent = text
  return part
}
const normalize = text => text.normalize().toLocaleLowerCase(locale)
const short = text => text.length>140 ? text.slice(0,140)+'…' : text
export const listName = list => list.title || (list.items.length ? short(list.items[0].text) : msg('Lista zakupów'))
const progress = list => msg('Kupione')+' · ' + list.items.filter(item=>item.bought).length+' / '+list.items.length

function row(entry,title,detail,open) {
  const button = node('button','')
  button.type = 'button'
  button.className = 'paper project-row'
  button.dataset.entry = entry.id
  const copy = node('span','')
  copy.append(node('strong',title))
  if (detail) copy.append(node('small',detail))
  button.append(copy,icon('arrow'))
  button.onclick = ()=>open(entry)
  return button
}

export function setupNotebook(getState,save) {
  const note = el('note-editor')
  const shop = el('shopping-editor')
  const text = el('note-text')
  const type = el('note-type')
  const link = el('note-link')
  const query = el('note-query')
  const name = el('shopping-name')
  const schedule = el('shopping-when')
  const input = el('shopping-text')
  const remove = el('notebook-remove')
  const notes = pages(el('notes'),'Notatki')
  const current = pages(el('current-lists'),'Na teraz')
  const later = pages(el('later-lists'),'Na później')
  let previous, original, editing, busy = false
  const panel = ()=>note.open ? note : shop
  const active = ()=>note.open || shop.open
  const draft = ()=>JSON.stringify(note.open ? [text.value,type.value,link.value] :
    [name.value,schedule.value,input.value])
  const dirty = ()=>active() && (busy || !!(shop.open && editing) || draft()!==original)
  const error = ()=>el(note.open ? 'note-error' : 'shopping-error')
  const cancel = ()=>{
    if (busy || el('discard').open) return
    if (remove.open) remove.close()
    else if (dirty()) el('discard').showModal()
    else panel().close()
  }
  for (const dialog of [note,shop]) {
    dialog.oncancel = event=>{ event.preventDefault(); cancel() }
    dialog.onclose = ()=>{
      if (active()) return
      const section = dialog===note ? el('notatki') : el('zakupy')
      if (!section.hidden && document.activeElement===document.body) {
        const match = Array.from(section.querySelectorAll('[data-entry]')).find(b=>b.dataset.entry===previous?.id)
        const target = match || section.querySelector('.primary')
        target.focus()
      }
    }
  }
  el('cancel-note').onclick = el('close-shopping').onclick = cancel
  function confirmRemoval(question,action) {
    if (busy) return
    el('notebook-question').textContent = question
    el('notebook-erase').onclick = ()=>{ remove.close(); action() }
    remove.showModal()
  }
  el('notebook-keep').onclick = ()=>remove.close()

  // Zmiana jednego wpisu zachowuje kolejność pozostałych. Po konflikcie
  // nie nadpisuj nowszej wersji ani nie usuwaj tekstu z edytora.
  async function write(next,message,finish) {
    if (busy) return false
    const key = note.open ? 'notes' : 'shopping'
    const entries = getState()[key]
    const before = entries.find(item=>item.id===previous?.id)
    const alert = error()
    if (JSON.stringify(before)!==JSON.stringify(previous)) {
      alert.textContent = msg('Wpis zmienił się w innej karcie. Skopiuj tekst i ponownie otwórz wpis.')
      return false
    }
    const now = new Date().toISOString()
    const updated = entries.filter(entry=>entry!==before)
    if (next) updated.unshift({...next,id:before?.id || crypto.randomUUID(),created:before?.created || now,modified:now})
    alert.textContent = ''
    busy = true
    const editor = panel()
    const controls = editor.querySelectorAll('button:enabled,input:enabled,select:enabled,textarea:enabled')
    for (const control of controls) {
      if (control===input) control.readOnly = true
      else control.disabled = true
    }
    try {
      if (!await save(()=>({[key]:updated}))) {
        alert.textContent = el('error').textContent
        return false
      }
      previous = next ? updated[0] : undefined
      if (finish) editor.close()
      feedback(msg(message))
      return true
    } finally {
      input.readOnly = false
      for (const control of controls) control.disabled = false
      busy = false
    }
  }

  function linkOptions(id) {
    const kind = type.value
    el('note-link-field').hidden = !kind
    link.required = !!kind
    link.replaceChildren()
    if (!kind) return
    const goal = kind==='goal'
    el('note-link-label').textContent = goal ? msg('Cel') : msg('Zadanie')
    const options = [new Option(goal ? msg('Wybierz cel') : msg('Wybierz zadanie'),'')]
    for (const item of goal ? getState().goals : getState().tasks) {
      if (!item.trashed || item.id===id) options.push(new Option((item.trashed ? msg('W koszu')+' · ' : '')+item.title,item.id))
    }
    link.replaceChildren(...options)
    link.value = id || ''
    if (options.length===1) el('note-error').textContent = goal ? msg('Najpierw dodaj cel lub wybierz „Bez powiązania”.') :
      msg('Najpierw dodaj zadanie lub wybierz „Bez powiązania”.')
  }
  type.onchange = ()=>{ error().textContent = ''; linkOptions() }
  function privacy(id) {
    const data = getState()
    const hint = el(id)
    hint.hidden = !!(data.goals.length || data.tasks.length || data.notes.length || data.shopping.length || data.projects.length)
    hint.textContent = el('trial') ? msg('Wpisy próbne znikają po odświeżeniu.') :
      msg('Wpisy zostają w tej przeglądarce. Inni użytkownicy profilu i aplikacje w tej samej domenie mogą mieć do nich dostęp.')
  }
  function openNote(entry,kind='',id) {
    privacy('note-privacy')
    previous = entry
    text.value = entry?.text || ''
    text.setCustomValidity('')
    el('note-error').textContent = ''
    el('note-heading').textContent = entry ? msg('Edytuj notatkę') : msg('Nowa notatka')
    el('delete-note').hidden = !entry
    type.value = entry?.goalId ? 'goal' : entry?.taskId ? 'task' : kind
    linkOptions(entry?.goalId || entry?.taskId || id)
    note.showModal()
    original = draft()
    note.scrollTop = 0
    text.focus()
  }
  for (const button of document.querySelectorAll('[data-new-note]')) button.onclick = ()=>openNote()
  text.oninput = ()=>text.setCustomValidity('')
  el('note-form').onsubmit = async event=>{
    event.preventDefault()
    if (!text.value.trim()) {
      text.setCustomValidity(msg('Wpisz treść notatki.'))
      text.reportValidity()
      return
    }
    const next = {text:text.value.trim(),goalId:type.value==='goal' ? link.value : null,
      taskId:type.value==='task' ? link.value : null}
    if (await write(next,'Zapisano notatkę.',true) && !el('notatki').hidden) {
      query.value = ''
      renderNotes()
    }
  }
  el('delete-note').onclick = ()=>confirmRemoval(msg('Usunąć notatkę?'),()=>write(null,'Usunięto notatkę.',true))

  function renderNotes() {
    const data = getState()
    const term = normalize(query.value.trim())
    const matches = data.notes.filter(n=>normalize(n.text).includes(term))
    el('notes-empty').textContent = matches.length ? '' : term ? msg('Brak wyników w tym widoku.') :
      msg('Zapisz myśl od razu. Możesz ją później przypiąć do celu lub zadania.')
    notes.render(matches,n=>{
      const target = n.goalId ? data.goals.find(g=>g.id===n.goalId) : n.taskId ? data.tasks.find(t=>t.id===n.taskId) : null
      const title = target ? (n.goalId ? msg('Cel') : msg('Zadanie'))+' · '+short(target.title) : msg('Bez powiązania')
      return row(n,short(n.text),new Date(n.modified).toLocaleDateString(locale)+' · '+title,openNote)
    },term)
  }
  query.oninput = renderNotes
  function showLinks(kind,id) {
    const box = el(kind+'-notes')
    box.dataset.parent = id || ''
    box.hidden = !id
    box.replaceChildren()
    if (!id) return
    const entries = getState().notes.filter(n=>n[kind+'Id']===id)
    const header = node('div','')
    header.className = 'spread'
    const add = node('button',msg('Dodaj notatkę'))
    add.type = 'button'
    add.className = 'secondary'
    add.onclick = ()=>openNote(undefined,kind,id)
    header.append(node('b',msg('Notatki')+' ('+entries.length+')'),add)
    box.append(header)
    for (const n of entries) box.append(row(n,short(n.text),'',openNote))
  }

  function openList(entry) {
    privacy('shopping-privacy')
    previous = entry
    name.value = entry?.title || ''
    schedule.value = entry?.later ? 'later' : 'now'
    input.autofocus = !entry
    el('shopping-meta').open = !entry
    describeList()
    el('shopping-error').textContent = ''
    resetItem()
    renderItems()
    shop.showModal()
    original = draft()
    shop.scrollTop = 0
    if (entry) el('finish-shopping').focus()
    else input.focus()
  }
  for (const button of document.querySelectorAll('[data-new-list]')) button.onclick = ()=>openList()
  function describeList() {
    const title = name.value.trim()
    el('shopping-summary').textContent = (title ? short(title) : msg('Nazwa i termin'))+' · '+
      (schedule.value==='later' ? msg('Na później') : msg('Na teraz'))
  }
  name.oninput = schedule.onchange = describeList
  function resetItem() {
    editing = undefined
    input.value = ''
    el('shopping-form').querySelector('.dictation-status').textContent = ''
    el('item-label').textContent = msg('Dodaj produkt')
    el('add-item').textContent = msg('Dodaj')
    el('cancel-item').hidden = true
  }
  el('cancel-item').onclick = ()=>{
    resetItem()
    error().textContent = ''
    input.focus()
  }
  function editItem(item) {
    if (busy) return
    if (input.value.trim() || editing) {
      error().textContent = msg('Najpierw zapisz wpisany produkt lub anuluj edycję.')
      return
    }
    editing = item.id
    input.value = item.text
    el('item-label').textContent = msg('Edytuj produkt')
    el('add-item').textContent = msg('Zapisz zmiany')
    el('cancel-item').hidden = false
    input.focus()
    input.select()
  }
  async function saveList(items,message,finish=false,consume=false) {
    const title = name.value.trim()
    if (!previous && !title && !items.length) {
      error().textContent = msg('Podaj nazwę listy lub dodaj produkt.')
      return false
    }
    const firstSave = !previous
    if (!await write({title,later:schedule.value==='later',items},message,finish)) return false
    if (!finish) {
      if (firstSave) {
        el('shopping-meta').open = false
        el('shopping-privacy').hidden = true
      }
      if (consume) resetItem()
      original = JSON.stringify([name.value,schedule.value,''])
      renderItems()
    }
    return true
  }
  async function submit(finish) {
    if (busy) return
    if (finish && !dirty() && previous) return shop.close()
    const lines = input.value.split(/\r?\n/).map(line=>line.trim()).filter(Boolean)
    if ((!finish || editing) && !lines.length) {
      error().textContent = msg('Wpisz nazwę produktu.')
      return
    }
    const items = [...(previous?.items || [])]
    if (editing) {
      const index = items.findIndex(item=>item.id===editing)
      items[index] = {...items[index],text:lines.shift()}
    }
    for (const line of lines) items.push({id:crypto.randomUUID(),text:line,bought:false})
    if (await saveList(items,finish ? 'Zapisano listę zakupów.' : editing ? 'Zapisano produkt.' : 'Dodano do listy.',finish,true) && !finish) input.focus()
  }
  el('shopping-form').onsubmit = event=>{ event.preventDefault(); submit(false) }
  input.onkeydown = event=>{
    if (event.key==='Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault()
      submit(false)
    }
  }
  name.onkeydown = event=>{
    if (event.key==='Enter' && !event.isComposing) { event.preventDefault(); input.focus() }
  }
  el('finish-shopping').onclick = ()=>submit(true)
  el('delete-shopping').onclick = ()=>confirmRemoval(msg('Usunąć listę ze wszystkimi produktami?'),()=>write(null,'Usunięto listę.',true))

  function renderItems() {
    const items = previous?.items || []
    el('shopping-heading').textContent = previous ? msg('Lista zakupów') : msg('Nowa lista zakupów')
    el('delete-shopping').hidden = !previous
    el('shopping-count').textContent = progress({items})
    el('shopping-progress').max = items.length || 1
    el('shopping-progress').value = items.filter(item=>item.bought).length
    const rows = el('shopping-items')
    rows.replaceChildren()
    for (const item of items) {
      const row = node('li','')
      const box = document.createElement('input')
      box.type = 'checkbox'
      box.checked = item.bought
      const label = node('label','')
      label.append(box,node('span',item.text))
      box.onchange = async ()=>{
        const changed = items.map(i=>i===item ? {...i,bought:box.checked} : i)
        if (!await saveList(changed,box.checked ? 'Oznaczono jako kupione.' : 'Produkt wrócił na listę.')) {
          box.checked = item.bought
          return
        }
        rows.children[items.indexOf(item)].querySelector('input').focus({preventScroll:true})
      }
      function button(symbol,title,action) {
        const button = node('button','')
        button.append(icon(symbol))
        button.setAttribute('aria-label',title+' · '+item.text)
        button.onclick = action
        return button
      }
      const erase = ()=>confirmRemoval(msg('Usunąć produkt?'),async ()=>{
        const rest = items.filter(i=>i!==item)
        if (await saveList(rest,'Usunięto produkt.',false,editing===item.id)) input.focus()
      })
      row.append(label,button('pen',msg('Edytuj produkt'),()=>editItem(item)),button('bin',msg('Usuń produkt'),erase))
      rows.append(row)
    }
  }
  function render() {
    renderNotes()
    for (const kind of ['goal','task']) {
      const box = el(kind+'-notes')
      if (box.closest('dialog').open && box.dataset.parent) showLinks(kind,box.dataset.parent)
    }
    const lists = getState().shopping
    el('shopping-empty').hidden = !!lists.length
    for (const [pager,mode] of [[current,false],[later,true]]) {
      const entries = lists.filter(list=>list.later===mode)
      el(mode ? 'shopping-later' : 'shopping-now').hidden = !entries.length
      pager.render(entries,list=>row(list,listName(list),progress(list),openList))
    }
  }
  return {render,active,cancel,dirty,discard:()=>panel().close(),showLinks,openList,openNote}
}
