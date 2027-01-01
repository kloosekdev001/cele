import { feedback } from './feedback.js'
import { msg } from './i18n.js'
import { isAction, isOpen, taskDefaults, taskPlan, displayDate } from './planner.js'

const el = id => document.getElementById(id)
const hints = {
  inbox:'Wróć do tej sprawy później lub wybierz inną listę.',
  project:'Opisz oczekiwany wynik projektu i wybierz, jak zaczniesz.',
  next:'Zapisz konkretną czynność, którą możesz wykonać przy najbliższej okazji.',
  today:'Zadanie pojawi się w kalendarzu i w widoku „Dzisiaj”.',
  calendar:'Wybierz dzień, w którym chcesz wykonać tę czynność.',
  waiting:'Data sprawdzenia przypomni Ci o kontakcie w widoku „Dzisiaj”.',
  reference:'Zachowaj informację do wyszukania w materiałach.',
  someday:'Wróć do pomysłu później. Możesz wtedy przenieść go na listę „Do zrobienia”.',
  now:'„Zamknij” zapisze otwarte zadanie na liście „Do zrobienia”. Gdy skończysz, wybierz „Potwierdzam wykonanie”.',
  trash:'Wpis będzie można przywrócić z kosza.'
}
function contexts(value) {
  const unique = new Map()
  for (const word of value.split(',')) {
    const name = word.trim()
    if (name) unique.set(name.normalize().toLocaleLowerCase('pl-PL'),name)
  }
  return [...unique.values()]
}

export function setupTaskForm({notebook,getGoals,goalLabel,saveTask,onSaved,isBusy,getState,getProjects}) {
  const editor = el('task-editor')
  const form = el('task-form')
  const title = el('task-title')
  const quick = el('capture-text')
  const list = el('task-list')
  const state = el('task-state')
  const goal = el('task-goal')
  const waiting = el('task-waiting')
  const day = el('task-day')
  const save = el('save-task')
  const confirmDone = el('confirm-task-done')
  const error = el('task-error')
  const projectField = el('task-project')
  const firstType = el('first-type')
  const first = el('first-title')
  let editing, capture, original, editingProject
  function selectedProject() {
    return isAction(taskPlan(list.value)) ? getProjects().find(projectField.value) : null
  }
  const draft = () => JSON.stringify([...form.querySelectorAll('textarea,input,select')].map(field=>field.value))
  const dirty = () => editor.open && draft()!==original

  function updateHint() {
    const old = getGoals().get(editingProject?.goalId || (editing && getProjects().goalId(editing)))
    const project = selectedProject()
    const target = getGoals().get(project ? project.goalId : goal.value)
    const hint = el('task-link-hint')
    el('task-goal-field').hidden = !!project
    if (project) hint.textContent = msg('Cel z projektu — ') + (target?.title || msg('bez celu')) + '.' +
      (old && old!==target ? msg(' Zastąpi dotychczasowe powiązanie z „')+old.title+'”.' : '')
    else if (old && old !== target) hint.textContent = msg('Po zapisaniu wpis zostanie odpięty od celu „') + old.title + '”.'
    else if (target?.trashed) hint.textContent = msg('Cel jest w koszu. Możesz zachować powiązanie lub wybrać inny cel.')
    else hint.textContent = target ? target.title : msg('Cel możesz wybrać później.')
  }
  goal.onchange = projectField.onchange = updateHint
  function updateFirst() {
    const active = list.value==='project' && !editingProject
    el('first-fields').hidden = !active
    el('first-label').hidden = firstType.value==='none'
    el('first-prompt').textContent = firstType.value==='waiting' ? msg('Na kogo lub na co czekasz?') : msg('Co zrobisz najpierw?')
    el('first-check').hidden = firstType.value!=='waiting'
    el('first-review').disabled = !active || firstType.value!=='waiting' || capture || !!editing?.trashed
    first.required = active && firstType.value!=='none'
    first.setCustomValidity('')
    el('context-field').hidden = list.value==='project' && !first.required
  }
  firstType.onchange = updateFirst
  function updateFields() {
    const value = list.value
    const action = isAction(taskPlan(value))
    const project = value==='project'
    el('task-content-label').textContent = project ? msg('Oczekiwany wynik') : msg('Treść')
    el('task-project-field').hidden = !action || projectField.options.length===1
    updateFirst()
    updateHint()
    el('schedule-fields').hidden = value!=='calendar' && value!=='today'
    day.parentElement.hidden = value!=='calendar'
    el('waiting-fields').hidden = value!=='waiting'
    day.required = value==='calendar' && !editing?.trashed
    waiting.required = value==='waiting' && !editing?.trashed
    waiting.setCustomValidity('')
    el('deadline-field').hidden = !action
    // Ukryte daty zachowaj na wypadek powrotu do listy, ale pomiń przy walidacji.
    for (const id of ['schedule-fields','waiting-fields','deadline-field']) {
      const group = el(id)
      for (const input of group.querySelectorAll('input')) input.disabled = group.hidden || capture || !!editing?.trashed
    }
    day.disabled = day.parentElement.hidden || capture || !!editing?.trashed
    el('state-field').hidden = !action || value==='now' || !editing
    updateConfirmation()
    el('decision-hint').textContent = editingProject ? msg('Zmiana celu obejmie wszystkie kroki tego projektu.') : msg(hints[value])
    const lost = []
    if (editing?.projectId && !action) lost.push(msg('przypisanie do projektu'))
    if (editing?.day && value!=='calendar' && value!=='today') lost.push(msg('dzień i godzinę wykonania'))
    if (editing?.waiting && value!=='waiting') lost.push(msg('dane oczekiwania'))
    if (editing?.due && !action) lost.push(msg('termin graniczny'))
    if ((editing?.completed || editing?.cancelled) && !action) lost.push(msg('stan zadania'))
    el('decision-warning').textContent = lost.length ? msg('Zmiana listy usunie ') + lost.join(', ') + '.' : ''
    if (value==='today' && editing?.day && editing.day!==taskPlan(value).day) {
      el('decision-warning').textContent = msg('Zmienisz dzień wykonania z ') + displayDate(editing.day) + msg(' na dziś.')
    }
    save.textContent = project ? (editingProject ? msg('Zapisz projekt') : msg('Utwórz projekt')) : capture ? msg('Do skrzynki') : editing?.trashed ? msg('Przywróć') :
      value==='now' ? msg('Zamknij') : value==='trash' ? msg('Do kosza') :
      value==='today' ? msg('Zaplanuj na dziś') : value==='inbox' && !editing ? msg('Do skrzynki') :
      editing ? msg('Zapisz zmiany') : value==='next' ? msg('Dodaj do listy') : action ? msg('Dodaj zadanie') : msg('Zapisz wpis')
  }
  function updateConfirmation() {
    confirmDone.hidden = list.value!=='now' && !(list.value==='next' && editing && isOpen(editing) && state.value==='open')
  }
  state.onchange = updateConfirmation
  list.onchange = updateFields

  function open(task, goalId, initial = 'inbox', date = '', fast = false, projectId = null, project = null) {
    editing = task
    editingProject = project
    const projectMode = initial==='project'
    el('list-field').hidden = projectMode
    firstType.value = 'next'
    first.value = el('first-review').value = ''
    projectField.replaceChildren(new Option(msg('Bez projektu'),''))
    for (const p of getState().projects) {
      if (!p.trashed && (!p.closed || p.id===task?.projectId)) projectField.add(new Option((p.closed ? msg('Zamknięty · ') : '')+p.title,p.id))
    }
    projectField.value = task?.projectId || projectId || ''
    capture = fast
    const inbox = task?.list === 'inbox'
    el('task-editor-title').textContent = projectMode ? (project ? msg('Edytuj projekt') : msg('Nowy projekt')) : fast ? msg('Dodaj do skrzynki') : task?.trashed ? msg('Wpis w koszu') :
      inbox ? msg('Uporządkuj sprawę') : task ? msg('Edytuj wpis') : msg('Nowe zadanie')
    el('decision-label').textContent = inbox ? msg('Czy wymaga działania?') : msg('Lista')
    el('capture-line').hidden = el('capture-hint').hidden = !fast
    el('task-fields').hidden = fast
    const data = getState()
    el('task-privacy').hidden = fast || !!(data.tasks.length || data.projects.length || data.goals.length)
    for (const field of el('task-fields').querySelectorAll('input,textarea,select')) field.disabled = fast || !!task?.trashed
    quick.disabled = !fast
    quick.required = fast
    quick.value = ''
    error.textContent = ''
    title.value = project?.title || task?.title || ''
    quick.setCustomValidity('')
    title.setCustomValidity('')
    el('task-note').value = project?.note || task?.note || ''
    list.value = task?.list || initial
    list.querySelector('[value=project]').hidden = !inbox && !projectMode
    list.querySelector('[value=trash]').hidden = !inbox
    const immediate = list.querySelector('[value=now]')
    immediate.hidden = immediate.disabled = !!task && !inbox && !(task.list==='next' && isOpen(task))
    for (const key of ['waiting','time','review','due']) el('task-'+key).value = task?.[key] || ''
    day.value = task?.day || date
    el('task-contexts').value = task?.contexts.join(', ') || ''
    state.value = task?.completed ? 'done' : task?.cancelled ? 'cancelled' : 'open'
    goal.replaceChildren(new Option(msg('Bez celu'),''))
    for (const item of getGoals().values()) {
      if (!item.trashed || item.id === goalId) goal.add(new Option(goalLabel(item),item.id))
    }
    goal.value = goalId || ''
    el('delete-task').hidden = !task || inbox && !task.trashed
    el('delete-task-label').textContent = task?.trashed ? msg('Usuń trwale') : msg('Do kosza')
    updateFields()
    notebook.showLinks('task',task && !task.trashed ? task.id : null)
    original = draft()
    editor.showModal()
    editor.scrollTop = 0
    const focus = fast ? quick : task?.trashed ? save : inbox ? list : title
    focus.focus()
  }
  el('capture').onclick = () => open(null,null,'inbox','',true)
  for (const field of [title,quick,waiting,first]) field.oninput = () => field.setCustomValidity('')
  async function commit(next) {
    if (!await saveTask(editing,next,error)) return
    editor.close()
    onSaved(next,editing,capture)
  }

  form.onsubmit = async event => {
    event.preventDefault()
    if (isBusy() || getProjects().busy() || !editor.open) return
    if (editing?.trashed) return commit({...editing,trashed:null})
    const content = capture ? quick : title
    if (!content.value.trim()) {
      content.setCustomValidity(msg('Wpisz treść sprawy.'))
      content.reportValidity()
      return
    }
    if (list.value==='waiting' && !waiting.value.trim()) {
      waiting.setCustomValidity(msg('Wpisz, na kogo lub na co czekasz.'))
      waiting.reportValidity()
      return
    }
    const now = new Date().toISOString()
    const base = editing || {id:crypto.randomUUID(), created:now, completed:null, ...taskDefaults}
    const fields = {
      title:content.value.trim(), note:el('task-note').value, goalId:goal.value || null,
      contexts:contexts(el('task-contexts').value)
    }
    if (list.value==='project') {
      if (first.required && !first.value.trim()) {
        first.setCustomValidity(msg('Wpisz pierwszy krok lub wybierz „Dodam później”.'))
        first.reportValidity()
        return
      }
      const wait = firstType.value==='waiting'
      const step = first.required ? {title:first.value.trim(),list:firstType.value,contexts:fields.contexts,
        waiting:wait ? first.value.trim() : '',review:wait ? el('first-review').value : ''} : null
      const result = await getProjects().store(editingProject,editing,
        {title:fields.title,note:fields.note,goalId:fields.goalId},step)
      if (!result) return
      editor.close()
      if (editingProject) el('edit-project').focus()
      else getProjects().open(result.id)
      feedback(msg('Zapisano projekt.'))
      return
    }
    if (list.value==='trash') return commit({...base,...fields,trashed:now})
    const plan = taskPlan(list.value,{day:day.value,time:el('task-time').value,
      waiting:waiting.value,review:el('task-review').value})
    const next = {...base,...fields,...plan}
    const project = selectedProject()
    if (projectField.value && !project && isAction(next)) {
      error.textContent = msg('Projekt jest niedostępny. Wybierz inny projekt.')
      return
    }
    next.projectId = project?.id || null
    if (project) next.goalId = null
    const action = isAction(next)
    const confirmed = event.submitter===confirmDone && !confirmDone.hidden
    const status = el('state-field').hidden ? 'open' : state.value
    next.completed = action && (status==='done' || confirmed) ? base.completed || now : null
    next.cancelled = action && status==='cancelled' ? base.cancelled || now : null
    next.due = action ? el('task-due').value : ''
    await commit(next)
  }
  el('cancel-task').onclick = () => {
    if (isBusy() || getProjects().busy()) return
    if (dirty()) el('discard').showModal()
    else editor.close()
  }
  editor.oncancel = event => { event.preventDefault(); el('cancel-task').click() }
  el('delete-task').onclick = () => {
    el('task-removal').textContent = editing.title
    el('remove-task-title').textContent = editing.trashed ? msg('Usunąć wpis na zawsze?') : msg('Przenieść wpis do kosza?')
    el('removal-hint').textContent = editing.trashed ? msg('Cel pozostanie bez zmian. Tej operacji nie można cofnąć.') :
      msg('Ostatnią zapisaną wersję możesz przywrócić z kosza w Moich zadaniach.')
    el('erase-task').textContent = editing.trashed ? msg('Usuń trwale') : msg('Do kosza')
    el('remove-task').showModal()
  }
  el('keep-task').onclick = () => el('remove-task').close()
  el('erase-task').onclick = async () => {
    el('remove-task').close()
    await commit(editing.trashed ? null : {...editing,trashed:new Date().toISOString()})
  }
  return {open,dirty,project:(p,goalId=p?.goalId)=>open(null,goalId,'project','',false,null,p)}
}
