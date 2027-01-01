import { msg } from './i18n.js'
import { feedback, clearFeedback } from './feedback.js'
import { details, isAction, lists, localDay, taskPlan } from './planner.js'

const el = id=>document.getElementById(id)
export const movable = task=>!task.trashed && !task.completed && !task.cancelled
const same = (a,b)=>JSON.stringify(a)===JSON.stringify(b)

function element(tag,text) {
  const part = document.createElement(tag)
  part.textContent = text
  return part
}

// Podgląd i zapis korzystają z tych samych wartości, także przy zmianie dnia.
function prepare(task,plan) {
  const after = {...task,...plan}
  if (plan.list==='calendar') after.time = task.time
  if (!isAction(plan)) after.due = ''
  const lost = []
  if (task.day && !after.day) lost.push(msg('dzień i godzinę wykonania'))
  if (task.due && !after.due) lost.push(msg('termin graniczny'))
  if (task.waiting && (task.waiting!==after.waiting || task.review!==after.review)) lost.push(msg('dane oczekiwania'))
  return {before:task,after,lost}
}

export function setupTaskMove(getState,save,currentPage,isBusy) {
  const dialog = el('group-move')
  const field = name=>el('batch-'+name)
  const form = field('form')
  const target = field('target')
  const day = field('day')
  const waiting = field('waiting')
  const review = field('review')
  const all = field('all')
  const error = field('error')
  const submit = field('save')
  const back = field('back')
  const cancel = field('cancel')
  const title = field('title')
  let rows = [], pending = null, busy = false
  const selected = ()=>rows.filter(row=>row.box.checked).map(row=>row.task)

  function updateSelection() {
    const n = selected().length
    all.checked = n>0 && n===rows.length
    all.indeterminate = n>0 && n<rows.length
    field('count').textContent = msg('Wybrano')+' '+n+' / '+rows.length
    submit.disabled = !n
    error.textContent = ''
  }
  all.onchange = ()=>{
    for (const {box} of rows) box.checked = all.checked
    updateSelection()
  }
  target.onchange = ()=>{
    for (const input of [day,waiting,review]) {
      input.disabled = input.parentElement.hidden = target.value!==(input===day ? 'calendar' : 'waiting')
    }
    error.textContent = ''
  }
  waiting.oninput = ()=>{ error.textContent = '' }

  function stage(changes) {
    pending = changes
    field('pick').hidden = !!changes
    field('preview').hidden = !changes
    title.textContent = changes ? msg('Sprawdź zmiany') : msg('Wybierz zadania')
    submit.textContent = changes ? msg('Przenieś') : msg('Dalej')
    error.textContent = ''
    dialog.scrollTop = 0
    if (dialog.open) title.focus({preventScroll:true})
  }
  el('move-tasks').onclick = ()=>{
    if (busy || isBusy()) return
    clearFeedback()
    form.reset()
    target.onchange()
    const tasks = currentPage().filter(movable)
    if (!tasks.length) return feedback(msg('Na tej stronie nie ma wpisów do przeniesienia.'))
    const projects = new Map(getState().projects.map(p=>[p.id,p.title]))
    rows = tasks.map(task=>{
      const label = element('label','')
      label.className = 'move-option'
      const box = element('input','')
      box.type = 'checkbox'
      box.onchange = updateSelection
      const copy = element('span',task.title)
      copy.append(element('small',[projects.get(task.projectId),details(task,localDay())].filter(Boolean).join(' · ')))
      label.append(box,copy)
      return {task,box,label}
    })
    field('items').replaceChildren(...rows.map(row=>row.label))
    stage(null)
    updateSelection()
    dialog.showModal()
  }
  back.onclick = ()=>stage(null)
  cancel.onclick = ()=>dialog.close()
  dialog.oncancel = event=>{ if (busy) event.preventDefault() }
  dialog.onclose = ()=>{
    if (dialog.open) return
    rows = []
    pending = null
    field('items').replaceChildren()
    field('changes').replaceChildren()
  }

  function preview() {
    const plan = taskPlan(target.value,{day:day.value,waiting:waiting.value,review:review.value})
    if (plan.list==='waiting' && !plan.waiting) {
      error.textContent = msg('Wpisz, na kogo lub na co czekasz.')
      return
    }
    const items = selected()
    if (!isAction(plan) && items.some(t=>t.projectId)) {
      error.textContent = msg('Zadania projektu wymagają listy „Do zrobienia”, „Kalendarz” lub „Czekam”. Odznacz je albo wybierz inną listę.')
      return
    }
    const changes = items.map(t=>prepare(t,plan)).filter(c=>!same(c.before,c.after))
    if (!changes.length) {
      error.textContent = msg('Wybrane wpisy mają już takie ustawienia.')
      return
    }
    const today = localDay()
    const destination = plan.day===today ? msg('Dzisiaj')+' · '+msg('Kalendarz') : msg(lists[plan.list])
    field('summary').textContent = msg('Do przeniesienia')+' '+changes.length+' / '+items.length+' · '+destination
    field('changes').replaceChildren(...changes.map(({before,after,lost})=>{
      const li = element('li',before.title)
      li.append(element('small',details(before,today)+' → '+details(after,today)))
      if (lost.length) {
        const warning = element('small',msg('Zmiana listy usunie ')+lost.join(', ')+'.')
        warning.className = 'loss'
        li.append(warning)
      }
      return li
    }))
    stage(changes)
  }

  // Cała grupa w jednej transakcji. Cofanie przywraca tylko wybrane wpisy.
  async function apply(changes,undo=false) {
    if (busy || isBusy()) return
    const tasks = getState().tasks
    const current = new Map(tasks.map(t=>[t.id,t]))
    const updates = new Map()
    const modified = new Date().toISOString()
    for (const {before,after} of changes) {
      if (!same(current.get(before.id),undo ? after : before)) {
        const message = msg('Wpisy zmieniły się. Sprawdź listę i wybierz je ponownie.')
        if (undo) feedback(message)
        else error.textContent = message
        return
      }
      if (!undo) after.modified = modified
      updates.set(before.id,undo ? {...before,modified} : after)
    }
    busy = true
    submit.disabled = cancel.disabled = back.disabled = true
    try {
      const ok = await save(()=>({tasks:tasks.map(t=>updates.get(t.id) || t)}))
      if (!ok) {
        if (!undo) error.textContent = el('error').textContent
        return
      }
      if (undo) feedback(msg('Cofnięto przeniesienie.'))
      else {
        dialog.close()
        const first = changes[0].after
        feedback(msg('Przeniesiono')+' '+changes.length+' · '+msg(first.day===localDay() ? 'Dzisiaj' : lists[first.list]),()=>apply(changes,true))
        if (el('move-tasks').hidden) el('task-view').focus({preventScroll:true})
      }
    } finally {
      submit.disabled = cancel.disabled = back.disabled = false
      busy = false
    }
  }
  form.onsubmit = event=>{
    event.preventDefault()
    if (pending) apply(pending)
    else preview()
  }
  return ()=>dialog.open && (busy || selected().length>0)
}
