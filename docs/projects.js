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
  if (project.closed) return 'Zamknięty'
  const open = tasks.filter(isOpen)
  if (!open.length) return 'Brak kroku'
  return open.every(t=>t.list==='waiting') ? 'Czekam' : 'W toku'
}

export function setupProjects({getState,save,form,row,feedback}) {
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
    if (state==='Brak kroku') link.dataset.status = 'missing'
    const tasks = members(project.id)
    copy.append(node('strong',project.title),node('span',state,'project-badge'))
    if (tasks.length) copy.append(node('small','Otwarte działania i oczekiwania ('+tasks.filter(isOpen).length+')'))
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
    const active = data.projects.filter(p=>!p.closed)
    const visible = filter==='closed' ? data.projects.filter(p=>p.closed) :
      filter==='missing' ? active.filter(p=>status(p)==='Brak kroku') : active
    el('open-projects').textContent = 'Projekty ('+active.length+')'
    el('project-count').textContent = 'Widoczne projekty ('+visible.length+')'
    el('project-list').replaceChildren(...visible.map(button))
    el('project-empty').hidden = !!visible.length
    el('project-empty').textContent = filter==='active' ? 'Zacznij od wyniku, np. „Mam zaplanowany wyjazd w Bieszczady”.' :
      filter==='closed' ? 'Nie masz zamkniętych projektów.' : 'Nie ma projektów bez kroku.'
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
    el('project-state').classList.toggle('missing',state==='Brak kroku')
    el('project-note').textContent = p.note
    const goal = getState().goals.find(g=>g.id===p.goalId)
    el('project-goal').textContent = goal ? (goal.trashed ? 'Cel w koszu · ' : 'Cel · ')+goal.title : ''
    el('project-actions').hidden = !!p.closed
    el('finish-project').textContent = p.closed ? 'Wznów projekt' : 'Zamknij projekt'
    el('project-advice').textContent = state==='Brak kroku' ?
      'Dodaj kolejny krok lub oczekiwanie. Jeśli wynik jest osiągnięty, zamknij projekt.' :
      state==='Czekam' ? 'Pozostały tylko oczekiwania.' : ''
    const content = document.createDocumentFragment()
    for (const [label,items] of [
      ['Działania',tasks.filter(t=>isOpen(t) && t.list!=='waiting')],
      ['Czekam',tasks.filter(t=>isOpen(t) && t.list==='waiting')],
      ['Zakończone i anulowane',tasks.filter(t=>!isOpen(t))]
    ]) {
      items.forEach((t,index)=>{
        const item = row(t,'project')
        if (!index) item.prepend(node('h3',label,'task-heading'))
        content.append(item)
      })
    }
    el('project-tasks').replaceChildren(content)
  }
  function open(id) {
    if (!find(id)) return
    selected = id
    el('project-error').textContent = ''
    renderCard()
    card.showModal()
    card.scrollTop = 0
  }
  el('exit-project').onclick = () => card.close()
  card.onclose = () => {
    if (card.open) return
    el('project-tasks').replaceChildren()
    const root = document.querySelector('main section:not([hidden])')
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
      error.textContent = 'Dane uległy zmianie. Sprawdź aktualny wpis przed ponowną edycją.'
      return false
    }
    if (fields.goalId && fields.goalId!==(previous || inbox)?.goalId &&
        !data.goals.some(g=>g.id===fields.goalId && !g.trashed)) {
      error.textContent = 'Cel jest niedostępny. Wybierz inny cel.'
      return false
    }
    const now = new Date().toISOString()
    const p = {...(previous || {id:crypto.randomUUID(),created:now,closed:null}),...fields,modified:now}
    const patch = {projects:previous ? data.projects.map(item=>item.id===p.id ? p : item) : [p,...data.projects]}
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

  function explain() {
    const needed = closing.open.length>0
    el('close-choices').hidden = !needed
    el('confirm-project').disabled = needed && !method.value
    el('close-summary').textContent = '„'+closing.project.title+'”. Otwarte działania i oczekiwania ('+closing.open.length+').'
    el('close-explanation').textContent = ({
      detach:'Zadania pozostaną na listach i zachowają cel projektu.',
      done:'Wszystkie otwarte działania i oczekiwania zostaną oznaczone jako wykonane.',
      cancel:'Otwarte zadania trafią na listę „Anulowane”.'
    })[method.value] || 'Zamknięcie projektu nie zmieni stanu celu.'
  }
  method.onchange = explain
  el('finish-project').onclick = async () => {
    if (busy) return
    const project = getSelected()
    if (project.closed) {
      const projects = getState().projects.map(p=>p.id===selected ? {...p,closed:null,modified:new Date().toISOString()} : p)
      if (await write({projects},el('project-error'))) { filter='active'; render() }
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
      el('close-error').textContent = 'Projekt uległ zmianie. Wróć i sprawdź stan zadań.'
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
      feedback('Zamknięto projekt.')
    }
  }
  return {render,button,open,find,status,goalId,store,busy:()=>busy}
}
