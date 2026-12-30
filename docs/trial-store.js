// Wpisy do próby pozostają w tej karcie. Brak połączenia z IndexedDB.
import { taskDefaults } from './planner.js'
import { validateState } from './store.js'

export async function openDatabase() {
  const created = new Date().toISOString()
  const dates = {created,modified:created,trashed:null}
  const goal = (id,title)=>({...dates,id,title,status:'active',statusAt:created,achievements:[],
    description:'',criterion:'',target:'',position:null,comments:[],history:[]})
  const task = (id,title)=>({...dates,...taskDefaults,id,title,completed:null,goalId:null,projectId:null,note:''})
  const state = {
    settings:{theme:'light',size:'normal',counter:true},revision:0,lastExport:null,
    goals:[goal('g1','Założyć ogród na balkonie'),goal('g2','Przejść z plecakiem przez Bieszczady')],
    order:['g1','g2'],sessions:[],projects:[],recovery:[],weekly:{current:null,history:[]},
    tasks:[
      {...task('t1','Sprawdzić rozkład pociągów'),list:'calendar',day:'2030-06-11',time:'09:00'},
      {...task('t2','Potwierdzić nocleg'),goalId:'g2',list:'waiting',waiting:'Odpowiedź schroniska',
        review:'2030-06-12',due:'2030-06-15'},
      {...task('t3','Wybrać nasiona ziół'),goalId:'g1'},
      {...task('t4','Mapa szlaków'),list:'inbox'}
    ]
  }
  return {state,close(){}}
}

export async function snapshot(db,patch,revision) {
  if (patch && db.state.revision!==revision) throw new Error('conflict')
  const next = patch ? {...db.state,...patch,revision:revision+1} : db.state
  validateState(next)
  db.state = structuredClone(next)
  return structuredClone(next)
}
