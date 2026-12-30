import { feedback } from './feedback.js'
import { msg, locale, language } from './i18n.js'
import { localDay } from './planner.js'
const el = id => document.getElementById(id)
const finish = el('finish')
const reading = el('reading')
export function setupReading(getState, save, openCard) {
  let session, pending = false, anchor
  function enter() {
    session = {id:crypto.randomUUID(), started:new Date().toISOString()}
    el('session-error').textContent = ''
    anchor = null
    const state = getState()
    if (state) render(new Map(state.goals.map(goal=>[goal.id,goal])))
  }

  function counter() {
    const state = getState()
    if (!state) return
    const enabled = state.settings.counter && state.order.length > 0
    el('day-count').hidden = el('list-counter').hidden = el('rhythm').hidden = !enabled
    if (!enabled) return
    const day = localDay(new Date())
    const today = state.sessions.filter(item => item.day === day)
    const n = today.length
    const label = msg('Dziś ') + Math.min(n,3) + msg(' z 3') + (n > 3 ? ' (+' + (n-3) + ')' : '')
    el('day-count').textContent = label
    el('list-counter').textContent = label
    const times = today.map(item => new Date(item.finished).toLocaleTimeString(locale,{timeStyle:'short'}))
    for (const [index,slot] of Array.from(el('periods').children).entries()) {
      slot.classList.toggle('completed', index < n)
      slot.textContent = times[index] || (language==='en' ? msg('Przegląd')+' '+(index+1) : (index+1)+'. przegląd')
    }
    el('completed-times').hidden = n <= 3
    el('completed-times').textContent = n > 3 ? msg('Dodatkowe przeglądy o ') + times.slice(3).join(', ') : ''
  }

  function render(byId) {
    const {order} = getState()
    reading.replaceChildren()
    if (el('czytanie').hidden) return counter()
    for (const id of order) {
      const row = document.createElement('p')
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = byId.get(id).title
      button.onclick = () => {
        anchor = {id, index:order.indexOf(id), top:button.getBoundingClientRect().top}
        openCard(byId.get(id),false)
      }
      row.append(button)
      reading.append(row)
    }
    el('empty-reading').hidden = !!order.length
    finish.hidden = !order.length
    counter()
  }

  function resume() {
    if (!anchor || el('czytanie').hidden) return
    const {order} = getState()
    const index = order.indexOf(anchor.id)
    const row = reading.children[index < 0 ? Math.min(anchor.index,order.length-1) : index]
    const button = row?.firstElementChild
    if (button) {
      button.focus({preventScroll:true})
      window.scrollBy(0,button.getBoundingClientRect().top-anchor.top)
    } else el('empty-reading').querySelector('button').focus()
    anchor = null
  }

  finish.onclick = async () => {
    if (pending || !session || !getState().order.length || el('czytanie').hidden) return
    const now = new Date()
    const entry = {...session, finished:now.toISOString(), day:localDay(now)}
    pending = finish.disabled = true
    try {
      const ok = await save(() => {
        const {sessions} = getState()
        return {sessions:sessions.some(s => s.id === entry.id) ? sessions : [...sessions,entry]}
      })
      if (!ok) {
        el('session-error').textContent = el('error').textContent
      } else if (session?.id === entry.id && !el('czytanie').hidden) {
        session = null
        window.addEventListener('hashchange', () => feedback(msg('Zapisano przegląd celów.')), {once:true})
        location.hash = 'marzenia'
      }
    } finally { pending = finish.disabled = false }
  }
  return {enter, render, resume, counter}
}
