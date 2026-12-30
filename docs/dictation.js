import { msg, locale } from './i18n.js'
import { icon } from './icon.js'

// Nie uruchamiamy rozpoznawania, jeśli nie można wymusić przetwarzania
// na urządzeniu. Mikrofon klawiatury użytkownik obsługuje samodzielnie.
export function setupDictation() {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
  const local = typeof Recognition?.available==='function' && 'processLocally' in Recognition.prototype
  const controls = []
  let active
  function reset(control,message='') {
    control.button.setAttribute('aria-pressed','false')
    control.caption.textContent = local ? msg('Dyktuj') : msg('Jak dyktować?')
    control.status.textContent = message
    if (active===control) active = null
  }
  function abort() {
    if (!active) return
    const engine = active.started && active.engine
    reset(active)
    if (engine) {
      // Po zamknięciu okna przeglądarka mogła już zakończyć sesję.
      try { engine.abort() } catch { /* Spóźnione wyniki pomija current(). */ }
    }
  }
  async function start(control) {
    const {field,button,caption,status,dialog} = control
    const help = msg('Stuknij mikrofon na klawiaturze urządzenia i zacznij mówić.')
    if (active===control) {
      if (!control.started) return abort()
      try {
        control.engine.stop()
      } catch {
        abort()
        status.textContent = msg('Nie udało się zakończyć dyktowania. Sprawdź tekst i spróbuj ponownie.')
      }
      return
    }
    abort()
    if (!local) {
      status.textContent = help
      field.focus()
      return
    }
    active = control
    control.started = false
    button.setAttribute('aria-pressed','true')
    caption.textContent = msg('Zatrzymaj')
    status.textContent = msg('Sprawdzam dostępność dyktowania…')
    const unavailable = msg('Lokalne dyktowanie jest niedostępne. ')+help
    let engine
    try {
      engine = new Recognition()
      control.engine = engine
      engine.lang = locale
      engine.processLocally = true
      const ready = await Recognition.available({langs:[locale],processLocally:true})
      const current = ()=>active===control && control.engine===engine && dialog.open
      if (!current()) return
      if (ready!=='available' || engine.processLocally!==true) {
        reset(control,unavailable)
        field.focus()
        return
      }
      engine.onstart = ()=>{ if (current()) status.textContent = msg('Słucham…') }
      engine.onresult = event=>{
        if (!current() || field.disabled || field.readOnly) return
        const words = event.results[event.resultIndex][0].transcript.trim()
        if (!words) return
        const before = field.value.slice(0,field.selectionStart)
        const after = field.value.slice(field.selectionEnd)
        const prefix = before && !/\s$/.test(before) ? ' ' : ''
        const suffix = after && !/^[\s.,!?]/.test(after) ? ' ' : ''
        field.setRangeText(prefix+words+suffix,field.selectionStart,field.selectionEnd,'end')
        field.dispatchEvent(new Event('input',{bubbles:true}))
        reset(control,msg('Wstawiono tekst. Sprawdź go przed zapisaniem.'))
        field.focus()
      }
      engine.onerror = event=>{
        if (!current()) return
        reset(control,event.error==='not-allowed' ? msg('Brak dostępu do mikrofonu. Sprawdź uprawnienia lub użyj klawiatury.') :
          event.error==='no-speech' ? msg('Nie rozpoznano mowy. Spróbuj ponownie.') : unavailable)
      }
      engine.onend = ()=>{ if (current()) reset(control,msg('Nie rozpoznano mowy. Spróbuj ponownie.')) }
      control.started = true
      engine.start()
    } catch {
      if (active===control && (!engine || control.engine===engine)) reset(control,unavailable)
    }
  }
  const fields = '#note-text,#shopping-text,#comment-body,#goal-form [name=title],#task-title,#task-note,#capture-text'
  for (const field of document.querySelectorAll(fields)) {
    const dialog = field.closest('dialog')
    const bar = document.createElement('div')
    bar.className = 'dictation'
    const button = document.createElement('button')
    button.type = 'button'
    const caption = document.createElement('span')
    button.append(icon('mic'),caption)
    const status = document.createElement('p')
    status.className = 'dictation-status'
    status.setAttribute('role','status')
    bar.append(button,status)
    field.closest('label').after(bar)
    const control = {field,button,caption,status,dialog}
    controls.push(control)
    button.onclick = ()=>start(control)
    field.addEventListener('input',()=>{
      if (active!==control) status.textContent = ''
    })
    dialog.addEventListener('close',()=>{
      if (active===control) abort()
      reset(control)
    })
  }
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) abort() })
  document.addEventListener('submit',abort,true)
  document.addEventListener('click',event=>{
    if (active && !active.button.contains(event.target) && event.target!==active.field) abort()
  },true)
  return {translate:()=>controls.forEach(control=>reset(control))}
}
