import { feedback } from './feedback.js'
import { msg } from './i18n.js'
import { pages } from './pages.js'
import { arrange, displayDate, isOpen, localDay, visibleIn } from './planner.js'
import { icon } from './icon.js'

const el = id => document.getElementById(id)
const labels = ['Zbierz','Zaktualizuj','Wybierz']
const descriptions = [
  'Zapisz to, co masz w głowie. Otwórz każdą sprawę ze skrzynki i zdecyduj, co z nią zrobić.',
  'Sprawdź daty, działania i oczekiwania. Uzupełnij projekty bez kroku i zajrzyj do materiałów.',
  'Wróć do pomysłów na później. Wybierz, czym chcesz się zająć w najbliższym tygodniu.'
]
function skippedText(skipped) {
  return skipped.length ? msg('Pominięte etapy — ')+skipped.map(i=>msg(labels[i])).join(', ')+'.' : msg('Wszystkie etapy ukończone.')
}
function node(tag,text) {
  const part = document.createElement(tag)
  part.textContent = text
  return part
}

export function setupWeekly({getState,save,form,projects,row,openCard}) {
  const content = el('review-content')
  const confirm = el('review-confirm')
  const next = el('review-next')
  const expanded = new Set()
  const positions = new Map()
  let busy = false, pending, lastStep

  function group(id,title,items,build,show = false) {
    const details = document.createElement('details')
    details.className = 'paper review-group'
    details.dataset.group = id
    const summary = node('summary',title+' ('+items.length+')')
    summary.append(icon('arrow'))
    details.append(summary)
    const body = document.createElement(build ? 'div' : 'ul')
    body.className = build ? 'review-links' : 'task-list'
    details.append(body)
    function populate() {
      if (!details.open || body.childElementCount) return
      if (!items.length) return body.append(node(build?'p':'li',msg('Brak wpisów.')))
      if (!positions.has(id)) positions.set(id,{})
      pages(body,title,positions.get(id)).render(items,build || (item=>row(item,'review')))
    }
    details.open = expanded.has(id) || (show && !expanded.has('closed-'+id))
    populate()
    details.ontoggle = () => {
      if (!details.isConnected) return
      populate()
      expanded.delete(details.open ? 'closed-'+id : id)
      expanded.add(details.open ? id : 'closed-'+id)
    }
    content.append(details)
  }

  function render() {
    const {weekly,tasks,goals,order,projects:all} = getState()
    const {current,history} = weekly
    const last = history.at(-1)
    const today = localDay()
    // Dni kalendarzowe liczymy niezależnie od długości doby przy zmianie czasu.
    const due = last && Date.parse(today)-Date.parse(last.day)>=7*86400000
    el('review-nudge').hidden = !current && !due
    el('review-nudge').textContent = current ? msg('Wznów przegląd · ')+msg(labels[current.step]) : msg('Czas na kolejny przegląd tygodnia')
    el('open-review').textContent = current ? msg('Wznów przegląd') : msg('Przegląd tygodnia')
    el('review-work').hidden = !current
    el('review-intro').hidden = !!current
    const record = el('review-history')
    record.hidden = !last || !!current
    if (last && !current) {
      record.replaceChildren(node('h2',msg('Ostatni przegląd')),node('p',displayDate(last.day)+' · '+skippedText(last.skipped)))
      if (due) record.append(node('p',msg('Minął tydzień. Możesz rozpocząć kolejny przegląd.')))
    }
    content.replaceChildren()
    const step = current?.step
    if (lastStep!==step) { expanded.clear(); positions.clear() }
    lastStep = step
    if (!current) return
    const inbox = tasks.filter(t=>visibleIn(t,'inbox',today))
    const blocked = step===0 && inbox.length>0
    el('review-title').textContent = msg(labels[step])
    el('review-step').textContent = msg('Etap ')+(step+1)+msg(' z 3')
    el('review-progress').value = step+1
    el('review-description').textContent = msg(descriptions[step])
    el('review-add').replaceChildren(icon('plus'),[msg('Do skrzynki'),msg('Dodaj zadanie'),msg('Dodaj pomysł')][step])
    el('review-project').hidden = step!==1
    el('review-prev').hidden = step===0
    next.replaceChildren(step===2 ? msg('Zakończ przegląd') : msg('Dalej'),icon(step===2?'check':'arrow'))
    next.disabled = blocked
    el('inbox-remains').hidden = !blocked
    if (step===0) {
      group('inbox',msg('Skrzynka'),arrange(inbox,'inbox',today),null,true)
    } else if (step===1) {
      const active = all.filter(p=>!p.closed && !p.trashed)
      const missing = p=>projects.status(p)===msg('Brak kroku')
      const dated = tasks.filter(t=>isOpen(t) && (t.day || t.due || t.review))
      const earliest = t=>[t.day,t.due,t.review].filter(Boolean).sort()[0]
      dated.sort((a,b)=>earliest(a).localeCompare(earliest(b)))
      group('missing',msg('Projekty bez kroku'),active.filter(missing),projects.button,true)
      group('projects',msg('Pozostałe projekty'),active.filter(p=>!missing(p)),projects.button)
      group('next',msg('Następne działania'),tasks.filter(t=>visibleIn(t,'next',today)))
      group('past',msg('Minione daty'),dated.filter(t=>earliest(t)<today))
      group('future',msg('Dzisiaj i później'),dated.filter(t=>[t.day,t.due,t.review].some(d=>d>=today)))
      group('waiting',msg('Czekam'),tasks.filter(t=>visibleIn(t,'waiting',today)))
      group('reference',msg('Materiały i listy kontrolne'),tasks.filter(t=>visibleIn(t,'reference',today)))
    } else {
      group('someday',msg('Kiedyś / może'),tasks.filter(t=>visibleIn(t,'someday',today)),null,true)
      const byId = new Map(goals.map(g=>[g.id,g]))
      group('goals',msg('Moje cele'),order.map(id=>byId.get(id)),goal=>{
        const link = node('button',goal.title)
        link.prepend(icon('target'))
        link.onclick = ()=>openCard(goal,false)
        return link
      })
    }
  }

  async function persist(value) {
    if (busy) return false
    busy = true
    try {
      const ok = await save(()=>({weekly:value}))
      if (!ok) {
        if (confirm.open) el('review-error').textContent = el('error').textContent
        return false
      }
      if (value.current) feedback(msg('Zapisano postęp przeglądu.'))
      if (!confirm.open && !el('przeglad').hidden) el('review-title').focus()
      return true
    } finally {busy=false}
  }
  el('start-review').onclick = () => {
    const {weekly} = getState()
    if (!weekly.current) persist({...weekly,current:{started:new Date().toISOString(),step:0,skipped:[]}})
  }
  el('review-add').onclick = () => {
    const {step} = getState().weekly.current
    form.open(null,null,['inbox','next','someday'][step],'',step===0)
  }
  el('review-project').onclick = () => form.project()
  function move(direction,skip = false) {
    if (busy) return
    const {weekly} = getState()
    const current = weekly.current
    const step = current.step+direction
    const skipped = current.skipped.filter(i=>i<step)
    if (skip) skipped.push(current.step)
    if (step<3) return persist({...weekly,current:{...current,step,skipped}})
    pending = {current,skipped}
    el('review-summary').textContent = skippedText(skipped)+msg(' Zapiszesz datę przeglądu.')
    el('review-error').textContent = ''
    confirm.showModal()
  }
  el('review-prev').onclick = () => move(-1)
  el('review-skip').onclick = () => move(1,true)
  next.onclick = () => move(1)
  el('review-return').onclick = () => confirm.close()
  confirm.oncancel = event => { if (busy) event.preventDefault() }
  el('review-finish').onclick = async () => {
    const {weekly} = getState()
    if (pending.current!==weekly.current) {
      el('review-error').textContent = msg('Przegląd zmienił się w innej karcie. Wróć i sprawdź obecny etap.')
      return
    }
    const now = new Date()
    const entry = {started:weekly.current.started,finished:now.toISOString(),day:localDay(now),skipped:pending.skipped}
    if (await persist({current:null, history:[...weekly.history,entry]})) {
      confirm.close()
      feedback(msg('Zakończono przegląd tygodnia.'))
      el('review-history').scrollIntoView({block:'nearest'})
      el('start-review').focus({preventScroll:true})
    }
  }
  return {render}
}
