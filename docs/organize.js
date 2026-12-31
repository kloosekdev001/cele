import { taskDefaults } from './planner.js'

export const linesOf = text=>text.split(/\r?\n/).map(line=>line.trim()).filter(Boolean)
export const products = lines=>lines.map(text=>({id:crypto.randomUUID(),text,bought:false}))
export const parent = (kind,id)=>({
  goalId:kind==='goal' ? id : null,
  taskId:kind==='task' ? id : null
})

export function goalOf(data,entry) {
  const source = entry?.shoppingId ? data.shopping.find(list=>list.id===entry.shoppingId) : entry
  const task = source?.taskId && data.tasks.find(t=>t.id===source.taskId)
  const project = task?.projectId && data.projects.find(p=>p.id===task.projectId)
  const goalId = source?.goalId || task?.goalId || project?.goalId
  return data.goals.some(g=>g.id===goalId && !g.trashed) ? goalId : null
}

export function newTask(title,goalId,list='next',now=new Date().toISOString()) {
  return {...taskDefaults,id:crypto.randomUUID(),title,goalId,list,created:now,modified:now,
    note:'',completed:null,projectId:null}
}

// Wynik oraz ewentualna zmiana notatki trafią do jednej transakcji.
export function organize(data,source,options) {
  const {mode,keep,existing} = options
  const now = new Date().toISOString()
  const lines = linesOf(source.text)
  const patch = {}
  let target
  if (mode==='task' || mode==='tasks') {
    const titles = mode==='task' ? [source.text] : lines
    const tasks = titles.map(title=>newTask(title,options.goalId,options.destination,now))
    if (mode==='task' && options.completed) tasks[0].completed = now
    patch.tasks = [...tasks,...data.tasks]
    if (tasks.length===1) target = {taskId:tasks[0].id}
  } else {
    const list = existing || {id:crypto.randomUUID(),created:now,items:[],...options.list}
    const updated = {...list,modified:now,items:[...list.items,...products(lines)]}
    patch.shopping = [updated,...data.shopping.filter(item=>item.id!==list.id)]
    target = {shoppingId:list.id}
  }
  const note = keep ? {...source} : null
  if (note && !note.taskId && !note.goalId && !note.shoppingId) Object.assign(note,target)
  return {patch,note}
}
