import { msg } from './i18n.js'
// Wpisy do próby pozostają w tej karcie. Brak połączenia z IndexedDB.
import { taskDefaults } from './planner.js'
import { validateState, applyPatch } from './store.js'

export async function openDatabase() {
  const created = new Date().toISOString()
  const dates = {created,modified:created,trashed:null}
  const goal = (id,title)=>({...dates,id,title,status:'active',statusAt:created,achievements:[],
    description:'',criterion:'',target:'',position:null,comments:[],history:[]})
  const task = (id,title)=>({...dates,...taskDefaults,id,title,completed:null,goalId:null,projectId:null,note:''})
  const state = {
    settings:{theme:'light',size:'normal',counter:true},revision:0,lastExport:null,
    goals:[goal('g1',msg('Założyć ogród na balkonie')),goal('g2',msg('Przejść z plecakiem przez Bieszczady'))],
    order:['g1','g2'],sessions:[],taskOrders:{},projects:[],recovery:[],notes:[],shopping:[],weekly:{current:null,history:[]},
    tasks:[
      {...task('t1',msg('Sprawdzić rozkład pociągów')),list:'calendar',day:'2030-06-11',time:'09:00'},
      {...task('t2',msg('Potwierdzić nocleg')),goalId:'g2',list:'waiting',waiting:msg('Odpowiedź schroniska'),
        review:'2030-06-12',due:'2030-06-15'},
      {...task('t3',msg('Wybrać nasiona ziół')),goalId:'g1'},
      {...task('t4',msg('Mapa szlaków')),list:'inbox'}
    ]
  }
  // Tłumacz wyłącznie fabryczne przykłady, dopóki użytkownik ich nie zmienił.
  const examples = {
    g1:'Założyć ogród na balkonie', g2:'Przejść z plecakiem przez Bieszczady',
    t1:'Sprawdzić rozkład pociągów', t2:'Potwierdzić nocleg',
    t3:'Wybrać nasiona ziół', t4:'Mapa szlaków'
  }
  function translateExamples(previous,view) {
    for (const data of [this.state,view]) {
      for (const item of [...data.goals,...data.tasks]) {
        const original = examples[item.id]
        if (original && item.title===msg(original,previous)) item.title = msg(original)
        if (item.id==='t2' && item.waiting===msg('Odpowiedź schroniska',previous)) {
          item.waiting = msg('Odpowiedź schroniska')
        }
      }
    }
  }
  return {state,translateExamples,close(){}}
}

export async function snapshot(db,patch,revision) {
  if (patch && db.state.revision!==revision) throw new Error('conflict')
  const next = patch ? applyPatch(db.state,patch) : db.state
  validateState(next)
  db.state = structuredClone(next)
  return structuredClone(next)
}
