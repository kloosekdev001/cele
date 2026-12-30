import { detachNotebook } from './store.js'
import { feedback } from './feedback.js'
import { msg } from './i18n.js'
import { pages } from './pages.js'
import { forget, remember, recoveryPlan } from './relations.js'
import { isOpen, taskDefaults } from './planner.js'
import { icon } from './icon.js'

const el = id => document.getElementById(id)
const node = (tag,text,style) => {
  const part = document.createElement(tag)
  part.textContent = text
  if (style) part.className = style
  return part
}

export function projectStatus(project,tasks) {
  if (project.trashed) return msg('W koszu')
  if (project.closed) return msg('Zamknięty')
  const open = tasks.filter(isOpen)
  if (!open.length) return msg('Brak kroku')
  return open.every(t=>t.list==='waiting') ? msg('Czekam') : msg('W toku')
}

export function setupProjects({getState,save,form,row,openCard,showPlan}) {
  const pager = pages(el('project-list'),'Projekty')
  const goalProjects = pages(el('linked-projects'),'Projekty celu')
  const steps = pages(el('project-tasks'),'Zadania projektu')
  const card = el('project-card')
  const confirm = el('project-close')
  const method = el('close-method')
  let selected, closing, filter = 'active', busy = false
  let groups = new Map(), projects = new Map()
  const members = id => groups.get(id) || []
  const status = p => projectStatus(p,members(p.id))
  const find = id => projects.get(id)
  const goalId = task => task.projectId ? find(task.projectId)?.goalId : task.goalId
  const getSelected = () => find(selected)

  function button(project) {
    const link = node('button','','paper project-row')
    link.dataset.project = project.id
    const copy = document.createElement('span')
    const state = status(project)
    if (state===msg('Brak kroku')) link.dataset.status = 'missing'
    const tasks = members(project.id)
    copy.append(node('strong',project.title),node('span',state,'project-badge'))
    if (tasks.length) copy.append(node('small',msg('Otwarte działania i oczekiwania (')+tasks.filter(isOpen).length+')'))
    link.append(copy,icon('arrow'))
    link.onclick = () => open(project.id)
    return link
  }

  function render() {
    const data = getState()
    if (!data) return
    projects = new Map(data.projects.map(p=>[p.id,p]))
    groups = new Map()
    for (const task of data.tasks) {
      if (!task.projectId || task.trashed) continue
      if (!groups.has(task.projectId)) groups.set(task.projectId,[])
      groups.get(task.projectId).push(task)
    }
    const active = data.projects.filter(p=>!p.closed && !p.trashed)
    const visible = filter==='trash' ? data.projects.filter(p=>p.trashed) :
      filter==='closed' ? data.projects.filter(p=>p.closed && !p.trashed) :
      filter==='missing' ? active.filter(p=>status(p)===msg('Brak kroku')) : active
    el('open-projects').textContent = msg('Projekty (')+active.length+')'
    el('project-count').textContent = msg('Widoczne projekty (')+visible.length+')'
    pager.render(visible,button,filter)
    el('project-empty').hidden = !!visible.length
    el('project-empty').textContent = filter==='active' ? msg('Zacznij od wyniku, np. „Mam zaplanowany wyjazd w Bieszczady”.') :
      filter==='trash' ? msg('Kosz projektów jest pusty.') : filter==='closed' ? msg('Nie masz zamkniętych projektów.') : msg('Nie ma projektów bez kroku.')
    for (const tab of document.querySelectorAll('[data-projects]'))
      tab.setAttribute('aria-pressed',String(tab.dataset.projects===filter))
    if (card.open) renderCard()
  }
  for (const tab of document.querySelectorAll('[data-projects]')) tab.onclick = () => {
    filter = tab.dataset.projects
    render()
  }

  function renderCard() {
    const p = getSelected()
    if (!p) { confirm.close(); card.close(); return }
    const tasks = members(selected)
    const state = status(p)
    el('project-title').textContent = p.title
    el('project-state').textContent = state
    el('project-state').classList.toggle('missing',state===msg('Brak kroku'))
    el('project-note').textContent = p.note
    const goal = getState().goals.find(g=>g.id===p.goalId)
    const link = el('project-goal')
    link.hidden = !goal || !!p.trashed
    if (goal) {
      link.replaceChildren(icon('target'),(goal.trashed ? msg('Cel w koszu · ') : msg('Cel · '))+goal.title)
      link.onclick = () => {
        if (el('card').open && el('card').dataset.goal===goal.id) return card.close()
        if (el('card').open) el('card').close()
        openCard(goal,false)
      }
    }
    el('project-trash-actions').hidden = !p.trashed
    el('project-edit-actions').hidden = el('project-manage').hidden = !!p.trashed
    el('unlink-project').hidden = !goal
    if (p.trashed) {
      const plan = recoveryPlan(getState(),'project',p)
      el('project-actions').hidden = true
      steps.render([],null,selected)
      el('project-advice').textContent = msg('Zadania do ponownego połączenia (')+plan.restored+'). '+plan.message
      return
    }
    el('project-actions').hidden = !!p.closed
    el('finish-project').textContent = p.closed ? msg('Wznów projekt') : msg('Zamknij projekt')
    el('project-advice').textContent = state===msg('Brak kroku') ?
      msg('Dodaj kolejny krok lub oczekiwanie. Jeśli wynik jest osiągnięty, zamknij projekt.') :
      state===msg('Czekam') ? msg('Pozostały tylko oczekiwania.') : ''
    const section = t=>!isOpen(t) ? msg('Zakończone i anulowane') : t.list==='waiting' ? msg('Czekam') : msg('Działania')
    const ordered = [...tasks.filter(t=>isOpen(t) && t.list!=='waiting'),
      ...tasks.filter(t=>isOpen(t) && t.list==='waiting'),...tasks.filter(t=>!isOpen(t))]
    let last
    steps.render(ordered,(t,i)=>{
      const item = row(t,'project')
      const title = section(t)
      if (!i || last!==title) item.prepend(node('h3',title,'task-heading'))
      last = title
      return item
    },selected)
  }
  function open(id) {
    if (!find(id)) return
    if (card.open && el('card').open) el('card').close()
    selected = id
    if (!el('projekty').hidden) pager.reveal(id)
    el('project-error').textContent = ''
    renderCard()
    if (!card.open) card.showModal()
    card.scrollTop = 0
  }
  el('exit-project').onclick = () => card.close()
  card.onclose = () => {
    if (card.open) return
    steps.render([],null)
    const root = el('card').open ? el('card') : document.querySelector('main section:not([hidden])')
    const target = Array.from(root.querySelectorAll('[data-project]')).find(btn=>btn.dataset.project===selected)
    if (target && document.activeElement===document.body) target.focus({preventScroll:true})
  }
  el('new-project').onclick = () => form.project()
  el('edit-project').onclick = () => form.project(getSelected())
  el('project-add').onclick = () => form.open(null,getSelected().goalId,'next','',false,selected)
  el('project-wait').onclick = () => form.open(null,getSelected().goalId,'waiting','',false,selected)

  async function write(patch,error) {
    if (busy) return false
    busy = true
    try {
      const ok = await save(()=>patch)
      error.textContent = ok ? '' : el('error').textContent
      return ok
    } finally {busy = false}
  }
  // Projekt, ewentualny pierwszy krok i usunięcie ze skrzynki są jedną zmianą.
  async function store(previous,inbox,fields,first) {
    const data = getState()
    const error = el('task-error')
    if ((previous && JSON.stringify(previous)!==JSON.stringify(find(previous.id))) ||
        (inbox && JSON.stringify(inbox)!==JSON.stringify(data.tasks.find(t=>t.id===inbox.id)))) {
      error.textContent = msg('Dane uległy zmianie. Sprawdź aktualny wpis przed ponowną edycją.')
      return false
    }
    if (fields.goalId && fields.goalId!==(previous || inbox)?.goalId &&
        !data.goals.some(g=>g.id===fields.goalId && !g.trashed)) {
      error.textContent = msg('Cel jest niedostępny. Wybierz inny cel.')
      return false
    }
    const now = new Date().toISOString()
    const p = {...(previous || {id:crypto.randomUUID(),created:now,closed:null,trashed:null}),...fields,modified:now}
    const patch = {projects:previous ? data.projects.map(item=>item.id===p.id ? p : item) : [p,...data.projects]}
    if (inbox) {
      patch.recovery = forget(data,'task',inbox.id)
      Object.assign(patch,detachNotebook(data,'taskId',inbox.id))
    }
    if (inbox || first) {
      patch.tasks = data.tasks.filter(t=>t.id!==inbox?.id)
      if (first) patch.tasks.unshift({...taskDefaults,id:crypto.randomUUID(),created:now,modified:now,
        completed:null,goalId:null,projectId:p.id,note:'',...first})
    }
    if (!await write(patch,error)) return false
    if (!previous && !inbox) {
      filter = 'active'
      render()
    }
    return p
  }

  const picker = el('project-picker')
  const choice = el('project-choice')
  let destination, candidates
  const canLink = (p,id) => !p.trashed && p.goalId!==id
  function showForGoal(goal) {
    const list = getState().projects
    const linked = list.filter(p=>!p.trashed && p.goalId===goal.id)
    goalProjects.render(linked,button,goal.id)
    el('link-project').hidden = !list.some(p=>canLink(p,goal.id))
    el('new-goal-project').onclick = () => form.project(null,goal.id)
    el('link-project').onclick = () => {
      destination = goal
      candidates = list.filter(p=>canLink(p,goal.id))
      choice.replaceChildren(new Option(msg('Wybierz projekt'),''))
      for (const p of candidates) choice.add(new Option((p.closed ? msg('Zamknięty · ') : '')+p.title,p.id))
      el('project-link-error').textContent = ''
      preview()
      picker.showModal()
    }
  }
  function preview() {
    const p = candidates.find(p=>p.id===choice.value)
    const previous = getState().goals.find(g=>g.id===p?.goalId)
    el('save-project-link').disabled = !p
    el('project-link-preview').textContent = (previous ? msg('Projekt zostanie odpięty od celu „')+previous.title+'”. ' : '')+
      msg('Projekt i jego zadania zostaną przypisane do celu „')+destination.title+'”.'
  }
  choice.onchange = preview
  el('cancel-project-link').onclick = () => picker.close()
  el('project-link-form').onsubmit = async event => {
    event.preventDefault()
    const p = candidates.find(p=>p.id===choice.value)
    if (!p || busy) return
    const data = getState()
    const error = el('project-link-error')
    if (find(p.id)!==p || !data.goals.some(g=>g.id===destination.id && !g.trashed)) {
      error.textContent = msg('Dane uległy zmianie. Otwórz ponownie wybór projektu.')
      return
    }
    const projects = data.projects.map(item=>item===p ? {...p,goalId:destination.id,modified:new Date().toISOString()} : item)
    if (!await write({projects},error)) return
    picker.close()
    feedback(msg('Przypięto projekt do celu.'))
    goalProjects.reveal(p.id)
    const linked = Array.from(el('linked-projects').children).find(btn=>btn.dataset.project===p.id)
    linked?.focus()
  }

  const decision = el('project-decision')
  function ask(action) {
    const project = getSelected()
    const labels = {
      unlink:[msg('Odpiąć projekt od celu?'), msg('Projekt i jego zadania pozostaną na listach bez celu.'), msg('Odepnij')],
      trash:[msg('Przenieść projekt do kosza?'), msg('Zadania pozostaną na swoich listach. Przywrócenie projektu połączy je ponownie, jeśli nadal będą wolne.'), msg('Do kosza')],
      erase:[msg('Usunąć projekt na zawsze?'), msg('Usuniesz także jego notatkę. Zadania pozostaną na listach. Tej operacji nie można cofnąć.'), msg('Usuń trwale')]
    }
    const [title,description,label] = labels[action]
    el('decision-title').textContent = title
    el('decision-info').textContent = msg('„')+project.title+'”. '+description
    el('decision-accept').textContent = label
    el('decision-error').textContent = ''
    el('decision-accept').onclick = () => changeLinks(action,project)
    decision.showModal()
  }
  async function changeLinks(action,project) {
    if (busy) return
    const data = getState()
    const error = decision.open ? el('decision-error') : el('project-error')
    if (getSelected()!==project) {
      error.textContent = msg('Projekt uległ zmianie. Sprawdź bieżący stan.')
      return
    }
    const modified = new Date().toISOString()
    const patch = {}
    const replace = changes=>data.projects.map(p=>p===project ? {...p,...changes,modified} : p)
    let message
    if (action==='trash') {
      patch.projects = replace({trashed:modified})
      patch.recovery = [...data.recovery,...remember(data,'project',project.id)]
      patch.tasks = data.tasks.map(t=>t.projectId===project.id ? {...t,projectId:null,modified} : t)
      message = msg('Przeniesiono projekt do kosza.')
    } else if (action==='restore') {
      const plan = recoveryPlan(data,'project',project)
      Object.assign(patch,plan.patch)
      patch.projects = replace({trashed:null})
      message = msg('Przywrócono projekt. ')+plan.message
    } else if (action==='erase') {
      patch.projects = data.projects.filter(p=>p!==project)
      patch.recovery = forget(data,'project',project.id)
      message = msg('Usunięto projekt.')
    } else {
      patch.projects = replace({goalId:null})
      message = msg('Odpięto projekt od celu.')
    }
    if (!await write(patch,error)) return
    decision.close()
    card.close()
    if (el('card').open) {
      el('goal-link-note').textContent = message
      showPlan()
    } else feedback(message)
  }
  el('decision-cancel').onclick = () => decision.close()
  el('unlink-project').onclick = () => ask('unlink')
  el('trash-project').onclick = () => ask('trash')
  el('erase-project').onclick = () => ask('erase')
  el('recover-project').onclick = () => changeLinks('restore',getSelected())
  decision.oncancel = picker.oncancel = event => { if (busy) event.preventDefault() }

  function explain() {
    const needed = closing.open.length>0
    el('close-choices').hidden = !needed
    el('confirm-project').disabled = needed && !method.value
    el('close-summary').textContent = msg('„')+closing.project.title+msg('”. Otwarte działania i oczekiwania (')+closing.open.length+').'
    el('close-explanation').textContent = ({
      detach:msg('Zadania pozostaną na listach i zachowają cel projektu.'),
      done:msg('Wszystkie otwarte działania i oczekiwania zostaną oznaczone jako wykonane.'),
      cancel:msg('Otwarte zadania trafią na listę „Anulowane”.')
    })[method.value] || msg('Zamknięcie projektu nie zmieni stanu celu.')
  }
  method.onchange = explain
  el('finish-project').onclick = async () => {
    if (busy) return
    const project = getSelected()
    if (project.closed) {
      const projects = getState().projects.map(p=>p.id===selected ? {...p,closed:null,modified:new Date().toISOString()} : p)
      if (await write({projects},el('project-error'))) {
        filter='active'
        render()
        feedback(msg('Wznowiono projekt.'))
      }
      return
    }
    closing = {project,open:members(selected).filter(isOpen)}
    el('close-error').textContent = ''
    method.value = ''
    explain()
    confirm.showModal()
  }
  el('keep-project').onclick = () => confirm.close()
  confirm.oncancel = event => { if (busy) event.preventDefault() }
  el('confirm-project').onclick = async () => {
    if (busy || (closing.open.length && !method.value)) return
    const data = getState()
    if (closing.project!==getSelected() || closing.open.some(t=>!data.tasks.includes(t))) {
      el('close-error').textContent = msg('Projekt uległ zmianie. Wróć i sprawdź stan zadań.')
      return
    }
    const now = new Date().toISOString()
    const projects = data.projects.map(p=>p.id===selected ? {...p,closed:now,modified:now} : p)
    const tasks = data.tasks.map(t=>{
      if (t.projectId!==selected || !isOpen(t)) return t
      const changes = method.value==='done' ? {completed:now} : method.value==='cancel' ? {cancelled:now} :
        {projectId:null,goalId:closing.project.goalId}
      return {...t,...changes,modified:now}
    })
    if (await write({projects,tasks},el('close-error'))) {
      confirm.close()
      card.close()
      feedback(msg('Zamknięto projekt.'))
    }
  }
  return {render,button,open,find,status,goalId,store,showForGoal,revealTask:steps.reveal,busy:()=>busy}
}
