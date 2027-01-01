import { msg, locale } from './i18n.js'
import { icon } from './icon.js'
import { lists, isAction, taskPlan, localDay } from './planner.js'
import { pages, dragRow } from './pages.js'
import { feedback, clearFeedback, activePanel } from './feedback.js'
import { parent, goalOf, newTask, linesOf, products, organize } from './organize.js'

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

// Te same opcje w notatkach i zakupach. Pola ukryte nie blokują zapisu.
function planFields(prefix) {
  const box = el(prefix+'-plan')
  box.append(el('task-plan').content.cloneNode(true))
  for (const field of box.querySelectorAll('[data-field]')) field.id = prefix+'-'+field.dataset.field
  const destination = el(prefix+'-destination')
  const day = el(prefix+'-day')
  const waiting = el(prefix+'-waiting')
  const review = el(prefix+'-review')
  const immediate = destination.querySelector('[value=now]')
  function update(active,single=false) {
    immediate.hidden = immediate.disabled = !single
    if (!single && destination.value==='now') destination.value = 'inbox'
    for (const field of [day,waiting,review]) {
      field.disabled = field.parentElement.hidden = !active ||
        destination.value!==(field===day ? 'calendar' : 'waiting')
    }
  }
  function reset() {
    destination.value = 'inbox'
    day.value = waiting.value = review.value = ''
  }
  function read(error) {
    const plan = taskPlan(destination.value,{day:day.value,waiting:waiting.value,review:review.value})
    if (plan.list==='calendar' && (!plan.day || !day.validity.valid)) {
      error.textContent = msg('Podaj poprawną datę z rokiem od 1 do 9999.')
      return null
    }
    if (plan.list==='waiting' && !plan.waiting) {
      error.textContent = msg('Wpisz, na kogo lub na co czekasz.')
      return null
    }
    if (plan.list==='waiting' && !review.validity.valid) {
      error.textContent = msg('Podaj poprawną datę z rokiem od 1 do 9999.')
      return null
    }
    return plan
  }
  return {destination,update,reset,read,draft:()=>[destination.value,day.value,waiting.value,review.value]}
}

export function setupNotebook(getState,save,showTasks,taskCheck) {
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
  let noteEntry, listEntry, noteOriginal, listOriginal, editing, busy = false
  const panel = ()=>note.open ? note : shop
  const active = ()=>note.open || shop.open
  const noteDraft = ()=>JSON.stringify(Array.from(el('note-form').querySelectorAll('input,textarea,select'),
    field=>field.type==='checkbox' ? field.checked : field.value))
  const listDraft = (pending=input.value)=>JSON.stringify([name.value,schedule.value,pending,
    shopType.value,el('shopping-link').value,taskTitle.value,shopType.value==='new' ? shoppingPlan.draft() : null])
  const listDirty = ()=>!!editing || listDraft()!==listOriginal
  const currentDirty = ()=>note.open ? noteDraft()!==noteOriginal : listDirty()
  const dirty = ()=>busy || (note.open && currentDirty()) || (shop.open && listDirty())
  const error = ()=>el(note.open ? 'note-error' : 'shopping-error')
  const cancel = ()=>{
    if (busy || el('discard').open) return
    if (remove.open) remove.close()
    else if (currentDirty()) el('discard').showModal()
    else panel().close()
  }
  for (const dialog of [note,shop]) {
    dialog.oncancel = event=>{ event.preventDefault(); cancel() }
    dialog.onclose = ()=>{
      if (active()) return
      const previous = dialog===note ? noteEntry : listEntry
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
  async function write(next,message,finish,extra={}) {
    if (busy) return false
    const key = note.open ? 'notes' : 'shopping'
    const previous = note.open ? noteEntry : listEntry
    const entries = getState()[key]
    const before = entries.find(item=>item.id===previous?.id)
    const alert = error()
    if (JSON.stringify(before)!==JSON.stringify(previous)) {
      alert.textContent = msg('Wpis zmienił się w innej karcie. Skopiuj tekst i ponownie otwórz wpis.')
      return false
    }
    const now = new Date().toISOString()
    const updated = entries.filter(entry=>entry!==before)
    if (key==='shopping' && !next) {
      extra.notes = getState().notes.map(n=>n.shoppingId===previous.id ? {...n,shoppingId:null} : n)
    }
    const saved = next ? {...next,id:before?.id || crypto.randomUUID(),created:before?.created || now,modified:now} : undefined
    // Tylko nowa notatka trafia na początek. Listy zakupów zachowują kolejność ostatnich zmian.
    if (saved) updated.splice(key==='notes' && before ? entries.indexOf(before) : 0,0,saved)
    alert.textContent = ''
    busy = true
    const editor = panel()
    const controls = editor.querySelectorAll('button:enabled,input:enabled,select:enabled,textarea:enabled')
    for (const control of controls) {
      if (control===input) control.readOnly = true
      else control.disabled = true
    }
    try {
      if (!await save(()=>({...extra,[key]:updated}))) {
        alert.textContent = el('error').textContent
        return false
      }
      if (key==='notes') {
        noteEntry = saved
        if (shop.open && listEntry && extra.shopping?.[0].id===listEntry.id) {
          listEntry = extra.shopping[0]
          renderItems()
        }
      } else listEntry = saved
      if (finish) editor.close()
      if (key==='notes' && !activePanel() && extra.shopping) {
        const id = extra.shopping[0].id
        feedback(msg(message),()=>{
          clearFeedback()
          const list = getState().shopping.find(item=>item.id===id)
          if (list) openList(list)
          else feedback(msg('Wpis zmienił się. Sprawdź aktualną listę.'))
        },msg('Otwórz listę'))
      } else if (!activePanel() && extra.tasks) {
        const task = extra.tasks[0]
        const target = task.completed ? 'done' : task.day===localDay() ? 'today' : task.list
        feedback(msg(message),()=>{
          clearFeedback()
          showTasks(target)
        },target==='inbox' ? msg('Otwórz skrzynkę') : msg('Pokaż zadania'))
      } else feedback(msg(message))
      return true
    } finally {
      input.readOnly = false
      for (const control of controls) control.disabled = false
      busy = false
    }
  }

  const mode = el('note-action')
  const conversion = planFields('convert')
  const shoppingPlan = planFields('shopping')
  const {destination} = conversion
  const confirmDone = el('confirm-note-done')
  const keep = el('keep-note')
  const existing = el('convert-list')
  const shopType = el('shopping-type')
  const taskTitle = el('shopping-task-title')
  let selectedList, listOrigin
  const getKind = entry=>entry?.goalId ? 'goal' : entry?.taskId ? 'task' : entry?.shoppingId ? 'shopping' : ''
  const targetId = entry=>entry?.goalId || entry?.taskId || entry?.shoppingId
  const collection = kind=>kind==='goal' ? getState().goals : kind==='task' ? getState().tasks : getState().shopping
  const choiceName = item=>item.items ? listName(item) : item.title
  const available = (kind,id,source)=>!kind || collection(kind).some(item=>
    item.id===id && (!item.trashed || (getKind(source)===kind && targetId(source)===id)))

  function choices(select,kind,id,placeholder) {
    const options = [new Option(placeholder,'')]
    for (const item of collection(kind)) {
      if (!item.trashed || item.id===id) options.push(new Option((item.trashed ? msg('W koszu')+' · ' : '')+
        choiceName(item)+(item.later ? msg(' · Na później') : ''),item.id))
    }
    select.replaceChildren(...options)
    select.value = id || ''
    if (select.selectedIndex<0) select.value = ''
  }
  function linkOptions(prefix,id) {
    const kind = el(prefix+'-type').value
    const select = el(prefix+'-link')
    const visible = !!kind && kind!=='new'
    el(prefix+'-link-field').hidden = !visible
    select.replaceChildren()
    if (!visible) return
    const goal = kind==='goal'
    const list = kind==='shopping'
    el(prefix+'-link-label').textContent = goal ? msg('Cel') : list ? msg('Lista zakupów') : msg('Zadanie')
    choices(select,kind,id,goal ? msg('Wybierz cel') : list ? msg('Wybierz listę zakupów') : msg('Wybierz zadanie'))
    if (select.options.length===1) error().textContent = goal ? msg('Najpierw dodaj cel lub wybierz „Bez powiązania”.') :
      list ? msg('Najpierw utwórz listę zakupów.') : msg('Najpierw dodaj zadanie lub wybierz „Bez powiązania”.')
  }
  function setParent(prefix,kind,id) {
    el(prefix+'-type').value = kind
    linkOptions(prefix,id)
  }
  function readParent(prefix,source) {
    const kind = el(prefix+'-type').value
    const id = el(prefix+'-link').value
    if (!available(kind,id,source)) {
      if (prefix==='shopping') el('shopping-meta').open = true
      error().textContent = msg('Wybierz dostępny wpis lub usuń powiązanie.')
      return null
    }
    const result = parent(kind,id)
    if (prefix==='note') result.shoppingId = kind==='shopping' ? id : null
    return result
  }
  for (const prefix of ['note','convert','shopping']) {
    el(prefix+'-type').onchange = ()=>{
      error().textContent = ''
      linkOptions(prefix)
      if (prefix==='shopping') describeList()
    }
    el(prefix+'-link').onchange = ()=>{
      error().textContent = ''
      if (prefix==='shopping') describeList()
    }
  }
  function updatePreview() {
    if (mode.value==='note') return
    const n = linesOf(text.value).length
    const single = mode.value==='task'
    const shopping = ['list','append'].includes(mode.value)
    el('convert-count').textContent = single ? msg('Cała treść stanie się jednym zadaniem.') :
      (shopping ? msg('Jeden produkt na wiersz. Liczba produktów — ') : msg('Jedno zadanie na wiersz. Liczba zadań — '))+n
    el('convert-hint').textContent = !keep.checked ? msg('Po udanym zapisie oryginalna notatka zostanie usunięta.') :
      type.value ? msg('Notatka zachowa wybrane powiązanie.') :
      shopping ? msg('Notatka zostanie przypięta do listy zakupów.') :
      single || n===1 ? msg('Notatka zostanie przypięta do zadania.') : msg('Notatka pozostanie osobno.')
  }
  function updateDestination() {
    const single = mode.value==='task'
    const active = single || mode.value==='tasks'
    conversion.update(active,single)
    confirmDone.hidden = el('convert-now-hint').hidden = !single || destination.value!=='now'
    if (active) el('save-note').textContent = msg({
      inbox:'Do skrzynki',next:'Dodaj do Następnych',today:'Zaplanuj na dziś',
      calendar:'Zapisz w kalendarzu',waiting:'Dodaj do „Czekam”',now:'Zamknij'
    }[destination.value])
  }
  destination.onchange = updateDestination
  function updateMode() {
    const value = mode.value
    const normal = value==='note'
    const tasks = value==='task' || value==='tasks'
    el('note-parent').hidden = !normal
    el('convert-note').hidden = normal
    el('convert-tasks').hidden = !tasks
    el('convert-shopping').hidden = value!=='list'
    el('convert-existing').hidden = value!=='append'
    el('delete-note').hidden = !normal || !noteEntry
    el('save-note').textContent = normal ? msg('Zapisz notatkę') :
      tasks ? msg('Utwórz zadania') : value==='list' ? msg('Utwórz listę') : msg('Dopisz produkty')
    updateDestination()
    error().textContent = ''
    const source = {...parent(type.value,link.value),shoppingId:type.value==='shopping' ? link.value : null}
    if (tasks) choices(el('convert-goal'),'goal',goalOf(getState(),source),msg('Bez celu'))
    if (value==='list') {
      const kind = type.value
      const inherit = kind!=='shopping' && available(kind,link.value)
      setParent('convert',inherit ? kind : '',inherit ? link.value : '')
    }
    if (value==='append') {
      choices(existing,'shopping',source.shoppingId,msg('Wybierz listę zakupów'))
      existing.onchange()
      if (existing.options.length===1) error().textContent = msg('Nie masz jeszcze listy. Wybierz „Utwórz listę zakupów”.')
    }
    updatePreview()
  }
  mode.onchange = updateMode
  keep.onchange = updatePreview
  existing.onchange = ()=>{
    selectedList = getState().shopping.find(list=>list.id===existing.value)
    error().textContent = ''
  }
  function privacy(id) {
    const data = getState()
    const hint = el(id)
    hint.hidden = !!(data.goals.length || data.tasks.length || data.notes.length || data.shopping.length || data.projects.length)
    hint.textContent = el('trial') ? msg('Wpisy próbne znikają po odświeżeniu.') :
      msg('Wpisy zostają w tej przeglądarce. Inni użytkownicy profilu i aplikacje w tej samej domenie mogą mieć do nich dostęp.')
  }
  function openNote(entry,kind='',id) {
    privacy('note-privacy')
    noteEntry = entry
    text.value = entry?.text || ''
    text.setCustomValidity('')
    const heading = el('note-heading')
    heading.textContent = entry ? msg('Edytuj notatkę') : msg('Nowa notatka')
    mode.value = 'note'
    keep.checked = true
    el('convert-name').value = ''
    el('convert-when').value = 'now'
    conversion.reset()
    // showModal ustawia fokus od razu. Nawet chwilowe wejście w pole może otworzyć klawiaturę.
    heading.autofocus = !!entry
    text.autofocus = !entry
    note.showModal()
    setParent('note',getKind(entry) || kind,targetId(entry) || id)
    updateMode()
    noteOriginal = noteDraft()
    note.scrollTop = 0
    const initialFocus = entry ? heading : text
    initialFocus.focus({preventScroll:true})
  }
  for (const button of document.querySelectorAll('[data-new-note]')) button.onclick = ()=>openNote()
  text.oninput = ()=>{ text.setCustomValidity(''); updatePreview() }
  el('note-form').onsubmit = async event=>{
    event.preventDefault()
    if (busy) return
    const content = text.value.trim()
    if (!content) {
      text.setCustomValidity(msg('Wpisz treść notatki.'))
      text.reportValidity()
      return
    }
    const normal = mode.value==='note'
    const relation = normal || keep.checked ? readParent('note',noteEntry) : parent('',null)
    if (!relation) {
      el('note-parent').hidden = false
      return
    }
    const source = {text:content,...relation}
    let result = {note:source,patch:{}}
    let message = 'Zapisano notatkę.'
    if (!normal) {
      const options = {mode:mode.value,keep:keep.checked}
      if (mode.value==='list') {
        const binding = readParent('convert')
        if (!binding) return
        options.list = {...binding,title:el('convert-name').value.trim(),later:el('convert-when').value==='later'}
        message = 'Utworzono listę zakupów.'
      } else if (mode.value==='append') {
        const current = getState().shopping.find(list=>list.id===existing.value)
        if (!current || JSON.stringify(current)!==JSON.stringify(selectedList) ||
            (shop.open && listEntry?.id===current.id && JSON.stringify(current)!==JSON.stringify(listEntry))) {
          error().textContent = msg('Wybierz aktualną listę zakupów. Jeśli lista się zmieniła, otwórz ją ponownie.')
          return
        }
        options.existing = current
        message = 'Dopisano produkty do listy zakupów.'
      } else {
        options.goalId = el('convert-goal').value || null
        if (options.goalId && !available('goal',options.goalId)) {
          error().textContent = msg('Cel jest niedostępny. Wybierz inny cel.')
          return
        }
        options.plan = conversion.read(error())
        if (!options.plan) return
        options.completed = event.submitter===confirmDone && !confirmDone.hidden
        message = options.completed ? 'Zapisano jako wykonane.' :
          options.plan.day===localDay() ? 'Zaplanowano na dziś.' :
          {inbox:'Dodano do skrzynki.',next:'Zapisano w zadaniach na liście „Następne”.',
            calendar:'Zapisano w kalendarzu.',waiting:'Dodano do „Czekam”.'}[options.plan.list]
      }
      result = organize(getState(),source,options)
    }
    if (await write(result.note,message,true,result.patch) && !el('notatki').hidden) {
      query.value = ''
      renderNotes()
      if (noteEntry) focusNote(noteEntry.id)
    }
  }
  el('delete-note').onclick = ()=>confirmRemoval(msg('Usunąć notatkę?'),()=>write(null,'Usunięto notatkę.',true))

  const mover = el('move-note')
  const position = el('note-position')
  const directions = mover.querySelectorAll('[data-note-move]')
  function focusNote(id,handle=false) {
    if (el('notatki').hidden || activePanel()) return
    notes.reveal(id)
    const entry = Array.from(el('notes').querySelectorAll('[data-entry]')).find(row=>row.dataset.entry===id)
    if (entry) (handle ? entry.nextElementSibling : entry)?.focus()
  }

  async function moveNote(entry,index) {
    if (busy) return
    mover.close()
    const entries = getState().notes
    const from = entries.indexOf(entry)
    if (from<0 || query.value.trim()) {
      renderNotes()
      feedback(msg('Wpis zmienił się. Sprawdź aktualną listę.'))
      return
    }
    if (from===index) return
    busy = true
    try {
      const updated = entries.slice()
      updated.splice(from,1)
      updated.splice(index,0,entry)
      if (await save(()=>({notes:updated}))) {
        focusNote(entry.id,true)
        feedback(msg('Pozycja ')+(index+1)+msg(' z ')+entries.length)
      }
    } finally { busy = false }
  }

  function choosePosition(entry,index,count) {
    const targets = {up:index-1,down:index+1,first:0,last:count-1}
    el('note-move-preview').textContent = short(entry.text)
    el('note-rank').textContent = msg('Pozycja ')+(index+1)+msg(' z ')+count
    for (const button of directions) {
      const target = targets[button.dataset.noteMove]
      button.disabled = target===index || target<0 || target>=count
      button.onclick = ()=>moveNote(entry,target)
    }
    position.value = index+1
    position.max = count
    position.form.onsubmit = event=>{
      event.preventDefault()
      moveNote(entry,position.valueAsNumber-1)
    }
    mover.showModal()
    mover.scrollTop = 0
  }
  el('cancel-move-note').onclick = ()=>mover.close()

  function noteType(kind,target) {
    if (!target) return ['memo','Notatka']
    if (kind==='shopping') return ['basket','Zakupy']
    if (target.trashed) return ['bin','W koszu']
    if (kind==='goal') return ['target','Cel']
    if (target.cancelled) return ['close','Anulowane']
    if (target.completed) return ['check','Wykonane']
    if (isAction(target)) return ['list','Zadanie']
    const symbol = {inbox:'folder',reference:'book',someday:'star'}[target.list]
    return [symbol,lists[target.list]]
  }

  function renderNotes() {
    const data = getState()
    const term = normalize(query.value.trim())
    const targets = new Map(data.shopping.map(list=>[list.id,list]))
    const matches = data.notes.filter(n=>normalize(n.text).includes(term))
    el('notes-empty').textContent = matches.length ? '' : term ? msg('Brak wyników w tym widoku.') :
      msg('Zapisz myśl od razu. Później możesz ją przypiąć do innego wpisu lub zamienić w zadania albo zakupy.')
    const hint = el('note-order-hint')
    hint.hidden = data.notes.length<2 || !matches.length
    hint.textContent = term ? msg('Wyczyść wyszukiwanie, aby zmienić kolejność notatek.') :
      msg('Przeciągnij uchwyt lub stuknij go, aby wybrać pozycję.')
    notes.render(matches,n=>{
      const target = n.goalId ? data.goals.find(g=>g.id===n.goalId) : n.taskId ? data.tasks.find(t=>t.id===n.taskId) : targets.get(n.shoppingId)
      const [symbol,label] = noteType(getKind(n),target)
      const badge = node('span',msg(label))
      badge.className = 'note-kind'
      badge.dataset.icon = symbol
      badge.prepend(icon(symbol))
      const date = new Date(n.modified).toLocaleDateString(locale)
      const name = target && choiceName(target)
      const open = row(n,short(n.text),date,openNote)
      const meta = open.querySelector('small')
      meta.prepend(badge)
      if (name && name!==n.text) meta.append(node('span',short(name)))
      const item = node('div','')
      item.className = 'paper note-row'
      open.classList.remove('paper')
      if (n.taskId && target) {
        const check = taskCheck(target,()=>{
          const current = Array.from(el('notes').querySelectorAll('[data-entry]')).find(row=>row.dataset.entry===n.id)
          current?.parentElement.querySelector('input')?.focus({preventScroll:true})
        })
        if (check) item.append(check)
      }
      item.append(open)
      if (term || matches.length<2) return item
      const index = data.notes.indexOf(n)
      const handle = node('button','')
      handle.type = 'button'
      handle.className = 'handle'
      handle.setAttribute('aria-label',msg('Przenieś notatkę')+' · '+short(n.text))
      handle.append(icon('grip'))
      handle.onclick = ()=>{ if (!busy) choosePosition(n,index,matches.length) }
      handle.onpointerdown = event=>{
        if (!busy) dragRow(event,item,index,target=>moveNote(n,target),renderNotes)
      }
      item.append(handle)
      return item
    },term)
  }
  query.oninput = renderNotes
  function showLinks(kind,id) {
    const box = el(kind+'-notes')
    box.dataset.parent = id || ''
    if (kind!=='shopping') showShopping(kind,id)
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

  function showShopping(kind,id) {
    const box = el(kind+'-shopping')
    box.hidden = !id
    box.replaceChildren()
    if (!id) return
    const data = getState()
    const viaTask = new Map()
    if (kind==='goal') {
      const projects = new Set(data.projects.filter(p=>!p.trashed && p.goalId===id).map(p=>p.id))
      for (const task of data.tasks) {
        if (!task.trashed && (task.goalId===id || projects.has(task.projectId))) viaTask.set(task.id,task.title)
      }
    }
    const entries = data.shopping.filter(list=>list[kind+'Id']===id || viaTask.has(list.taskId))
    const header = node('div','')
    header.className = 'spread'
    const add = node('button',msg('Dodaj listę zakupów'))
    add.type = 'button'
    add.className = 'explore'
    add.onclick = ()=>openList(undefined,kind,id)
    header.append(node('b',msg('Zakupy')+' ('+entries.length+')'),add)
    box.append(header)
    for (const list of entries) {
      const task = viaTask.get(list.taskId)
      const detail = task ? progress(list)+' · '+msg('Zadanie')+' · '+short(task) : progress(list)
      box.append(row(list,listName(list),detail,openList))
    }
  }

  function openList(entry,kind='',id) {
    privacy('shopping-privacy')
    listEntry = entry
    listOrigin = parent(kind,id)
    name.value = entry?.title || ''
    schedule.value = entry?.later ? 'later' : 'now'
    input.autofocus = !entry
    el('shopping-meta').open = !entry
    taskTitle.value = ''
    shoppingPlan.reset()
    setParent('shopping',getKind(entry) || kind,targetId(entry) || id)
    describeList()
    el('shopping-error').textContent = ''
    resetItem()
    renderItems()
    shop.showModal()
    listOriginal = listDraft()
    shop.scrollTop = 0
    if (entry) el('finish-shopping').focus()
    else input.focus()
  }
  for (const button of document.querySelectorAll('[data-new-list]')) button.onclick = ()=>openList()
  function describeList() {
    const title = name.value.trim()
    const creating = shopType.value==='new'
    el('shopping-new').hidden = el('shopping-plan').hidden = !creating
    shoppingPlan.update(creating)
    const target = el('shopping-link').selectedOptions[0]
    const linked = target?.value ? ' · '+short(target.textContent) : ''
    el('shopping-summary').textContent = (title ? short(title) : msg('Nazwa, termin i powiązanie'))+' · '+
      (schedule.value==='later' ? msg('Na później') : msg('Na teraz'))+linked
  }
  name.oninput = schedule.onchange = describeList
  shoppingPlan.destination.onchange = describeList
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
    if (!listEntry && !title && !items.length) {
      error().textContent = msg('Podaj nazwę listy lub dodaj produkt.')
      return false
    }
    const firstSave = !listEntry
    const extra = {}
    let relation
    if (shopType.value==='new') {
      if (!taskTitle.value.trim()) {
        el('shopping-meta').open = true
        error().textContent = msg('Wpisz nazwę zadania lub wybierz inne powiązanie.')
        return false
      }
      const plan = shoppingPlan.read(error())
      if (!plan) {
        el('shopping-meta').open = true
        return false
      }
      const task = newTask(taskTitle.value.trim(),goalOf(getState(),listEntry || listOrigin),plan)
      extra.tasks = [task,...getState().tasks]
      relation = parent('task',task.id)
      message = plan.day===localDay() ? 'Zapisano listę i zaplanowano zadanie na dziś.' :
        {inbox:'Zapisano listę i dodano sprawę do skrzynki.',next:'Zapisano listę i utworzono zadanie w „Następnych”.',
          calendar:'Zapisano listę i zadanie w kalendarzu.',waiting:'Zapisano listę i zadanie w „Czekam”.'}[plan.list]
    } else relation = readParent('shopping',listEntry)
    if (!relation || !await write({title,later:schedule.value==='later',items,...relation},message,finish,extra)) return false
    if (extra.tasks) {
      setParent('shopping','task',relation.taskId)
      taskTitle.value = ''
      describeList()
    }
    if (!finish) {
      if (firstSave) {
        el('shopping-meta').open = false
        el('shopping-privacy').hidden = true
      }
      if (consume) resetItem()
      listOriginal = listDraft('')
      renderItems()
    }
    return true
  }
  async function submit(finish) {
    if (busy) return
    if (finish && !dirty() && listEntry) return shop.close()
    const lines = linesOf(input.value)
    if ((!finish || editing) && !lines.length) {
      error().textContent = msg('Wpisz nazwę produktu.')
      return
    }
    const items = [...(listEntry?.items || [])]
    if (editing) {
      const index = items.findIndex(item=>item.id===editing)
      items[index] = {...items[index],text:lines.shift()}
    }
    for (const product of products(lines)) items.push(product)
    if (await saveList(items,finish ? 'Zapisano listę zakupów.' : editing ? 'Zapisano produkt.' : 'Dodano do listy.',finish,true) && !finish) input.focus()
  }
  el('shopping-form').onsubmit = event=>{ event.preventDefault(); submit(false) }
  input.onkeydown = event=>{
    if (event.key==='Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault()
      submit(false)
    }
  }
  taskTitle.onkeydown = name.onkeydown = event=>{
    if (event.key==='Enter' && !event.isComposing) { event.preventDefault(); input.focus() }
  }
  el('finish-shopping').onclick = ()=>submit(true)
  el('delete-shopping').onclick = ()=>confirmRemoval(msg('Usunąć listę ze wszystkimi produktami?'),()=>write(null,'Usunięto listę.',true))

  function renderItems() {
    const items = listEntry?.items || []
    showLinks('shopping',listEntry?.id)
    el('shopping-heading').textContent = listEntry ? msg('Lista zakupów') : msg('Nowa lista zakupów')
    el('delete-shopping').hidden = !listEntry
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
    for (const kind of ['goal','task','shopping']) {
      const box = el(kind+'-notes')
      if (box.closest('dialog').open && box.dataset.parent) showLinks(kind,box.dataset.parent)
    }
    const data = getState()
    const lists = data.shopping
    const goals = new Map(data.goals.map(g=>[g.id,g.title]))
    const tasks = new Map(data.tasks.map(t=>[t.id,t.title]))
    el('shopping-empty').hidden = !!lists.length
    for (const [pager,mode] of [[current,false],[later,true]]) {
      const entries = lists.filter(list=>list.later===mode)
      el(mode ? 'shopping-later' : 'shopping-now').hidden = !entries.length
      pager.render(entries,list=>{
        const linked = list.goalId ? msg('Cel')+' · '+short(goals.get(list.goalId)) :
          list.taskId ? msg('Zadanie')+' · '+short(tasks.get(list.taskId)) : ''
        return row(list,listName(list),progress(list)+(linked ? ' · '+linked : ''),openList)
      })
    }
  }
  return {render,active,cancel,dirty,discard:()=>panel().close(),showLinks,openList,openNote}
}
