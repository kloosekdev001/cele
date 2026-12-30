import { icon } from './icon.js'
import { statuses } from './store.js'

const el = id => document.getElementById(id)
const node = (tag, text, style) => {
  const item = document.createElement(tag)
  item.textContent = text
  if (style) item.className = style
  return item
}
const normalize = value => value.normalize().toLocaleLowerCase('pl-PL')
const goalLabel = goal => goal.status === 'active' && !goal.trashed
  ? goal.title : (goal.trashed ? 'Cel w koszu' : statuses[goal.status]) + ' · ' + goal.title

export function setupTasks(getState, save, openCard) {
  const editor = el('task-editor')
  const title = el('task-title')
  const note = el('task-note')
  const goalField = el('task-goal')
  const picker = el('task-picker')
  const choice = el('task-choice')
  const query = el('task-query')
  const filters = document.querySelectorAll('[data-tasks]')
  let filter = 'all', busy = false, editing, original, linkedGoalId, returnTaskId
  let goals = new Map(), byGoal = new Map()
  const values = () => ({title:title.value, note:note.value, goalId:goalField.value || null})
  const dirty = () => editor.open && JSON.stringify(values()) !== original
  const forGoal = id => byGoal.get(id) || []

  // Oba widoki pokazują tę samą listę zadań. Przypięcie zmienia tylko goalId.
  function render(goalMap) {
    goals = goalMap
    byGoal = new Map()
    const {tasks} = getState()
    let open = 0
    for (const task of tasks) {
      if (!task.completed) open++
      if (!task.goalId) continue
      if (!byGoal.has(task.goalId)) byGoal.set(task.goalId, [])
      byGoal.get(task.goalId).push(task)
    }
    el('open-tasks').textContent = 'Do zrobienia (' + open + ')'
    el('task-tools').hidden = !tasks.length
    el('task-empty').hidden = !!tasks.length
    renderList()
    if (el('card').open) show(linkedGoalId)
  }

  function show(id) {
    linkedGoalId = id
    const goal = goals.get(id)
    el('goal-tasks').hidden = !goal || !!goal.trashed
    if (el('goal-tasks').hidden) return
    const linked = forGoal(id)
    el('goal-task-count').textContent = linked.length
      ? 'Wykonano ' + linked.filter(t=>t.completed).length + ' z ' + linked.length : 'Brak zadań'
    el('link-task').hidden = getState().tasks.length === linked.length
    el('linked-tasks').replaceChildren(...linked.map(task => row(task,true)))
  }

  function renderList() {
    const {tasks} = getState()
    const term = normalize(query.value.trim())
    const matches = tasks.filter(task => {
      if (filter !== 'all' && !!task.completed !== (filter === 'done')) return false
      return !term || [task.title, task.note, goals.get(task.goalId)?.title || ''].some(v=>normalize(v).includes(term))
    })
    for (const button of filters) button.setAttribute('aria-pressed',String(button.dataset.tasks === filter))
    el('task-count').textContent = 'Widoczne zadania (' + matches.length + ')'
    el('tasks').hidden = !matches.length
    el('task-none').hidden = !tasks.length || !!matches.length
    el('tasks').replaceChildren(...matches.map(task => row(task,false)))
  }
  query.oninput = renderList
  for (const button of filters) button.onclick = () => {
    filter = button.dataset.tasks
    renderList()
  }

  function row(task, linked) {
    const item = node('li','')
    item.dataset.task = task.id
    const label = node('label','')
    const box = document.createElement('input')
    box.type = 'checkbox'
    box.checked = !!task.completed
    box.setAttribute('aria-label','Wykonane — ' + task.title)
    box.onchange = async () => {
      const completed = box.checked ? new Date().toISOString() : null
      if (busy) { box.checked = !!task.completed; return }
      const ok = await change(task,{...task, completed},linked ? el('card-error') : el('error'))
      if (!ok) box.checked = !!task.completed
      focusTask(task.id, 'input')
    }
    label.append(box)
    const body = node('div','')
    const edit = node('button',task.title,'task-edit')
    edit.append(icon('pen'))
    edit.setAttribute('aria-label','Edytuj zadanie „' + task.title + '”')
    edit.onclick = () => openEditor(task,task.goalId)
    body.append(edit)
    if (task.note) body.append(node('p',task.note,'task-note'))
    const goal = goals.get(task.goalId)
    if (!linked && goal) {
      const link = node('button',goalLabel(goal),'task-target')
      link.prepend(icon('target'))
      link.setAttribute('aria-label','Otwórz cel „' + goalLabel(goal) + '”')
      link.onclick = () => {
        returnTaskId = task.id
        openCard(goal,false)
      }
      body.append(link)
    }
    item.append(label,body)
    return item
  }

  function focusTask(id, selector = '.task-edit') {
    const linked = el('card').open
    const list = el(linked ? 'linked-tasks' : 'tasks')
    const item = Array.from(list.children).find(row=>row.dataset.task===id)
    const fallback = linked ? el('new-goal-task') : el('add-task')
    const target = item?.querySelector(selector) || item?.querySelector('.task-edit') || fallback
    target.focus({preventScroll:true})
    if (item) target.scrollIntoView({block:'nearest'})
  }

  function resume() {
    if (returnTaskId && !el('zadania').hidden) focusTask(returnTaskId,'.task-target')
    returnTaskId = null
  }

  async function change(previous, next, error) {
    if (busy) return false
    const {tasks} = getState()
    const index = previous ? tasks.findIndex(t=>t.id===previous.id) : -1
    if (previous && JSON.stringify(tasks[index]) !== JSON.stringify(previous)) {
      error.hidden = false
      error.textContent = 'Zadanie zmieniono w innej karcie. Sprawdź bieżący wpis przed ponowną edycją.'
      return false
    }
    if (next?.goalId && next.goalId !== previous?.goalId &&
        (!goals.has(next.goalId) || goals.get(next.goalId).trashed)) {
      error.textContent = 'Cel jest niedostępny. Wybierz inny cel.'
      return false
    }
    const updated = [...tasks]
    if (!previous) updated.unshift(next)
    else if (!next) updated.splice(index,1)
    else updated[index] = next
    busy = true
    try {
      const ok = await save(() => ({tasks:updated}))
      if (error !== el('error')) error.textContent = ok ? '' : el('error').textContent
      return ok
    } finally { busy = false }
  }

  function openEditor(task, goalId) {
    editing = task
    el('task-editor-title').textContent = task ? 'Edytuj zadanie' : 'Nowe zadanie'
    el('save-task').textContent = task ? 'Zapisz zmiany' : 'Dodaj zadanie'
    el('delete-task').hidden = !task
    el('task-error').textContent = ''
    title.value = task?.title || ''
    note.value = task?.note || ''
    title.setCustomValidity('')
    goalField.replaceChildren(new Option('Bez celu',''))
    for (const goal of goals.values()) {
      if (!goal.trashed || goal.id === goalId) goalField.add(new Option(goalLabel(goal),goal.id))
    }
    goalField.value = goalId || ''
    updateHint()
    original = JSON.stringify(values())
    editor.showModal()
  }
  function updateHint() {
    const old = goals.get(editing?.goalId)
    const goal = goals.get(goalField.value)
    const hint = el('task-link-hint')
    if (old && old !== goal) hint.textContent = 'Po zapisaniu zadanie zostanie odpięte od celu „' + old.title + '”.'
    else if (goal?.trashed) hint.textContent = 'Cel jest w koszu. Możesz zachować powiązanie lub wybrać inny cel.'
    else hint.textContent = goal ? goal.title : 'Zadanie możesz przypiąć do celu później.'
  }
  goalField.onchange = updateHint
  el('add-task').onclick = el('first-task').onclick = () => openEditor(null,null)
  el('new-goal-task').onclick = () => openEditor(null,linkedGoalId)
  title.oninput = () => title.setCustomValidity('')
  el('task-form').onsubmit = async event => {
    event.preventDefault()
    if (busy || !editor.open) return
    const fields = values()
    fields.title = fields.title.trim()
    if (!fields.title) {
      title.setCustomValidity('Wpisz treść zadania.')
      title.reportValidity()
      return
    }
    const base = editing || {id:crypto.randomUUID(), created:new Date().toISOString(), completed:null}
    if (!await change(editing,{...base,...fields},el('task-error'))) return
    if (!editing && !el('card').open) {
      filter = 'all'
      query.value = ''
      renderList()
    }
    editor.close()
    focusTask(base.id)
  }
  el('cancel-task').onclick = () => {
    if (busy) return
    if (dirty()) el('discard').showModal()
    else editor.close()
  }
  editor.oncancel = event => { event.preventDefault(); el('cancel-task').click() }
  el('delete-task').onclick = () => {
    el('task-removal').textContent = editing.title
    el('remove-task').showModal()
  }
  el('keep-task').onclick = () => el('remove-task').close()
  el('erase-task').onclick = async () => {
    el('remove-task').close()
    if (await change(editing,null,el('task-error'))) {
      editor.close()
      focusTask(editing.id)
    }
  }

  let candidates
  el('link-task').onclick = () => {
    candidates = getState().tasks.filter(task=>task.goalId!==linkedGoalId)
    choice.replaceChildren(new Option('Wybierz zadanie',''))
    for (const task of candidates) {
      choice.add(new Option((task.completed ? 'Wykonane · ' : '') + task.title,task.id))
    }
    el('link-error').textContent = ''
    previewLink()
    picker.showModal()
  }
  function previewLink() {
    const task = candidates.find(t=>t.id===choice.value)
    const old = goals.get(task?.goalId)
    const goal = goals.get(linkedGoalId)
    const available = goal && !goal.trashed
    el('link-preview').textContent = available
      ? (task ? '„' + task.title + '”. ' : '') +
        (old ? 'Zadanie zostanie odpięte od celu „' + old.title + '”. ' : '') +
        'Cel po przypięciu — ' + goal.title
      : 'Cel jest niedostępny. Zamknij okno i sprawdź listę celów.'
    el('confirm-link').disabled = !task || !available
  }
  choice.onchange = previewLink
  el('cancel-link').onclick = () => picker.close()
  el('link-form').onsubmit = async event => {
    event.preventDefault()
    const task = candidates.find(t=>t.id===choice.value)
    if (!task || busy) return
    if (await change(task,{...task,goalId:linkedGoalId},el('link-error'))) {
      picker.close()
      focusTask(task.id)
    }
  }
  return {render, show, dirty, forGoal, resume}
}
