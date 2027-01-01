import { msg, locale } from './i18n.js'
export const lists = {
  inbox:'Skrzynka', next:'Do zrobienia', calendar:'Kalendarz', waiting:'Czekam',
  someday:'Kiedyś / może', reference:'Materiały'
}
export const isAction = task => ['next','calendar','waiting'].includes(task.list)
export const isOpen = task => isAction(task) && !task.completed && !task.cancelled && !task.trashed
// Skróty formularza nie tworzą nowych rodzajów list w bazie.
// Domyślne pola starych kopii (taskDefaults) pozostają bez zmian.
export function taskPlan(choice, {day='', time='', waiting='', review=''} = {}) {
  const list = choice==='today' ? 'calendar' : choice==='now' ? 'next' : choice
  return {
    list,
    day:choice==='today' ? localDay() : list==='calendar' ? day : '',
    time:list==='calendar' ? time : '',
    waiting:list==='waiting' ? waiting.trim() : '',
    review:list==='waiting' ? review : ''
  }
}

export const taskDefaults = {
  list:'next', contexts:[], day:'', time:'', due:'', waiting:'', review:'', cancelled:null, trashed:null
}

export function localDay(date = new Date()) {
  return [date.getFullYear().toString().padStart(4,'0'), ...[date.getMonth()+1,date.getDate()].map(n=>String(n).padStart(2,'0'))].join('-')
}
export function displayDate(day) {
  return new Date(day+'T12:00').toLocaleDateString(locale,{day:'numeric',month:'short',year:'numeric'})
}

// Zaległe terminy i plan mają pierwszeństwo. Przegląd oczekiwania nie jest terminem.
const groups = ['Zaległe','Plan dnia','Termin dzisiaj','Do sprawdzenia']
export function todayGroup(task, today) {
  if (!isOpen(task)) return -1
  if ((task.day && task.day < today) || (task.due && task.due < today)) return 0
  if (task.day === today) return 1
  if (task.due === today) return 2
  if (task.review && task.review <= today) return 3
  return -1
}

export function visibleIn(task, view, today) {
  if (task.trashed) return view === 'trash'
  if (view === 'all') return true
  if (view === 'today') return todayGroup(task,today) >= 0
  if (view === 'open') return isOpen(task)
  if (view === 'done') return !!task.completed
  if (view === 'cancelled') return !!task.cancelled
  return task.list === view && !task.completed && !task.cancelled
}

export function arrange(tasks, view, today) {
  const compare = (a,b) => a.localeCompare(b)
  if (view === 'inbox') return tasks.reverse().sort((a,b)=>compare(a.created,b.created))
  if (view === 'trash') return tasks.sort((a,b)=>compare(b.trashed,a.trashed))
  if (view === 'waiting') return tasks.sort((a,b)=>compare(a.review || '9999',b.review || '9999'))
  if (view === 'today' || view === 'calendar') {
    const key = t => {
      if (view === 'calendar') return t.day + (t.time || '99')
      const group = todayGroup(t,today)
      if (group === 0) return group + [t.day,t.due].filter(Boolean).sort()[0]
      return group + (t.time || t.review || '99')
    }
    return tasks.sort((a,b)=>compare(key(a),key(b)))
  }
  return tasks
}

// Nowe sprawy zachowują domyślne miejsca. Układamy tylko wpisy objęte zapisaną kolejnością.
export function orderedTasks(tasks,order) {
  if (!order) return tasks
  const byId = new Map(tasks.map(task=>[task.id,task]))
  const saved = order.ids.map(id=>byId.get(id)).filter(Boolean)
  const known = new Set(saved)
  let index = 0
  return tasks.map(task=>known.has(task) ? saved[index++] : task)
}

export function heading(task, view, today) {
  if (view === 'today') return msg(groups[todayGroup(task,today)])
  if (view === 'calendar') return (task.day === today ? msg('Dzisiaj · ') : '') + displayDate(task.day)
  return ''
}

export function details(task,today,view) {
  const planned = view==='today' && todayGroup(task,today)===1
  const labels = task.list===view || planned ? [] : [msg(lists[task.list])]
  if (task.cancelled || task.completed) {
    if (labels.length) labels[0] = msg('Z listy „')+labels[0]+'”'
    labels.unshift(task.completed ? msg('Wykonane') : msg('Anulowane'))
  }
  if (task.day) {
    if (planned || view==='calendar') labels.push(task.time || msg('Bez ustalonej godziny'))
    else labels.push(displayDate(task.day) + (task.time ? ', '+task.time : ''))
  }
  if (task.due) labels.push(task.due === today ? msg('Termin dzisiaj') : msg('Termin ')+displayDate(task.due))
  if (task.waiting) labels.push(task.waiting)
  if (task.review) labels.push(task.review === today ? msg('Sprawdź dzisiaj') : msg('Do sprawdzenia ')+displayDate(task.review))
  if (view!=='today' && todayGroup(task,today) === 0) labels.unshift(msg('Zaległe'))
  return [...labels,...task.contexts].join(' · ')
}
