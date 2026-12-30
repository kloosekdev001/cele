import { msg } from './i18n.js'
import { isAction, isOpen } from './planner.js'

// Kosz przechowuje tylko identyfikatory. Przeniesienie celu zachowuje skrót
// „Cel w koszu”, przeniesienie projektu uwalnia jego zadania.
export function remember(state,kind,id) {
  const links = []
  const add = (child,entry) => links.push({kind,id,child,childId:entry.id})
  if (kind==='goal') {
    for (const p of state.projects) if (p.goalId===id) add('project',p)
    for (const t of state.tasks) if (t.goalId===id) add('task',t)
  } else {
    for (const t of state.tasks) if (t.projectId===id) add('task',t)
  }
  return links
}

export function validLinks({goals,projects,tasks,recovery}) {
  const objects = {
    goal:new Map(goals.map(g=>[g.id,g])),
    project:new Map(projects.map(p=>[p.id,p])),
    task:new Map(tasks.map(t=>[t.id,t]))
  }
  const seen = new Set()
  return Array.isArray(recovery) && recovery.every(link=>{
    if (!link || Object.keys(link).length!==4) return false
    const {kind,id,child,childId} = link
    if (!['goal','project'].includes(kind) || !(child==='task' || (kind==='goal' && child==='project')) ||
        !objects[kind].get(id)?.trashed || !objects[child].has(childId)) return false
    const key = [kind,id,child,childId].join('/')
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export function recoveryPlan(state,kind,parent) {
  const taskIds = new Set(), projectIds = new Set()
  for (const link of state.recovery) {
    if (link.kind!==kind || link.id!==parent.id) continue
    const ids = link.child==='task' ? taskIds : projectIds
    ids.add(link.childId)
  }
  let conflicts = 0, restored = 0
  const modified = new Date().toISOString()
  function attach(item,ids) {
    if (!ids.has(item.id)) return item
    const field = kind==='goal' ? 'goalId' : 'projectId'
    if (item[field]===parent.id) { restored++; return item }
    if (item.goalId || item.projectId || (kind==='project' && (!isAction(item) || (parent.closed && isOpen(item))))) {
      conflicts++
      return item
    }
    restored++
    return {...item,[field]:parent.id,modified}
  }
  const patch = {recovery:state.recovery.filter(link=>link.kind!==kind || link.id!==parent.id)}
  if (taskIds.size) patch.tasks = state.tasks.map(t=>attach(t,taskIds))
  if (projectIds.size) patch.projects = state.projects.map(p=>attach(p,projectIds))
  const message = conflicts ? msg('Pominięte powiązania (')+conflicts+msg('). Zachowano nowsze przypisania lub zmieniony stan wpisu.') : ''
  return {patch,restored,conflicts,message}
}

export function forget(state,kind,id) {
  return state.recovery.filter(link=>!(link.kind===kind && link.id===id) && !(link.child===kind && link.childId===id))
}
