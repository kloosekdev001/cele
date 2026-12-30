import { icon } from './icon.js'
import { prompts, statuses } from './store.js'

const el = id => document.getElementById(id)
const editor = el('comment')
const body = el('comment-body')
const prompt = el('prompt')
const content = el('journal-content')
const remove = el('remove-comment')
const stamp = value => new Date(value).toLocaleString('pl-PL', {dateStyle:'medium',timeStyle:'short'})
const node = (tag, text) => {
  const item = document.createElement(tag)
  item.textContent = text
  return item
}
function action(label, click, style = '') {
  const button = node('button', label)
  button.className = style
  button.onclick = click
  return button
}

// Historia zmiany celu nie zawiera kopii jego komentarzy.
export function recordChange(previous, next) {
  if (!previous || !next || previous === next) return next
  const at = next.modified
  let event
  if (previous.trashed !== next.trashed) {
    event = {type:next.trashed ? 'trash' : 'restore', at}
  } else if (previous.status !== next.status) {
    event = {type:'status', at, from:previous.status, to:next.status}
  } else {
    const {title, description, criterion, target} = previous
    const before = {title, description, criterion, target}
    if (Object.keys(before).some(key => before[key] !== next[key])) event = {type:'edit', at, before}
  }
  return event ? {...next, history:[event, ...previous.history]} : next
}

export function setupJournal(replaceComments,showPlan) {
  let goal, panel, editing, original, pending = false
  for (const [value,name] of Object.entries(prompts)) prompt.add(new Option(name,value))
  const dirty = () => editor.open && (body.value !== original.text || prompt.value !== original.prompt)
  function edit(comment, topic = 'note') {
    editing = comment
    original = comment || {text:'', prompt:topic}
    el('comment-title').textContent = comment ? 'Edytuj komentarz' : 'Dodaj komentarz'
    body.value = original.text
    prompt.value = original.prompt
    body.setCustomValidity('')
    el('comment-error').textContent = ''
    editor.showModal()
  }
  function cancel() {
    if (pending) return
    if (dirty()) el('discard').showModal()
    else editor.close()
  }
  editor.oncancel = event => { event.preventDefault(); cancel() }
  el('cancel-comment').onclick = cancel
  body.oninput = () => body.setCustomValidity('')

  async function commit(comments) {
    if (pending) return
    pending = true
    try {
      const updated = await replaceComments(goal, comments)
      if (!updated) {
        el('comment-error').textContent = el('card-error').textContent
        return
      }
      goal = updated
      if (editor.open) editor.close()
      render()
      document.querySelector('[data-panel="' + panel + '"]').focus()
    } finally { pending = false }
  }
  el('comment-form').onsubmit = event => {
    event.preventDefault()
    if (!editor.open || pending) return
    const text = body.value.trim()
    if (!text) {
      body.setCustomValidity('Wpisz treść komentarza.')
      body.reportValidity()
      return
    }
    if (editing && editing.text === text && editing.prompt === prompt.value) {
      editor.close()
      return
    }
    const now = new Date().toISOString()
    const comment = {
      id:editing?.id ?? crypto.randomUUID(), created:editing?.created ?? now,
      edited:editing ? now : null, prompt:prompt.value, text
    }
    commit(editing
      ? goal.comments.map(item => item.id === comment.id ? comment : item)
      : [comment, ...goal.comments])
  }
  el('keep-comment').onclick = () => remove.close()
  function confirmRemoval(comment) {
    el('erase-comment').onclick = () => {
      remove.close()
      commit(goal.comments.filter(item => item.id !== comment.id))
    }
    remove.showModal()
  }

  function note(comment) {
    const item = document.createElement('article')
    const time = stamp(comment.created) + (comment.edited ? ' · Edytowano ' + stamp(comment.edited) : '')
    item.append(node('small',time), node('strong',prompts[comment.prompt]), node('p',comment.text))
    if (!goal.trashed) {
      const actions = document.createElement('div')
      actions.append(action('Edytuj', () => edit(comment)), action('Usuń', () => confirmRemoval(comment)))
      item.append(actions)
    }
    return item
  }
  function history() {
    const events = [
      ...goal.comments.map(comment => ({at:comment.created, comment})),
      ...goal.history,
      {type:'create', at:goal.created}
    ]
    // Wersja 0.2 przechowywała daty osiągnięcia, bez poprzednich stanów.
    const dated = new Set(goal.history.filter(e => e.to === 'done').map(e => e.at))
    for (const at of goal.achievements) {
      if (!dated.has(at)) events.push({type:'achievement', at})
    }
    const labels = {
      create:'Dodano wpis', achievement:'Osiągnięto cel', trash:'Przeniesiono do kosza',
      restore:'Przywrócono z kosza', edit:'Poprzednia wersja'
    }
    for (const event of events.sort((a,b) => b.at.localeCompare(a.at))) {
      if (event.comment) {
        content.append(note(event.comment))
        continue
      }
      const item = document.createElement('article')
      const label = event.type === 'status'
        ? statuses[event.from] + ' → ' + statuses[event.to] : labels[event.type]
      item.append(node('small',stamp(event.at)),node('strong',label))
      if (event.before) {
        const {title,description,criterion,target} = event.before
        item.append(node('p',title))
        if (description) item.append(node('p','Opis — ' + description))
        if (criterion) item.append(node('p','Kryterium — ' + criterion))
        if (target) item.append(node('p','Planowana data — ' + new Date(target + 'T12:00').toLocaleDateString('pl-PL')))
      }
      content.append(item)
    }
  }

  function analysis() {
    const last = goal.comments[0]
    if (last?.prompt === 'note') {
      const summary = document.createElement('article')
      summary.append(node('small','Ostatnia notatka · ' + stamp(last.created)),node('p',last.text))
      content.append(summary)
    }
    for (const [key,label] of Object.entries(prompts)) {
      if (key === 'note') continue
      const item = document.createElement('article')
      if (last?.prompt === key) item.append(node('small','Ostatnia notatka · ' + stamp(last.created)))
      item.append(node('strong',label))
      const answer = goal.comments.find(comment => comment.prompt === key)
      if (answer) item.append(node('p',answer.text))
      if (!goal.trashed) item.append(action(answer ? 'Dopisz refleksję' : 'Odpowiedz', () => edit(null,key)))
      content.append(item)
    }
  }

  function render() {
    for (const button of document.querySelectorAll('[data-panel]')) {
      button.setAttribute('aria-pressed',String(panel === button.dataset.panel))
    }
    el('analysis-plan').hidden = panel!=='analysis' || !!goal.trashed
    showPlan(goal)
    content.replaceChildren()
    if (panel === 'history') return history()
    if (panel === 'analysis') return analysis()
    if (!goal.trashed) {
      const add = action('Dodaj komentarz', () => edit(null), 'secondary add-comment')
      add.prepend(icon('plus'))
      content.append(add)
    }
    if (!goal.comments.length) content.append(node('p','Nie ma jeszcze komentarzy.'))
    for (const comment of goal.comments) content.append(note(comment))
  }
  for (const button of document.querySelectorAll('[data-panel]')) {
    button.onclick = () => {
      panel = button.dataset.panel
      render()
      el('journal').scrollIntoView({block:'start'})
    }
  }
  function show(entry) {
    goal = entry
    panel = 'comments'
    render()
  }
  return {show, dirty}
}
