import { feedback, clearFeedback } from './feedback.js'
import { msg, locale } from './i18n.js'
import { pages, orderHandle } from './pages.js'
import { forget } from './relations.js'
import { setupSearch } from './search.js'
import { setupProjects } from './projects.js'
import { setupWeekly } from './weekly.js'
import { arrange, orderedTasks, details, heading, isAction, isOpen, lists, localDay, taskPlan, todayGroup, visibleIn } from './planner.js'
import { setupTaskMove, movable } from './task-move.js'
import { setupTaskForm } from './task-form.js'
import { icon } from './icon.js'
import { statuses, detachNotebook } from './store.js'

const el = id => document.getElementById(id)
const node = (tag, text, style) => {
  const item = document.createElement(tag)
  item.textContent = text
  if (style) item.className = style
  return item
}
const normalize = value => value.normalize().toLocaleLowerCase(locale)
const goalLabel = goal => goal.status === 'active' && !goal.trashed
  ? goal.title : (goal.trashed ? msg('Cel w koszu') : msg(statuses[goal.status])) + ' · ' + goal.title

export function setupTasks(getState, save, openCard, notebook) {
  const pager = pages(el('tasks'),'Moje zadania')
  const linkedPager = pages(el('linked-tasks'),'Zadania celu')
  const inboxPager = pages(el('goal-inbox-list'),'Skrzynka')
  const picker = el('task-picker')
  const choice = el('task-choice')
  const query = el('task-query')
  const filters = document.querySelectorAll('#task-tools button[data-view], [data-tasks]')
  const view = el('task-view')
  const context = el('context-filter')
  const projectFilter = el('project-filter')
  const calendar = el('calendar-day')
  const views = {all:'Wszystkie sprawy', ...lists, today:'Dzisiaj', open:'Wszystkie otwarte', done:'Wykonane', cancelled:'Anulowane', trash:'Kosz'}
  for (const [value,name] of Object.entries(views)) view.add(new Option(name,value))
  let busy = false, linkedGoalId, returnTaskId, today = localDay()
  let goals = new Map(), byGoal = new Map()
  const forGoal = id => byGoal.get(id) || []
  const linkable = t => !t.trashed && !t.cancelled && isAction(t)

  function render(goalMap) {
    goals = goalMap
    byGoal = new Map()
    const {tasks} = getState()
    today = localDay()
    projects.render()
    weekly.render()
    search.render()
    const previousFilter = projectFilter.value
    projectFilter.replaceChildren(new Option(msg('Każdy projekt'),''),new Option(msg('Bez projektu'),'-'))
    for (const p of getState().projects) if (!p.closed && !p.trashed) projectFilter.add(new Option(p.title,'@'+p.id))
    projectFilter.value = previousFilter
    if (projectFilter.selectedIndex<0) projectFilter.value = ''
    const contexts = new Map()
    for (const task of tasks) {
      if (!task.trashed) {
        for (const name of task.contexts) contexts.set(normalize(name),name)
      }
      const goalId = projects.goalId(task)
      if (!goalId || !linkable(task)) continue
      if (!byGoal.has(goalId)) byGoal.set(goalId, [])
      byGoal.get(goalId).push(task)
    }
    const selected = context.value
    context.replaceChildren(new Option(msg('Każdy kontekst'),''),new Option(msg('Bez kontekstu'),'-'))
    el('known-contexts').replaceChildren()
    for (const name of new Set([msg('Telefon'),msg('Dom'),msg('Komputer'),msg('Poza domem'),...contexts.values()]))
      el('known-contexts').append(new Option(name,name))
    for (const name of [...contexts.values()].sort((a,b)=>a.localeCompare(b,locale)))
      context.add(new Option(name,'@'+normalize(name)))
    context.value = selected === '-' || contexts.has(selected.slice(1)) ? selected : ''
    for (const option of view.options) {
      const n = tasks.filter(task=>visibleIn(task,option.value,today)).length
      option.textContent = msg(views[option.value])+' ('+n+')'
      if (option.value === 'inbox') {
        el('open-tasks').textContent = option.textContent
        el('inbox-tab').textContent = n ? option.textContent : msg('Skrzynka')
      }
    }
    renderList()
    if (el('card').open) show(linkedGoalId)
  }

  function tick() {
    if (getState() && today !== localDay()) render(goals)
  }

  const planPositions = new Map()
  let planId
  function analysis(goal) {
    const panel = el('analysis-plan')
    panel.replaceChildren()
    if (!goal || goal.trashed || panel.hidden) return
    if (planId!==goal.id) planPositions.clear()
    planId = goal.id
    const tasks = forGoal(goal.id)
    const open = tasks.filter(isOpen)
    const last = tasks.filter(t=>t.completed).sort((a,b)=>b.completed.localeCompare(a.completed))[0]
    const related = getState().projects.filter(p=>!p.trashed && p.goalId===goal.id && !p.closed)
    const add = (title,items,label,click,empty)=>{
      const group = node('div','','plan-block')
      group.append(node('h3',title))
      if (!items.length) group.append(node('p',empty))
      const list = node('div','')
      group.append(list)
      if (!planPositions.has(title)) planPositions.set(title,{})
      pages(list,title,planPositions.get(title)).render(items,item=>{
        const button = node('button','','plan-entry')
        const body = node('span','')
        body.append(node('strong',item.title),node('small',label(item)))
        button.append(body,icon('arrow'))
        button.onclick = ()=>click(item)
        return button
      })
      panel.append(group)
    }
    const openTask = t=>form.open(t,projects.goalId(t))
    const info = t=>[projects.find(t.projectId)?.title,details(t,today)].filter(Boolean).join(' · ')
    add(msg('Otwarte działania'),open.filter(t=>t.list!=='waiting'),info,openTask,msg('Brak otwartych działań.'))
    add(msg('Czekam'),open.filter(t=>t.list==='waiting'),info,openTask,msg('Brak oczekiwań.'))
    add(msg('Ostatni wykonany krok'),last?[last]:[],t=>new Date(t.completed).toLocaleString(locale,
      {dateStyle:'medium',timeStyle:'short'}),openTask,msg('Nie ma jeszcze wykonanych kroków.'))
    if (related.length) add(msg('Aktywne projekty'),related,projects.status,p=>projects.open(p.id))
    const back = node('button',msg('Wróć do planu'),'secondary')
    back.onclick = showPlan
    panel.append(back)
  }

  function showPlan() {
    if (!el('analysis-plan').hidden) el('journal').querySelector('[data-panel=comments]').click()
    el('goal-tasks').scrollIntoView({block:'start'})
    el('new-goal-project').focus({preventScroll:true})
  }

  function show(id) {
    linkedGoalId = id
    const goal = goals.get(id)
    el('goal-tasks').hidden = !goal || !!goal.trashed
    if (el('goal-tasks').hidden) return
    projects.showForGoal(goal)
    analysis(goal)
    const linked = forGoal(id)
    const pending = arrange(getState().tasks.filter(t=>t.goalId===id && visibleIn(t,'inbox',today)),'inbox',today)
    const n = linked.filter(isOpen).length
    el('review-open').hidden = !n
    el('review-open').textContent = msg('Przejrzyj otwarte zadania (')+n+')'
    el('goal-task-count').textContent = linked.length
      ? msg('Wykonano ') + linked.filter(t=>t.completed).length + msg(' z ') + linked.length
      : pending.length ? msg('Skrzynka')+' ('+pending.length+')' : msg('Brak zadań')
    el('link-task').hidden = !getState().tasks.some(t=>linkable(t) && !t.projectId && t.goalId!==id)
    el('goal-inbox').hidden = !pending.length
    inboxPager.render(pending,task=>row(task,true),id)
    linkedPager.render(linked,task=>row(task,true),id)
  }

  async function saveOrder(filter,order,id,undo=false) {
    if (busy) return
    const before = getState().taskOrders[filter]
    busy = true
    try {
      const ok = await save(()=>{
        const taskOrders = {...getState().taskOrders}
        if (order) taskOrders[filter] = order
        else delete taskOrders[filter]
        return {taskOrders}
      })
      if (!ok) return
      if (filter===view.value && !el('zadania').hidden) {
        if (id) focusTask(id,'.handle')
        else view.focus({preventScroll:true})
      }
      if (undo) return feedback(msg('Przywrócono poprzednią kolejność.'))
      const message = id && order ? msg('Pozycja ')+(order.ids.indexOf(id)+1)+msg(' z ')+order.ids.length :
        msg('Przywrócono kolejność automatyczną.')
      feedback(message,()=>saveOrder(filter,before,id,true))
    } finally { busy = false }
  }

  function renderList() {
    if (!getState()) return
    const state = getState()
    const {tasks,taskOrders} = state
    const filter = view.value
    const day = filter==='today' ? today : ''
    const order = taskOrders[filter]?.day===day ? taskOrders[filter] : null
    const term = normalize(query.value.trim())
    const badDate = filter==='calendar' && !calendar.validity.valid
    const calendarError = el('calendar-error')
    calendarError.hidden = !badDate
    calendarError.textContent = badDate ? msg('Podaj poprawną datę z rokiem od 1 do 9999.') : ''
    calendar.setAttribute('aria-invalid',String(badDate))
    const matches = tasks.filter(task => {
      if (!visibleIn(task,filter,today)) return false
      if (filter === 'calendar' && !badDate && calendar.value && task.day !== calendar.value) return false
      if (filter==='next' && projectFilter.value && projectFilter.value!==(task.projectId ? '@'+task.projectId : '-')) return false
      if (filter === 'next' && context.value) {
        if (context.value === '-' ? task.contexts.length : !task.contexts.some(c=>'@'+normalize(c)===context.value)) return false
      }
      return !term || [task.title, task.note, task.waiting, ...task.contexts, projects.find(task.projectId)?.title || '', goals.get(projects.goalId(task))?.title || ''].some(v=>normalize(v).includes(term))
    })
    for (const button of filters) button.setAttribute('aria-pressed',String((button.dataset.tasks || button.dataset.view) === filter))
    const empty = !tasks.length && filter==='all'
    el('task-empty').hidden = !empty
    el('states').hidden = empty || !['all','open','done'].includes(filter)
    const hint = {
      inbox:order ? 'Otwórz sprawę i zdecyduj, co dalej.' : 'Otwórz sprawę i zdecyduj, co dalej. Najstarsze są na górze.',
      next:'Zadania, które możesz już wykonać. Stuknij ikonę kalendarza, aby zaplanować zadanie na dziś.',
      today:'Plan dnia, zaległości, terminy i sprawy do sprawdzenia. Widok zmienia się automatycznie.',
      done:'Zadania zakończone. Odznacz kwadrat, aby przywrócić zadanie.',
      calendar:'Zadania zaplanowane na konkretny dzień.',
      waiting:'Sprawy, w których czekasz na kogoś lub na coś.',
      open:'Otwarte zadania z list „Do zrobienia”, „Kalendarz” i „Czekam”.',
      all:'Wszystkie wpisy poza koszem, także te ze skrzynki.'
    }[filter]
    el('view-hint').hidden = !hint
    el('view-hint').textContent = hint ? msg(hint) : ''
    el('context-tools').hidden = filter!=='next'
    el('calendar-tools').hidden = filter!=='calendar'
    el('add-task-label').textContent = filter==='inbox' ? msg('Do skrzynki') : msg('Dodaj')
    el('task-search').hidden = !tasks.length
    el('move-tasks').hidden = !matches.some(movable)
    const narrowed = term || (filter==='next' && (context.value || projectFilter.value)) || (filter==='calendar' && calendar.value)
    el('clear-tasks').hidden = !narrowed
    el('task-count').hidden = !narrowed
    el('task-count').textContent = msg('Widoczne wpisy (') + matches.length + ')'
    el('tasks').hidden = !matches.length
    el('task-none').hidden = empty || !!matches.length
    el('task-none').textContent = term || (filter==='next' && (context.value || projectFilter.value)) ? msg('Brak wyników dla tych filtrów.') :
      ({today:msg('Na dziś nie ma zaplanowanych spraw. Sprawdź listę „Do zrobienia”.'), inbox:msg('Skrzynka jest pusta. Dodaj sprawę plusem na górnym pasku.'),
        calendar:msg('Brak zaplanowanych działań. Wybierz inny dzień lub dodaj zadanie.')})[filter] || msg('Brak wpisów w tym widoku.')
    const canOrder = matches.length>1 && !narrowed && !badDate
    el('task-order-tools').hidden = !matches.length || (!order && matches.length<2)
    el('task-order-hint').textContent = msg(narrowed || badDate ?
      'Wyczyść wyszukiwanie i filtry, aby zmienić kolejność.' : order ?
      'Kolejność ręczna w tym widoku.' : 'Przeciągnij uchwyt lub stuknij go, aby wybrać pozycję.')
    const reset = el('reset-task-order')
    reset.hidden = !order || !!narrowed || badDate
    reset.onclick = ()=>saveOrder(filter,null)
    let last = ''
    const key = JSON.stringify([filter,term,projectFilter.value,context.value,calendar.value])
    const sorted = orderedTasks(arrange(matches,filter,today),order)
    pager.render(sorted,(task,i)=>{
      const group = heading(task,filter,today)
      const item = row(task,false)
      if (canOrder) {
        const index = sorted.indexOf(task)
        const move = target=>{
          if (busy || getState()!==state || !item.isConnected || (day && day!==localDay())) {
            tick()
            renderList()
            feedback(msg('Wpis zmienił się. Sprawdź aktualną listę.'))
            return
          }
          const ids = sorted.map(t=>t.id)
          ids.splice(index,1)
          ids.splice(target,0,task.id)
          saveOrder(filter,{day,ids},task.id)
        }
        const title = task.title.length>140 ? task.title.slice(0,140)+'…' : task.title
        item.append(orderHandle(item,'Zmień pozycję zadania',title,index,sorted.length,()=>busy,move,renderList))
      }
      if (group && (!i || group!==last)) item.prepend(node('h3',group,'task-heading'))
      last = group
      return item
    },key)
  }
  function selectView(value) {
    view.value = value
    query.value = context.value = projectFilter.value = calendar.value = ''
    renderList()
  }
  for (const button of document.querySelectorAll('[data-tasks], [data-view]'))
    button.onclick = () => selectView(button.dataset.view || button.dataset.tasks)
  view.onchange = () => selectView(view.value)
  query.oninput = context.onchange = projectFilter.onchange = calendar.onchange = renderList
  el('clear-tasks').onclick = () => {
    selectView('next')
    context.focus({preventScroll:true})
  }
  function shiftDay(by) {
    const date = new Date((calendar.validity.valid && calendar.value || today)+'T12:00')
    date.setDate(date.getDate()+by)
    if (date.getFullYear()>0 && date.getFullYear()<=9999) calendar.value = localDay(date)
    renderList()
  }
  el('prev-day').onclick = () => shiftDay(-1)
  el('next-day').onclick = () => shiftDay(1)
  el('this-day').onclick = () => { calendar.value = today; renderList() }
  el('any-day').onclick = () => { calendar.value = ''; renderList() }

  function completionControl(task, linked, refocus) {
    if (!linkable(task)) return null
    const label = node('label','','task-check')
    label.title = task.completed ? msg('Cofnij wykonanie') : msg('Oznacz jako wykonane')
    const box = document.createElement('input')
    box.type = 'checkbox'
    box.checked = !!task.completed
    box.setAttribute('aria-label',msg('Wykonane — ') + task.title)
    box.onchange = async () => {
      const completed = box.checked ? new Date().toISOString() : null
      if (busy) { box.checked = !!task.completed; return }
      const next = {...task,completed}
      const ok = await change(task,next,linked==='project' ? el('project-error') : linked===true ? el('card-error') : el('error'))
      if (!ok) {
        box.checked = !!task.completed
        return
      }
      if (el('feedback').hidden) {
        const message = completed ? msg('Oznaczono jako wykonane.') : msg('Cofnięto wykonanie zadania.')
        // Po zmianie stanu wpis może zniknąć z wybranego widoku.
        if (!linked && !visibleIn(next,view.value,today)) {
          feedback(message,async ()=>{
            if (await change(next,{...task},el('error'))) {
              feedback(msg('Cofnięto zmianę stanu zadania.'))
              focusTask(task.id,'input')
            }
          })
        } else feedback(message)
      }
      refocus()
    }
    label.append(box)
    return label
  }

  function row(task, linked) {
    const item = node('li','')
    item.dataset.task = task.id
    const label = completionControl(task,linked,()=>focusTask(task.id,'input'))
    const body = node('div','')
    const edit = node('button',task.title,'task-edit')
    edit.append(icon('pen'))
    edit.setAttribute('aria-label',msg('Edytuj zadanie „') + task.title + '”')
    edit.onclick = () => form.open(task,projects.goalId(task))
    if (task.list==='inbox' && !task.trashed) edit.setAttribute('aria-label',msg('Uporządkuj „')+task.title+'”')
    if (task.trashed) edit.setAttribute('aria-label',msg('Otwórz wpis w koszu „')+task.title+'”')
    body.append(edit)
    if (task.note) body.append(node('p',task.note,'task-note'))
    const project = projects.find(task.projectId)
    if (project && linked!=='project' && linked!==true) {
      const link = node('button',project.title,'task-target task-project-link')
      link.dataset.project = project.id
      link.setAttribute('aria-label',msg('Otwórz projekt „')+project.title+'”')
      link.prepend(icon('folder'))
      link.onclick = () => projects.open(project.id)
      body.append(link)
    }
    const goal = goals.get(projects.goalId(task))
    if (linked===true && project) body.append(node('p',project.title,'task-info'))
    if (!linked && goal) {
      const link = node('button',goalLabel(goal),'task-target')
      link.prepend(icon('target'))
      link.setAttribute('aria-label',msg('Otwórz cel „') + goalLabel(goal) + '”')
      link.onclick = () => {
        returnTaskId = task.id
        openCard(goal,false)
      }
      body.append(link)
    }
    const info = node('p',details(task,today,linked ? '' : view.value),'task-info')
    if (todayGroup(task,today)===0) info.classList.add('late')
    if (info.textContent) body.append(info)
    if (label) item.append(label)
    else body.classList.add('no-check')
    item.append(body)
    if (!linked && view.value==='next' && task.list==='next' && isOpen(task)) {
      const plan = node('button','','plan-today')
      plan.title = msg('Zaplanuj na dziś')
      plan.setAttribute('aria-label',plan.title+' — '+task.title)
      plan.append(icon('calendar'))
      plan.onclick = async ()=>{
        const scheduled = {...task,...taskPlan('today')}
        if (!await change(task,scheduled,el('error'))) return
        feedback(msg('Zaplanowano na dziś.'),async ()=>{
          if (await change(scheduled,{...task},el('error'))) {
            feedback(msg('Przywrócono na listę „Do zrobienia”.'))
            focusTask(task.id,'.plan-today')
          }
        })
        focusTask(task.id)
      }
      item.append(plan)
    }
    return item
  }

  function focusTask(id, selector = '.task-edit') {
    const inProject = el('project-card').open && (!el('card').open || document.activeElement.closest('dialog')===el('project-card'))
    const linked = el('card').open && !inProject
    if (linked && !el('analysis-plan').hidden) {
      el('card').querySelector('[data-panel=analysis]').focus({preventScroll:true})
      return
    }
    const inReview = !el('przeglad').hidden && !linked && !inProject
    if (linked) {
      inboxPager.reveal(id)
      linkedPager.reveal(id)
    }
    else if (inProject) projects.revealTask(id)
    else if (!inReview) pager.reveal(id)
    const list = el(linked ? 'goal-tasks' : inProject ? 'project-tasks' : inReview ? 'review-content' : 'tasks')
    const item = Array.from(list.querySelectorAll('[data-task]')).find(row=>row.dataset.task===id && row.getClientRects().length)
    const fallback = linked ? el('new-goal-task') : inProject ? el('exit-project') : inReview ? el('review-add') : el('add-task')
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
      error.textContent = msg('Zadanie zmieniono w innej karcie. Sprawdź bieżący wpis przed ponowną edycją.')
      return false
    }
    if (next?.projectId && (!projects.find(next.projectId) || projects.find(next.projectId).trashed || (projects.find(next.projectId).closed && isOpen(next)))) {
      error.hidden = false
      error.textContent = msg('Wznów projekt przed przywróceniem zadania lub wybierz aktywny projekt.')
      return false
    }
    if (next?.goalId && next.goalId !== (previous && projects.goalId(previous)) &&
        (!goals.has(next.goalId) || goals.get(next.goalId).trashed)) {
      error.textContent = msg('Cel jest niedostępny. Wybierz inny cel.')
      return false
    }
    if (next) next.modified = new Date().toISOString()
    const updated = [...tasks]
    if (!previous) updated.unshift(next)
    else if (!next) updated.splice(index,1)
    else updated[index] = next
    busy = true
    try {
      const ok = await save(() => next ? {tasks:updated} :
        {tasks:updated,...detachNotebook(getState(),'taskId',previous.id),recovery:forget(getState(),'task',previous.id)})
      if (error !== el('error')) error.textContent = ok ? '' : el('error').textContent
      if (ok && previous && isOpen(previous) && next?.completed && next.projectId &&
          !el('card').open && !el('project-card').open) {
        const project = projects.find(next.projectId)
        if (project && projects.status(project)===msg('Brak kroku')) {
          feedback(msg('Ostatni krok wykonany.'),()=>{
            el('feedback').hidden = true
            projects.open(project.id)
          },msg('Otwórz projekt'))
        }
      }
      return ok
    } finally { busy = false }
  }

  const moving = setupTaskMove(getState,save,pager.current,()=>busy)
  const form = setupTaskForm({
    notebook, getGoals:()=>goals, getState, getProjects:()=>projects, goalLabel, saveTask:change, isBusy:()=>busy, onSaved
  })
  const projects = setupProjects({getState,save,form,row,openCard,showPlan})
  const search = setupSearch({getState,notebook,projects,openCard,openTask:t=>form.open(t,projects.goalId(t))})
  const weekly = setupWeekly({getState,save,form,projects,row,openCard})
  el('add-task').onclick = el('first-task').onclick = () => {
    if (view.value==='calendar' && !calendar.validity.valid) {
      renderList()
      calendar.focus()
      return
    }
    if (view.value==='inbox') return form.open(null,null,'inbox','',true)
    const initial = ['next','calendar','waiting','someday','reference'].includes(view.value) ? view.value :
      view.value==='today' ? 'calendar' : 'inbox'
    const projectId = view.value==='next' ? projectFilter.value.slice(1) : ''
    form.open(null,projects.find(projectId)?.goalId,initial,initial==='calendar' ? calendar.value || today : '',false,projectId)
  }
  el('new-goal-task').onclick = () => form.open(null,linkedGoalId)
  function onSaved(next, previous, capture) {
    if (capture) {
      feedback(msg('Dodano do skrzynki.'))
      return
    }
    const message = !next ? msg('Usunięto trwale.') : next.trashed ? msg('Przeniesiono do kosza.') :
      next.completed ? msg('Zapisano jako wykonane.') : next.cancelled ? msg('Zadanie anulowane.') :
      next.list==='inbox' ? msg('Dodano do skrzynki.') :
      next.day===today ? msg('Zaplanowano na dziś.') : msg('Zapisano na liście „')+msg(lists[next.list])+'”.'
    if (el('feedback').hidden) {
      const moved = previous && next && isOpen(next) && !el('zadania').hidden &&
        !el('card').open && !el('project-card').open && !visibleIn(next,view.value,today)
      if (moved) {
        const target = next.day===today ? 'today' : next.list
        feedback(message,()=>{
          clearFeedback()
          selectView(target)
          focusTask(next.id)
        },msg('Pokaż zadanie'))
      } else feedback(message)
    }
    if (!el('szukaj').hidden && !el('card').open && !el('project-card').open) return
    if (!el('card').open && !el('project-card').open && el('przeglad').hidden) {
      if (!previous) {
        const destination = next.completed ? 'done' : visibleIn(next,view.value,today) ? view.value : next.list
        if (destination==='calendar' && calendar.value===next.day) {
          query.value = ''
          renderList()
        } else selectView(destination)
      }
    }
    focusTask((next || previous).id)
  }

  let candidates
  el('link-task').onclick = () => {
    candidates = getState().tasks.filter(task=>linkable(task) && !task.projectId && task.goalId!==linkedGoalId)
    choice.replaceChildren(new Option(msg('Wybierz zadanie'),''))
    for (const task of candidates) {
      choice.add(new Option((task.completed ? msg('Wykonane · ') : '') + task.title,task.id))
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
      ? (task ? msg('„') + task.title + '”. ' : '') +
        (old ? msg('Zadanie zostanie odpięte od celu „') + old.title + '”. ' : '') +
        msg('Cel po przypięciu — ') + goal.title
      : msg('Cel jest niedostępny. Zamknij okno i sprawdź listę celów.')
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
      feedback(msg('Przypięto zadanie do celu.'))
      focusTask(task.id)
    }
  }
  return {render, show, analysis, dirty:()=>form.dirty() || moving(), forGoal, resume, tick, selectView, completionControl}
}
