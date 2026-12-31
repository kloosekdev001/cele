import { msg } from './i18n.js'
export function setupPwa(dirty) {
  const el = id => document.getElementById(id)
  const install = el('install-now')
  let promptEvent
  function installed() {
    el('install-guide').hidden = true
    el('version-label').textContent = msg('Zainstalowana wersja')
    document.querySelector('.install').hidden = true
    install.hidden = true
  }
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) installed()
  // Gdy iOS sam rezerwuje miejsce nad aplikacją, nie dodawaj go drugi raz.
  if (navigator.standalone) {
    const measure = ()=>document.documentElement.classList.toggle('ios-full-height',innerHeight>=screen.height)
    measure()
    window.addEventListener('resize',measure)
    window.addEventListener('pageshow',measure)
  }
  window.addEventListener('appinstalled', installed)
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault()
    promptEvent = event
    install.hidden = false
  })
  install.onclick = async () => {
    if (!promptEvent) return
    install.hidden = true
    const event = promptEvent
    promptEvent = null
    el('install-error').textContent = ''
    try {
      await event.prompt()
    } catch {
      el('install-error').textContent = msg('Nie udało się otworzyć instalatora. Skorzystaj z instrukcji poniżej.')
    }
  }

  const note = el('update-note')
  const offline = el('offline')
  const check = el('check-update')
  const bell = el('update-bell')
  function showUpdateButton() {
    check.focus({preventScroll:true})
    check.scrollIntoView({block:'center'})
  }
  bell.onclick = event=>{
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (location.hash===bell.hash) showUpdateButton()
    else {
      window.addEventListener('hashchange',showUpdateButton,{once:true})
      location.hash = bell.hash
    }
  }
  const network = el('network')
  const offlineNote = () => msg('Brak sieci. Połącz się z internetem i ponownie sprawdź aktualizacje.')
  function connectivity() {
    if (navigator.onLine && note.textContent===offlineNote()) note.textContent = msg('Sieć jest dostępna. Możesz sprawdzić aktualizacje.')
    network.hidden = navigator.onLine
    network.textContent = navigator.onLine ? '' : msg('Brak sieci. Możesz pracować lokalnie. Sprawdzanie aktualizacji wymaga połączenia.')
  }
  window.addEventListener('online',connectivity)
  window.addEventListener('offline',connectivity)
  connectivity()
  const unavailable = () => {
    offline.querySelector('span').textContent = msg('Tryb offline niedostępny')
    offline.querySelector('svg').setAttribute('hidden', '')
    note.textContent = msg('Otwórz aplikację przez HTTPS i sprawdź połączenie oraz miejsce na urządzeniu.')
  }
  if (!('serviceWorker' in navigator)) {
    unavailable()
    check.hidden = true
    return
  }
  let registration
  let lastCheck = Date.now()
  // Po powrocie do zainstalowanej aplikacji sprawdź wersję bez przerywania pracy.
  function checkOnReturn() {
    if (document.hidden || !navigator.onLine || !registration?.active || !bell.hidden) return
    if (registration.waiting) return offerUpdate()
    if (registration.installing || check.hasAttribute('aria-disabled') || Date.now()-lastCheck<15*60*1000) return
    lastCheck = Date.now()
    registration.update().catch(()=>{
      note.textContent = msg('Nie udało się sprawdzić aktualizacji. Połącz się z siecią i spróbuj ponownie.')
    })
  }
  document.addEventListener('visibilitychange',checkOnReturn)
  window.addEventListener('online',checkOnReturn)
  function activateUpdate() {
    try {
      if (registration.waiting) registration.waiting.postMessage('activate')
      else location.reload()
    } catch {
      note.textContent = el('update-message').textContent = msg('Nie udało się uruchomić aktualizacji. Spróbuj ponownie.')
    }
  }
  function offerUpdate() {
    // Komunikat u góry wydłuża stronę. Jeśli użytkownik dotarł do końca,
    // zachowaj stopkę w polu widzenia bez przewijania pozostałych widoków.
    const page = document.scrollingElement
    const atEnd = bell.hidden && page.scrollTop>0 && page.scrollTop+page.clientHeight>=page.scrollHeight-1 &&
      !document.querySelector('dialog[open]')
    el('update-message').textContent = msg('Nowa wersja jest gotowa.')
    el('update').hidden = false
    bell.hidden = false
    el('refresh').onclick = activateUpdate
    // Na ekranie aktualizacji zachowaj położenie i fokus tego samego przycisku.
    check.textContent = msg('Zaktualizuj teraz')
    check.className = 'primary'
    note.textContent = msg('Nowa wersja jest gotowa do zainstalowania.')
    if (atEnd) page.scrollTop = page.scrollHeight
  }
  let controlled = !!navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (controlled && dirty()) {
      // Aktualizacja w innej karcie nie może usunąć otwartego szkicu.
      offerUpdate()
    } else if (controlled) location.reload()
    controlled = true
  })
  function watch(worker) {
    if (!worker) return
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed' && registration.active) offerUpdate()
      if (worker.state === 'redundant') {
        if (!registration.active) unavailable()
        else note.textContent = msg('Nie pobrano aktualizacji. Poprzednia wersja pozostaje dostępna.')
      }
    })
  }
  async function register() {
    registration = await navigator.serviceWorker.register('./sw.js', {scope:'./', updateViaCache:'none'})
    if (registration.waiting) offerUpdate()
    watch(registration.installing)
    registration.onupdatefound = () => watch(registration.installing)
    // Przy przerwanym pierwszym pobraniu ready może pozostać nierozstrzygnięte.
    if (!registration.active && registration.installing) {
      const first = registration.installing
      await new Promise((resolve, reject) => {
        first.addEventListener('statechange', () => {
          if (first.state === 'activated') resolve()
          if (first.state === 'redundant') reject(new Error(msg('Instalacja przerwana')))
        })
      })
    }
    if (!registration.active) throw new Error(msg('Brak aktywnej wersji'))
    await navigator.serviceWorker.ready
    offline.querySelector('span').textContent = msg('Gotowa do pracy offline')
    offline.querySelector('svg').removeAttribute('hidden')
  }
  check.onclick = async () => {
    if (check.hasAttribute('aria-disabled')) return
    if (!el('update').hidden) return activateUpdate()
    if (!navigator.onLine) {
      note.textContent = offlineNote()
      return
    }
    lastCheck = Date.now()
    check.setAttribute('aria-disabled','true')
    note.textContent = msg('Sprawdzam…')
    try {
      if (!registration?.active) await register()
      await registration.update()
      if (registration.waiting || !el('update').hidden) offerUpdate()
      else note.textContent = registration.installing ? msg('Pobieram aktualizację…') : msg('Masz aktualną wersję.')
    } catch { note.textContent = msg('Nie udało się sprawdzić aktualizacji. Połącz się z siecią i spróbuj ponownie.') }
    finally { check.removeAttribute('aria-disabled') }
  }
  register().catch(unavailable)
}
