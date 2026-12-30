import { msg, locale } from './i18n.js'
import { pages } from './pages.js'
import { remember, recoveryPlan, forget } from './relations.js'
import { icon } from './icon.js'
import { recordChange, setupJournal } from './journal.js'
import { setupReading } from './reading.js'
import { setupTasks } from './tasks.js'
import { statuses } from './store.js'

const el = id => document.getElementById(id)
const group = el('group')
const query = el('query')
const list = el('goals')
const card = el('card')
const editor = el('editor')
const form = el('goal-form')
const date = value => new Date(value).toLocaleDateString(locale, {dateStyle:'long'})
const normalize = value => value.trim().normalize().toLocaleLowerCase(locale)
const groups = {...statuses, all:'Wszystkie', trash:'Kosz'}
const category = goal => goal.trashed ? 'trash' : goal.status
const canMove = () => group.value === 'active' && !query.value.trim()
const text = (tag, value) => {
  const node = document.createElement(tag)
  node.textContent = value
  return node
}

export function setupGoals(getState, save) {
  const pager = pages(list,'Marzenia i cele')
  const position = el('move-position')
  let selected, editing, timer, busy = false
  let ranks = new Map()
  const reading = setupReading(getState, save, openCard)
  const tasks = setupTasks(getState, save, openCard, feedback)
  const journal = setupJournal(async (previous, comments) => {
    const next = {...previous, comments, modified:new Date().toISOString()}
    if (await change(previous,next)) {
      selected = next
      return next
    }
  },tasks.analysis)
  el('review-open').onclick = () => {
    const tab = card.querySelector('[data-panel=analysis]')
    tab.click()
    tab.focus({preventScroll:true})
  }
  const at = id => getState().goals.find(goal => goal.id === id)
  const buttons = document.querySelectorAll('[data-add]')
  for (const [value,name] of Object.entries(groups)) group.add(new Option(name,value))
  group.onchange = () => {
    query.value = ''
    renderList()
  }
  query.oninput = renderList
  el('clear').onclick = () => {
    query.value = ''
    renderList()
    query.focus()
  }

  function render() {
    const { goals, order } = getState()
    ranks = new Map(order.map((id, i) => [id, i+1]))
    const counts = {active:0, idea:0, later:0, done:0, trash:0}
    const byId = new Map()
    for (const goal of goals) {
      counts[category(goal)]++
      byId.set(goal.id, goal)
    }
    counts.all = goals.length - counts.trash
    for (const option of group.options) {
      option.textContent = msg(groups[option.value]) + ' (' + counts[option.value] + ')'
    }
    el('open-list').textContent = msg('Moja lista (') + order.length + ')'
    el('quick-read').hidden = !order.length
    reading.render(byId)
    tasks.render(byId)
    renderList()
  }

  function renderList() {
    const {goals, order} = getState()
    const term = normalize(query.value)
    const filter = group.value
    const rows = goals.filter(goal =>
      (filter === 'all' ? !goal.trashed : category(goal) === filter) &&
      (!term || [goal.title, goal.description, goal.criterion, ...goal.comments.map(c => c.text)].some(v => normalize(v).includes(term))))
    const sortKey = filter === 'trash' ? 'trashed' : filter === 'all' ? 'modified' : 'statusAt'
    rows.sort((a,b) => filter === 'active' ? ranks.get(a.id) - ranks.get(b.id) :
      b[sortKey].localeCompare(a[sortKey]))
    el('tools').hidden = !goals.length
    el('add').hidden = !goals.length
    el('empty').hidden = !!goals.length
    list.hidden = !rows.length
    el('nothing').hidden = !goals.length || !!rows.length
    el('nothing').textContent = term ? msg('Brak wyników na tej liście.') :
      filter === 'trash' ? msg('Kosz jest pusty.') : msg('Na tej liście nie ma jeszcze wpisów.')
    el('clear').hidden = !query.value
    el('search-hint').hidden = !term || filter !== 'active'
    el('read-list').hidden = !order.length || filter !== 'active' || !!term
    pager.render(rows, goal=>{
      const row = el('row').content.firstElementChild.cloneNode(true)
      row.dataset.id = goal.id
      const rank = ranks.get(goal.id)
      row.querySelector('.rank').append(rank ?? icon(({idea:'star',later:'clock',done:'check',trash:'bin'})[category(goal)]))
      row.querySelector('.row-copy span').textContent = goal.title
      const sub = []
      if (filter === 'all') sub.push(msg(statuses[goal.status]))
      if (goal.trashed) sub.push(msg('W koszu od ') + date(goal.trashed))
      else if (goal.status === 'done') sub.push(msg('Osiągnięto ') + date(goal.statusAt))
      else if (goal.target) sub.push(msg('Cel na ') + date(goal.target + 'T12:00'))
      if (goal.comments.length) sub.push(msg('Komentarze (') + goal.comments.length + ')')
      const linked = tasks.forGoal(goal.id)
      if (linked.length) sub.push(msg('Zadania do zrobienia (') + linked.filter(t=>!t.completed).length + ')')
      row.querySelector('small').textContent = sub.join(' · ')
      const handle = row.querySelector('.handle')
      handle.hidden = !canMove() || rows.length < 2
      handle.setAttribute('aria-label',msg('Przenieś cel ') + rank)
      handle.onclick = () => openCard(goal,true)
      handle.onpointerdown = event => drag(event, row, goal)
      const actions = row.querySelector('.actions')
      actions.setAttribute('aria-label',msg('Opcje wpisu „') + goal.title + '”')
      actions.onclick = () => openCard(goal,true)
      row.querySelector('.title-button').onclick = () => openCard(goal,false)
      return row
    },filter+'/'+term)
  }

  function focusRow(id, selector = '.title-button') {
    if (el('marzenia').hidden) return
    pager.reveal(id)
    const row = Array.from(list.children).find(node => node.dataset.id === id)
    if (row) row.querySelector(selector).focus()
    else (el('tools').hidden ? el('empty').querySelector('button') : group).focus()
  }

  function feedback(message, undo, label = msg('Cofnij')) {
    clearTimeout(timer)
    const bar = el('feedback')
    bar.firstElementChild.textContent = message
    el('undo').textContent = label
    el('undo').hidden = !undo
    el('undo').onclick = undo || null
    bar.hidden = false
    timer = setTimeout(() => { bar.hidden = true }, undo ? 9000 : 3200)
  }

  // Zmiana wpisu i jego miejsca na liście to jedna operacja.
  async function change(previous, next, destination) {
    if (busy) return false
    const error = editor.open ? el('form-error') : el('card-error')
    error.textContent = ''
    if (previous && JSON.stringify(at(previous.id)) !== JSON.stringify(previous)) {
      if (!card.open && !editor.open) {
        feedback(msg('Wpis zmienił się. Sprawdź aktualną listę.'))
        return false
      }
      error.textContent = msg('Ten wpis został zmieniony. Skopiuj swój tekst i ponownie otwórz bieżący wpis.')
      return false
    }
    const {goals, order} = getState()
    const updated = [...goals]
    const existing = updated.findIndex(g => g.id === previous?.id)
    if (!previous) updated.unshift(next)
    else if (!next) updated.splice(existing,1)
    else updated[existing] = recordChange(previous,next)
    const ids = order.filter(id => id !== previous?.id)
    if (next && category(next) === 'active') {
      const old = order.indexOf(next.id)
      ids.splice(destination ?? (old < 0 ? ids.length : old), 0, next.id)
    }
    busy = true
    try {
      const ok = await save(() => {
        const patch = {goals:updated, order:ids}
        const data = getState()
        if (next?.trashed && !previous?.trashed) patch.recovery = [...data.recovery,...remember(data,'goal',next.id)]
        if (previous?.trashed && next && !next.trashed) Object.assign(patch,recoveryPlan(data,'goal',previous).patch)
        if (!next) patch.recovery = forget(data,'goal',previous.id)
        if (!next) patch.projects = getState().projects.map(project =>
          project.goalId===previous.id ? {...project,goalId:null,modified:new Date().toISOString()} : project)
        if (!next) patch.tasks = getState().tasks.map(task =>
          task.goalId === previous.id ? {...task, goalId:null, modified:new Date().toISOString()} : task)
        return patch
      })
      if (!ok) error.textContent = el('error').textContent
      return ok
    } finally { busy = false }
  }

  function openCard(goal, options) {
    selected = goal
    card.dataset.goal = goal.id
    el('goal-link-note').textContent = ''
    const warning = goal.trashed ? recoveryPlan(getState(),'goal',goal).message : ''
    el('goal-recovery').hidden = !warning
    el('goal-recovery').textContent = warning
    const rank = ranks.get(goal.id)
    el('meta').textContent = msg(groups[category(goal)]) + (rank ? msg(' · Pozycja ') + rank + msg(' z ') + ranks.size : '')
    el('goal-title').textContent = goal.title
    el('card-error').textContent = ''
    const info = el('goal-info')
    info.replaceChildren()
    const add = (name, value) => {
      if (value) info.append(text('b',name), text('p',value))
    }
    if (!options) {
      add(msg('Opis'), goal.description)
      add(msg('Po czym poznasz, że to się udało?'), goal.criterion)
      if (goal.target) add(msg('Planowana data'), date(goal.target + 'T12:00'))
      add(msg('Dodano'), date(goal.created))
      if (goal.achievements.length) add(msg('Osiągnięto'), goal.achievements.map(date).join(', '))
    }
    info.hidden = options
    tasks.show(options ? null : goal.id)
    el('journal').hidden = options
    if (!options) journal.show(goal)
    el('trash').hidden = !options
    el('options').hidden = !!goal.trashed
    el('trash-options').hidden = !goal.trashed
    el('choices').hidden = true
    el('status').setAttribute('aria-expanded','false')
    for (const button of el('choices').children) button.hidden = button.value === goal.status
    el('moves').hidden = !options || !canMove() || !rank || ranks.size === 1
    position.value = rank || ''
    position.max = ranks.size
    for (const button of el('moves').querySelectorAll('[data-move]')) {
      button.disabled = button.dataset.move === 'down' ? rank === ranks.size : rank === 1
    }
    card.showModal()
    card.scrollTop = 0
  }
  card.onclose = () => {
    if (editor.open || card.open) return
    reading.resume()
    tasks.resume()
    const active = document.activeElement
    if (!el('marzenia').hidden && (active === document.body || card.contains(active))) focusRow(selected.id)
  }
  editor.onclose = () => {
    reading.resume()
    tasks.resume()
  }
  el('close-card').onclick = () => card.close()
  el('edit').onclick = () => {
    card.close()
    edit(selected)
  }
  el('status').onclick = () => {
    const choices = el('choices')
    choices.hidden = !choices.hidden
    el('status').setAttribute('aria-expanded', String(!choices.hidden))
  }
  const transitions = {active:'Dodaj do mojej listy', idea:'Przenieś do pomysłów', later:'Odłóż na później', done:'Oznacz jako osiągnięte'}
  for (const [status,name] of Object.entries(transitions)) {
    const button = text('button',name)
    button.value = status
    button.onclick = async () => {
      const now = new Date().toISOString()
      const goal = {...selected, status, statusAt:now, modified:now}
      if (status === 'done') goal.achievements = [...goal.achievements,now]
      if (await change(selected,goal)) {
        card.close()
        const message = msg('Przeniesiono do „') + msg(statuses[status]) + '”.'
        const n = tasks.forGoal(goal.id).filter(t=>!t.completed).length
        if (n && ['done','later'].includes(status)) {
          feedback(message+msg(' Otwarte zadania (')+n+').',()=>{
            el('feedback').hidden = true
            const current = at(goal.id)
            if (!current || current.trashed) return
            openCard(current,false)
            el('review-open').click()
          },msg('Przejrzyj'))
        } else feedback(message)
        focusRow(goal.id)
      }
    }
    el('choices').append(button)
  }

  async function recover(goal) {
    const warning = recoveryPlan(getState(),'goal',goal).message
    const restored = {...goal, trashed:null, position:null, modified:new Date().toISOString()}
    if (await change(goal,restored,goal.position)) {
      card.close()
      feedback(msg('Przywrócono do „') + msg(statuses[goal.status]) + '”. ' + warning)
      focusRow(goal.id)
    }
  }
  el('trash').onclick = async () => {
    const now = new Date().toISOString()
    const position = selected.status === 'active' ? ranks.get(selected.id)-1 : null
    const goal = {...selected, trashed:now, position, modified:now}
    if (await change(selected,goal)) {
      card.close()
      focusRow(goal.id)
      const trashed = at(goal.id)
      feedback(msg('Przeniesiono do kosza.'), () => recover(trashed))
    }
  }
  el('recover').onclick = () => recover(selected)
  el('delete').onclick = () => {
    el('delete-summary').textContent = msg('„') + selected.title + msg('”. Liczba usuwanych komentarzy — ') + selected.comments.length + msg('. Usuniesz również historię celu. Tej operacji nie można cofnąć.')
    if (getState().tasks.some(task=>task.goalId===selected.id)) el('delete-summary').textContent += msg(' Powiązane zadania pozostaną na liście bez celu.')
    if (getState().projects.some(p=>p.goalId===selected.id)) el('delete-summary').textContent += msg(' Projekty i ich kroki pozostaną bez celu.')
    el('permanent').showModal()
  }
  el('keep').onclick = () => el('permanent').close()
  el('erase').onclick = async () => {
    el('permanent').close()
    if (await change(selected,null)) {
      card.close()
      focusRow(selected.id)
      feedback(msg('Usunięto wpis.'))
    }
  }

  let original
  const values = () => Object.fromEntries(new FormData(form))
  const dirty = () => tasks.dirty() || journal.dirty() || (editor.open && JSON.stringify(values()) !== original)
  function edit(goal) {
    editing = goal
    form.reset()
    form.elements.title.setCustomValidity('')
    for (const key of Object.keys(values())) form.elements[key].value = goal?.[key] ?? ''
    original = JSON.stringify(values())
    el('editor-title').textContent = goal ? msg('Edytuj cel') : msg('Nowy cel')
    el('extras').open = !!goal
    el('save-goal').textContent = goal ? msg('Zapisz zmiany') : msg('Dodaj do mojej listy')
    el('save-idea').hidden = !!goal
    el('privacy').hidden = !!getState().goals.length
    el('form-error').textContent = ''
    editor.showModal()
  }
  for (const button of buttons) button.onclick = () => edit(null)
  const cancel = () => {
    if (busy) return
    if (dirty()) el('discard').showModal()
    else editor.close()
  }
  editor.oncancel = event => { event.preventDefault(); cancel() }
  el('exit-editor').onclick = el('cancel-edit').onclick = cancel
  el('continue-edit').onclick = () => el('discard').close()
  el('drop-edit').onclick = () => {
    el('discard').close()
    if (el('task-editor').open) el('task-editor').close()
    else if (el('comment').open) el('comment').close()
    else editor.close()
  }
  window.addEventListener('beforeunload', event => {
    if (!dirty()) return
    event.preventDefault()
    event.returnValue = true
  })
  form.elements.title.oninput = () => form.elements.title.setCustomValidity('')
  form.onsubmit = async event => {
    event.preventDefault()
    if (busy || !editor.open) return
    const fields = values()
    fields.title = fields.title.trim()
    if (!fields.title) {
      form.elements.title.setCustomValidity(msg('Wpisz treść celu.'))
      form.elements.title.reportValidity()
      return
    }
    const now = new Date().toISOString()
    const base = editing || {
      id:crypto.randomUUID(), created:now, statusAt:now, status:event.submitter?.value || 'active',
      achievements:[], trashed:null, position:null, comments:[], history:[]
    }
    if (editing && Object.keys(fields).every(key => fields[key] === editing[key])) {
      editor.close()
      return
    }
    const goal = {...base, ...fields, modified:now}
    if (!await change(editing, goal)) return
    editor.close()
    if (!editing) {
      group.value = goal.status
      group.onchange()
    }
    if (el('czytanie').hidden) focusRow(goal.id)
    else if (!editing) location.hash = 'marzenia'
    feedback(editing ? msg('Zapisano zmiany.') : goal.status === 'idea' ? msg('Zapisano pomysł.') : msg('Dodano cel do listy.'))
  }

  async function move(goal, index) {
    if (!canMove()) { renderList(); return }
    if (await change(goal,goal,index)) {
      card.close()
      focusRow(goal.id, '.actions')
      feedback(msg('Pozycja ') + (index+1) + msg(' z ') + ranks.size)
    } else renderList()
  }
  position.onkeydown = event => {
    if (event.key!=='Enter' || event.isComposing) return
    event.preventDefault()
    position.form.requestSubmit()
  }
  el('move-form').onsubmit = event => {
    event.preventDefault()
    if (selected && canMove() && !el('moves').hidden) move(selected,position.valueAsNumber-1)
  }
  for (const button of el('moves').querySelectorAll('[data-move]')) {
    button.onclick = () => {
      const current = ranks.get(selected.id)-1
      const dest = {up:current-1, down:current+1, first:0}
      move(selected, dest[button.dataset.move])
    }
  }

  function drag(event, row, goal) {
    if (!event.isPrimary || event.button !== 0 || busy) return
    const handle = event.currentTarget
    const start = event.clientY
    const offset = start - row.getBoundingClientRect().top
    const initial = ranks.get(goal.id)-1
    let y = start, frame, moved = false
    handle.setPointerCapture(event.pointerId)
    function position() {
      row.style.transform = ''
      const rect = row.getBoundingClientRect()
      const center = y-offset+rect.height/2
      const siblings = Array.from(list.children).filter(item => item !== row)
      const before = siblings.find(item => {
        const box = item.getBoundingClientRect()
        return center < box.top + box.height/2
      })
      if (row.nextElementSibling !== (before || null)) {
        list.insertBefore(row, before || null)
        handle.setPointerCapture(event.pointerId)
      }
      row.style.transform = 'translateY(' + (y-offset-row.getBoundingClientRect().top) + 'px)'
    }
    function scroll() {
      if (!row.isConnected || !row.getClientRects().length || !handle.hasPointerCapture(event.pointerId)) {
        renderList()
        return
      }
      const delta = y < 64 ? -10 : y > innerHeight - 64 ? 10 : 0
      if (delta) {
        window.scrollBy(0,delta)
        position()
      }
      frame = requestAnimationFrame(scroll)
    }
    handle.onpointermove = e => {
      y = e.clientY
      if (!moved && Math.abs(y-start) < 5) return
      if (!moved) {
        moved = true
        row.classList.add('dragging')
        frame = requestAnimationFrame(scroll)
      }
      position()
    }
    handle.onpointercancel = handle.onpointerup = e => {
      handle.onpointermove = handle.onpointerup = handle.onpointercancel = null
      cancelAnimationFrame(frame)
      if (!moved) return
      row.classList.remove('dragging')
      row.style.transform = ''
      handle.onclick = null
      const local = Array.from(list.children).indexOf(row)
      const index = local + list.start - 1
      if (e.type === 'pointercancel' || index === initial || local < 0) renderList()
      else move(goal,index)
    }
  }
  return {render, dirty, reading, tasks}
}
