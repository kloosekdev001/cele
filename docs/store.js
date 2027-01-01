import { msg } from './i18n.js'
import { remember, validLinks } from './relations.js'
import { lists, isAction, isOpen, taskDefaults } from './planner.js'

// Tylko te komunikaty walidacji można bezpiecznie pokazać przy imporcie.
export class DataError extends Error {}

export const themes = {light:'Jasny', sage:'Szałwia', sepia:'Sepia', dark:'Ciemny', oled:'OLED', system:'Systemowy'}
export const sizes = {normal:'Zwykły', large:'Duży', larger:'Bardzo duży'}
export const statuses = {active:'Na liście', idea:'Pomysły', later:'Odłożone', done:'Osiągnięte'}
export const prompts = {
  note:'Komentarz',
  progress:'Co się zmieniło?',
  obstacle:'Co mi przeszkadza?',
  step:'Jaki krok mogę podjąć?'
}
const schema = 10

function exactly(value, keys) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key))
}
const option = (choices, value) => typeof value === 'string' && Object.hasOwn(choices, value)
function validateSettings(settings, legacy = false) {
  const keys = legacy ? ['theme','size'] : ['theme','size','counter']
  if (!exactly(settings, keys) || (!legacy && typeof settings.counter !== 'boolean') ||
      !option(themes, settings.theme) || !option(sizes, settings.size)) {
    throw new DataError(msg('Nieprawidłowe ustawienia.'))
  }
}

function timestamp(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value
}
function date(value) {
  return value === '' || (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !value.startsWith('0000') && timestamp(value + 'T00:00:00.000Z'))
}

function uniqueId(id, ids) {
  if (typeof id !== 'string' || !/^[a-z0-9-]{1,64}$/i.test(id) || ids.has(id)) return false
  ids.add(id)
  return true
}

function validEvent(event) {
  if (!timestamp(event?.at)) return false
  if (event.type === 'status') {
    return exactly(event, ['type','at','from','to']) && option(statuses,event.from) &&
      option(statuses,event.to) && event.from !== event.to
  }
  if (event.type === 'edit') {
    const {before} = event
    return exactly(event, ['type','at','before']) &&
      exactly(before, ['title','description','criterion','target']) &&
      typeof before.title === 'string' && before.title.trim() &&
      typeof before.description === 'string' && typeof before.criterion === 'string' && date(before.target)
  }
  return ['trash','restore'].includes(event.type) && exactly(event, ['type','at'])
}

function validateJournal(goal) {
  const ids = new Set()
  if (!Array.isArray(goal.history) || !goal.history.every(validEvent) ||
      !Array.isArray(goal.comments) || !goal.comments.every(comment =>
        exactly(comment, ['id','text','prompt','created','edited']) && uniqueId(comment.id,ids) &&
        typeof comment.text === 'string' && comment.text.trim() && option(prompts,comment.prompt) &&
        timestamp(comment.created) && (comment.edited === null || timestamp(comment.edited)))) {
    throw new DataError(msg('Nieprawidłowe komentarze lub historia celu.'))
  }
}

function validateSessions(sessions) {
  const ids = new Set()
  if (!Array.isArray(sessions) || !sessions.every(session =>
    exactly(session, ['id','started','finished','day']) && uniqueId(session.id,ids) &&
    timestamp(session.started) && timestamp(session.finished) && session.day && date(session.day))) {
    throw new DataError(msg('Nieprawidłowe dane przeglądów.'))
  }
}

function validPlan(task) {
  const {contexts, day, time, due, waiting, review, cancelled, trashed} = task
  if (!option(lists,task.list) || !timestamp(task.modified) ||
      !(trashed === null || timestamp(trashed)) || !(cancelled === null || timestamp(cancelled)) ||
      (cancelled && task.completed) || !Array.isArray(contexts) ||
      !contexts.every(v=>typeof v==='string' && v.trim()===v && v && !v.includes(',')) ||
      new Set(contexts.map(v=>v.normalize().toLocaleLowerCase('pl-PL'))).size !== contexts.length) return false
  if (!isAction(task) && (task.completed || cancelled || due)) return false
  if (!date(day) || !date(due) || !date(review) || typeof time !== 'string' ||
      (time && !/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(time)) || typeof waiting !== 'string') return false
  if (task.list === 'calendar' ? !day : day || time) return false
  return task.list === 'waiting' ? !!waiting.trim() : !waiting && !review
}

function validateTasks(tasks, goals, version = schema) {
  const ids = new Set()
  const goalIds = new Set(goals.map(goal => goal.id))
  const keys = ['id','title','note','goalId','created','completed']
  if (version>=5) keys.push('modified',...Object.keys(taskDefaults))
  if (version>=6) keys.push('projectId')
  if (!Array.isArray(tasks) || !tasks.every(task =>
    exactly(task, keys) && uniqueId(task.id, ids) && typeof task.title === 'string' && task.title.trim() &&
    typeof task.note === 'string' && (task.goalId === null || goalIds.has(task.goalId)) &&
    timestamp(task.created) && (task.completed === null || timestamp(task.completed)) &&
    (version<5 || validPlan(task)))) {
    throw new DataError(msg('Nieprawidłowe zadanie lub powiązanie z celem.'))
  }
}

// Widoki mają niezależne kolejności. Tylko układ „Dzisiaj” ma datę ważności.
function validateTaskOrders({taskOrders,tasks}) {
  const valid = new Set([...Object.keys(lists),'all','today','open','done','cancelled','trash'])
  const ids = new Set(tasks.map(task=>task.id))
  if (!taskOrders || typeof taskOrders!=='object' || Array.isArray(taskOrders) ||
      !Object.entries(taskOrders).every(([view,order])=>
        valid.has(view) && exactly(order,['day','ids']) &&
        (view==='today' ? order.day && date(order.day) : order.day==='') &&
        Array.isArray(order.ids) && order.ids.length<=ids.size &&
        new Set(order.ids).size===order.ids.length && order.ids.every(id=>ids.has(id)))) {
    throw new DataError(msg('Nieprawidłowa kolejność zadań.'))
  }
}

// Usunięcie wpisu na stałe usuwa również jego pozycje w tej samej transakcji.
export function applyPatch(state,patch) {
  const next = {...state,...patch,revision:state.revision+1}
  if (patch.tasks && !patch.taskOrders && Object.keys(state.taskOrders).length) {
    const ids = new Set(patch.tasks.map(task=>task.id))
    next.taskOrders = {}
    for (const [view,order] of Object.entries(state.taskOrders)) {
      const remaining = order.ids.filter(id=>ids.has(id))
      if (remaining.length>1) next.taskOrders[view] = {...order,ids:remaining}
    }
  }
  return next
}

function migrateTasks({tasks,goals}) {
  validateTasks(tasks,goals,4)
  return tasks.map(task=>({...task,...taskDefaults,modified:task.completed || task.created}))
}

const oldFields = ['id','title','description','criterion','target','status','created','modified',
  'statusAt','achievements','trashed','position']

const fields = [...oldFields,'comments','history']
function validateList({goals, order}, legacy = false) {
  if (!Array.isArray(goals) || !Array.isArray(order)) throw new DataError(msg('Brak listy celów.'))
  const ids = new Set(), active = new Set()
  for (const goal of goals) {
    if (!exactly(goal, legacy ? oldFields : fields) || !uniqueId(goal.id, ids) ||
        typeof goal.title !== 'string' || !goal.title.trim() ||
        typeof goal.description !== 'string' || typeof goal.criterion !== 'string' ||
        !date(goal.target) || !option(statuses, goal.status) ||
        ![goal.created, goal.modified, goal.statusAt].every(timestamp) ||
        !Array.isArray(goal.achievements) || !goal.achievements.every(timestamp) ||
        (goal.status === 'done' && goal.achievements.at(-1) !== goal.statusAt) ||
        (goal.trashed !== null && !timestamp(goal.trashed)) ||
        (goal.trashed && goal.status === 'active'
          ? !Number.isSafeInteger(goal.position) || goal.position < 0 : goal.position !== null)) {
      throw new DataError(msg('Nieprawidłowy lub powtórzony wpis.'))
    }
    if (!legacy) validateJournal(goal)
    if (!goal.trashed && goal.status === 'active') active.add(goal.id)
  }
  if (order.length !== active.size || !order.every(id => active.delete(id))) {
    throw new DataError(msg('Nieprawidłowa kolejność celów.'))
  }
}

function migrateList(list) {
  validateList(list, true)
  return {order:list.order, goals:list.goals.map(goal => ({...goal, comments:[], history:[]})), sessions:[], tasks:[]}
}

function validateProjects({projects,weekly,tasks,goals,recovery},legacy=false) {
  const fields = ['id','title','note','goalId','created','modified','closed']
  if (!legacy) fields.push('trashed')
  const trashed = new Set()
  const ids = new Set()
  const goalIds = new Set(goals.map(g=>g.id))
  const closed = new Set()
  if (!Array.isArray(projects) || !projects.every(p =>
    exactly(p,fields) && (legacy || p.trashed===null || timestamp(p.trashed)) &&
    uniqueId(p.id,ids) && typeof p.title==='string' && p.title.trim() && typeof p.note==='string' &&
    (p.goalId===null || goalIds.has(p.goalId)) && timestamp(p.created) && timestamp(p.modified) &&
    (p.closed===null || timestamp(p.closed)))) throw new DataError(msg('Nieprawidłowe dane projektu.'))
  for (const project of projects) {
    if (project.closed) closed.add(project.id)
    if (project.trashed) trashed.add(project.id)
  }
  if (!legacy && !validLinks({goals,projects,tasks,recovery})) throw new DataError(msg('Nieprawidłowe powiązania w koszu.'))
  for (const task of tasks) {
    if (task.projectId===null) continue
    if (!ids.has(task.projectId) || trashed.has(task.projectId) || !isAction(task) || task.goalId!==null ||
        (closed.has(task.projectId) && isOpen(task))) throw new DataError(msg('Nieprawidłowe powiązanie z projektem.'))
  }
  const validSteps = (item,limit) => timestamp(item.started) && Array.isArray(item.skipped) &&
    item.skipped.every((n,i)=>Number.isInteger(n) && n>=0 && n<limit && (!i || item.skipped[i-1]<n))
  if (!exactly(weekly,['current','history']) || !(weekly.current===null ||
      (exactly(weekly.current,['started','step','skipped']) && [0,1,2].includes(weekly.current.step) &&
        validSteps(weekly.current,weekly.current.step))) ||
      !Array.isArray(weekly.history) || !weekly.history.every(entry =>
        exactly(entry,['started','finished','day','skipped']) && timestamp(entry.finished) &&
        entry.day && date(entry.day) && validSteps(entry,3))) {
    throw new DataError(msg('Nieprawidłowy przegląd tygodnia.'))
  }
}

function validateNotebook({goals,tasks,notes,shopping},legacy=false) {
  const goalIds = new Set(goals.map(g=>g.id))
  const taskIds = new Set(tasks.map(t=>t.id))
  const ids = new Set()
  const valid = entry => uniqueId(entry.id,ids) && timestamp(entry.created) && timestamp(entry.modified)
  const text = value => typeof value==='string' && value.trim()
  const validParent = entry => (entry.goalId===null || goalIds.has(entry.goalId)) &&
    (entry.taskId===null || taskIds.has(entry.taskId)) && !(entry.goalId && entry.taskId)
  const listKeys = ['id','created','modified','title','later','items']
  const noteKeys = ['id','created','modified','text','goalId','taskId']
  if (!legacy) {
    listKeys.push('goalId','taskId')
    noteKeys.push('shoppingId')
  }
  if (!Array.isArray(shopping) || !shopping.every(list=>{
    const items = new Set()
    return exactly(list,listKeys) && valid(list) && (legacy || validParent(list)) &&
      typeof list.title==='string' && typeof list.later==='boolean' && Array.isArray(list.items) &&
      list.items.every(item=>
        exactly(item,['id','text','bought']) && uniqueId(item.id,items) &&
        text(item.text) && typeof item.bought==='boolean')
  })) throw new DataError(msg('Nieprawidłowa lista zakupów.'))
  const listIds = new Set(shopping.map(list=>list.id))
  if (!Array.isArray(notes) || !notes.every(n=>
    exactly(n,noteKeys) && valid(n) && text(n.text) && validParent(n) &&
    (legacy || n.shoppingId===null || (!n.taskId && !n.goalId && listIds.has(n.shoppingId)))))
    throw new DataError(msg('Nieprawidłowa notatka lub jej powiązanie.'))
}

// Usuwamy tylko powiązanie. Treść oraz stan zakupów pozostają na urządzeniu.
export function detachNotebook(data,key,id) {
  const detach = entries=>entries.map(entry=>entry[key]===id ? {...entry,[key]:null} : entry)
  return {notes:detach(data.notes),shopping:detach(data.shopping)}
}

function upgradeList(data, version) {
  let list
  if (version===2) list = migrateList(data)
  else {
    validateList(data)
    validateSessions(data.sessions)
    const tasks = version===3 ? [] : version===4 ? migrateTasks(data) : data.tasks
    if (version===5) validateTasks(tasks,data.goals,5)
    list = {goals:data.goals,order:data.order,sessions:data.sessions,tasks}
  }
  if (version<6) {
    list.tasks = list.tasks.map(task=>({...task,projectId:null}))
    list.projects = []
    list.weekly = {current:null, history:[]}
  } else {
    list.projects = data.projects
    list.weekly = data.weekly
  }
  validateTasks(list.tasks,list.goals)
  if (version<7) {
    validateProjects(list,true)
    list.projects = list.projects.map(p=>({...p,trashed:null}))
    list.recovery = list.goals.filter(g=>g.trashed).flatMap(g=>remember(list,'goal',g.id))
  } else list.recovery = data.recovery
  validateProjects(list)
  list.notes = version<8 ? [] : data.notes
  list.shopping = version<8 ? [] : data.shopping
  if (version===8) {
    validateNotebook(list,true)
    list.notes = list.notes.map(n=>({...n,shoppingId:null}))
    list.shopping = list.shopping.map(l=>({...l,goalId:null,taskId:null}))
  }
  validateNotebook(list)
  list.taskOrders = version<10 ? {} : data.taskOrders
  validateTaskOrders(list)
  return list
}

export function exportText({settings, goals, order, sessions, tasks, taskOrders, projects, weekly, recovery, notes, shopping}, date) {
  return JSON.stringify({app:'cele', schema, exportedAt:date, settings, goals, order, sessions, tasks, taskOrders, projects, weekly, recovery, notes, shopping}, null, 2)
}

export async function readBackup(file) {
  if (!/\.json$/i.test(file.name)) throw new DataError(msg('Wybierz kopię Cele w formacie JSON.'))
  let copy
  try { copy = JSON.parse(await file.text()) }
  catch { throw new DataError(msg('Nie udało się odczytać pliku JSON.')) }
  if (copy?.app !== 'cele') throw new DataError(msg('To nie jest kopia Cele.'))
  if (![1,2,3,4,5,6,7,8,9,schema].includes(copy.schema)) throw new DataError(msg('Ta wersja kopii nie jest obsługiwana.'))
  const keys = ['app','schema','exportedAt','settings']
  if (copy.schema >= 2) keys.push('goals','order')
  if (copy.schema >= 3) keys.push('sessions')
  if (copy.schema >= 4) keys.push('tasks')
  if (copy.schema >= 6) keys.push('projects','weekly')
  if (copy.schema >= 7) keys.push('recovery')
  if (copy.schema >= 8) keys.push('notes','shopping')
  if (copy.schema >= 10) keys.push('taskOrders')
  if (!exactly(copy, keys) || !timestamp(copy.exportedAt)) throw new DataError(msg('Nieprawidłowa struktura kopii.'))
  const {settings} = copy
  validateSettings(settings, copy.schema < 3)
  // Stara kopia nie zawierała wpisów. Jej przywrócenie nigdy nie kasuje istniejących celów.
  if (copy.schema === 1) return {settings}
  return {settings:copy.schema===2 ? {...settings,counter:true} : settings, ...upgradeList(copy,copy.schema)}
}

export function openDatabase(onUpgrade, onDisconnect) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('cele', schema)
    req.onupgradeneeded = event => {
      if (event.oldVersion < 1) req.result.createObjectStore('preferences')
      if (event.oldVersion < 2) req.result.createObjectStore('lists')
      // Cała migracja odbywa się w transakcji zmiany wersji, także przy skoku z 0.1.
      if (event.oldVersion >= 1 && event.oldVersion < 3) {
        const prefs = req.transaction.objectStore('preferences')
        const read = prefs.get('current')
        read.onsuccess = () => {
          if (!read.result) return
          validateSettings(read.result.settings, true)
          read.result.settings.counter = true
          prefs.put(read.result, 'current')
        }
      }
      if (event.oldVersion >= 2) {
        const lists = req.transaction.objectStore('lists')
        const read = lists.get('goals')
        read.onsuccess = () => {
          if (!read.result) return
          const upgraded = upgradeList(read.result,event.oldVersion)
          lists.put(upgraded, 'goals')
        }
      }
    }
    let blocked = false
    req.onerror = req.onblocked = () => {
      blocked = true
      reject(new Error(msg('Nie można otworzyć bazy Cele.')))
    }
    req.onsuccess = () => {
      const db = req.result
      if (blocked) return db.close()
      db.onversionchange = () => { db.close(); onUpgrade() }
      db.onclose = () => onDisconnect(db)
      resolve(db)
    }
  })
}

export function validateState(state) {
  validateSettings(state.settings)
  validateList(state)
  validateSessions(state.sessions)
  validateTasks(state.tasks, state.goals)
  validateTaskOrders(state)
  validateProjects(state)
  validateNotebook(state)
}

// Numer rewizji, ustawienia oraz wpisy z kolejnością zmieniają się w jednej transakcji.
export function snapshot(db, patch, revision) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['preferences','lists'], patch ? 'readwrite' : 'readonly')
    const prefs = tx.objectStore('preferences')
    const lists = tx.objectStore('lists')
    const read = prefs.get('current')
    const list = lists.get('goals')
    let state, reason
    // Odbieramy wynik każdego żądania w jego własnej obsłudze zdarzenia.
    // W jednej transakcji odpowiedzi przychodzą w kolejności zlecenia.
    read.onsuccess = () => {
      state = read.result ?? {revision:0, settings:{theme:'light', size:'normal', counter:true}, lastExport:null}
    }
    list.onsuccess = () => {
      try {
        state = {...state, ...(list.result ?? {goals:[], order:[], sessions:[], tasks:[], taskOrders:{}, projects:[], recovery:[], notes:[], shopping:[], weekly:{current:null,history:[]}})}
        if (patch) {
          if (state.revision !== revision) throw new Error('conflict')
          state = applyPatch(state,patch)
        }
        validateState(state)
        if (!patch) return
        const {goals, order, sessions, tasks, taskOrders, projects, weekly, recovery, notes, shopping, ...metadata} = state
        prefs.put(metadata, 'current')
        if (patch.goals || patch.order || patch.sessions || patch.tasks || patch.taskOrders || patch.projects || patch.weekly || patch.recovery || patch.notes || patch.shopping) lists.put({goals, order, sessions, tasks, taskOrders, projects, weekly, recovery, notes, shopping}, 'goals')
      } catch (error) {
        reason = error
        tx.abort()
      }
    }
    tx.onabort = () => reject(reason || tx.error)
    tx.oncomplete = () => resolve(state)
  })
}
