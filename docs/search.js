import { msg, locale } from './i18n.js'
import { pages } from './pages.js'
import { statuses } from './store.js'
import { lists } from './planner.js'
import { listName } from './notebook.js'
import { icon } from './icon.js'

const el = id => document.getElementById(id)
const normalize = text => text.normalize().toLocaleLowerCase(locale)
const node = (tag,text)=>{
  const element = document.createElement(tag)
  element.textContent = text
  return element
}

export function setupSearch({getState,notebook,projects,openCard,openTask}) {
  const query = el('global-query')
  const results = el('global-results')
  const pager = pages(results,'Wyniki wyszukiwania')
  const tabs = document.querySelectorAll('[data-scope]')
  const descriptions = {
    current:'Cele, projekty, działania, skrzynka, materiały, notatki i zakupy. Wybierz „Wszystkie”, aby uwzględnić zakończone i odłożone wpisy.',
    all:'Wszystkie wpisy poza koszem, również zakończone i odłożone.',
    trash:'Tylko wpisy w koszu. Otwórz wpis, aby go przywrócić lub trwale usunąć.'
  }
  let scope = 'current', lastResult
  // Po edycji lista jest tworzona na nowo. Wróć do wyniku lub do filtra,
  // jeśli zmieniony wpis wypadł z listy.
  document.addEventListener('close',()=>{
    if (!lastResult || document.querySelector('dialog[open]')) return
    const target = Array.from(results.children).find(button=>button.dataset.result===lastResult)
    lastResult = null
    if (!el('szukaj').hidden) (target || el('szukaj').querySelector('[aria-pressed=true]')).focus()
  },true)
  function render() {
    const data = getState()
    const term = normalize(query.value.trim())
    el('search-description').textContent = msg(descriptions[scope])
    const key = scope+'/'+term
    const count = el('global-count')
    count.textContent = ''
    if (!data || (!term && scope!=='trash')) return pager.render([],null,key)
    const matches = []
    const inScope = (item,inactive) => item.trashed ? scope==='trash' :
      scope==='all' || (scope==='current' && !inactive)
    function add(item,type,status,fields,open) {
      const match = fields.find(value=>value && normalize(value).includes(term))
      if (term && !match) return
      matches.push({item,type,status,match,open})
    }
    function result({item,type,status,match,open}) {
      const link = node('button','')
      link.className = 'paper project-row'
      const copy = document.createElement('span')
      copy.append(node('small',type+' · '+(item.trashed?msg('W koszu'):status)),node('strong',item.title))
      if (match && match!==item.title && term) {
        const start = Math.max(0,normalize(match).indexOf(term)-36)
        const end = start+term.length+96
        copy.append(node('small',(start?'…':'')+match.slice(start,end)+(end<match.length?'…':'')))
      }
      link.append(copy,icon('arrow'))
      link.dataset.result = type+'/'+item.id
      link.onclick = ()=>{
        lastResult = link.dataset.result
        open()
      }
      return link
    }
    for (const goal of data.goals) {
      if (!inScope(goal,['later','done'].includes(goal.status))) continue
      const fields = [goal.title,goal.description,goal.criterion]
      const comment = term && !fields.some(v=>normalize(v).includes(term)) &&
        goal.comments.find(c=>normalize(c.text).includes(term))
      if (comment) fields.push(comment.text)
      add(goal,comment ? msg('Komentarz do celu') : msg('Cel'),msg(statuses[goal.status]),fields,()=>{
        openCard(goal,false)
        if (comment) {
          const index = goal.comments.indexOf(comment)
          el('journal-content').querySelectorAll('article')[index]?.scrollIntoView({block:'center'})
        }
      })
    }
    for (const project of data.projects) {
      if (inScope(project,project.closed)) add(project,msg('Projekt'),projects.status(project),
        [project.title,project.note],()=>projects.open(project.id))
    }
    for (const task of data.tasks) {
      if (!inScope(task,task.completed || task.cancelled || task.list==='someday')) continue
      const type = task.list==='reference' ? msg('Materiał') : task.list==='inbox' ? msg('Sprawa') :
        task.list==='someday' ? msg('Pomysł') : msg('Zadanie')
      const status = task.completed ? msg('Wykonane') : task.cancelled ? msg('Anulowane') :
        task.list==='reference' ? msg('Zapisany') : msg(lists[task.list])
      add(task,type,status,[task.title,task.note,task.waiting,...task.contexts],()=>openTask(task))
    }
    if (scope!=='trash') {
      for (const note of data.notes) {
        add({id:note.id,title:note.text.slice(0,120)},msg('Notatka'),
          note.goalId ? msg('Cel') : note.taskId ? msg('Zadanie') : note.shoppingId ? msg('Zakupy') : msg('Bez powiązania'),
          [note.text],()=>notebook.openNote(note))
      }
      for (const list of data.shopping) {
        if (scope==='current' && list.later) continue
        add({id:list.id,title:listName(list)},msg('Lista zakupów'),list.later ? msg('Na później') : msg('Na teraz'),
          [list.title,...list.items.map(item=>item.text)],()=>notebook.openList(list))
      }
    }
    const n = matches.length
    count.textContent = n ? msg('Znalezione wpisy (')+n+')' : msg('Brak wyników w tym widoku.')
    pager.render(matches,result,key)
  }
  for (const tab of tabs) tab.onclick = ()=>{
    scope = tab.dataset.scope
    for (const item of tabs) item.setAttribute('aria-pressed',String(item===tab))
    render()
  }
  query.oninput = render
  return {render}
}
