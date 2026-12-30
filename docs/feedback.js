import { msg } from './i18n.js'

const bar = document.getElementById('feedback')
const action = document.getElementById('undo')
const main = bar.parentElement
const trial = !!document.getElementById('trial')
let timer

export function activePanel() {
  return document.querySelector('dialog[open]:focus-within') ||
    Array.from(document.querySelectorAll('dialog[open]')).at(-1)
}

export function clearFeedback() {
  clearTimeout(timer)
  timer = null
  bar.hidden = true
  action.onclick = null
}

export function feedback(message, undo, label = msg('Cofnij')) {
  clearFeedback()
  if (!document.getElementById('error').hidden) return
  // Okno modalne wyłącza interakcję i odczyt zawartości poza nim.
  // Akcje „Cofnij” i „Otwórz projekt” dotyczą listy po zamknięciu edytora.
  const parent = undo ? main : activePanel() || main
  if (bar.parentElement !== parent) parent.append(bar)
  action.hidden = !undo
  action.textContent = undo ? label : ''
  action.onclick = undo || null
  bar.hidden = false
  const text = bar.querySelector('span')
  text.textContent = (trial ? msg('Próba · ') : '') + message
  text.scrollTop = 0
  text.style.pointerEvents = text.scrollHeight>text.clientHeight ? 'auto' : ''
  timer = setTimeout(clearFeedback, undo ? 9000 : 3500)
}

// Przy wolnym zapisie komunikat znika dopiero wraz z wynikiem transakcji.
export function saving() {
  feedback(msg('Zapisywanie…'))
  clearTimeout(timer)
  timer = null
}

// Kolejne działanie usuwa poprzednie potwierdzenie. Zostaw przycisk
// cofania i informację o trwającym zapisie do czasu ich rozstrzygnięcia.
function dismissStatus() {
  if (timer && action.hidden && !bar.hidden) clearFeedback()
}
document.addEventListener('click',dismissStatus,true)
document.addEventListener('input',dismissStatus,true)

document.addEventListener('close', event => {
  if (event.target === bar.parentElement && !event.target.open) {
    clearFeedback()
    main.append(bar)
  }
}, true)
