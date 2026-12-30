export function setupPwa(dirty) {
  const el = id => document.getElementById(id)
  const install = el('install-now')
  let promptEvent
  function installed() {
    el('install-guide').hidden = true
    el('version-label').textContent = 'Zainstalowana wersja'
    document.querySelector('.install').hidden = true
    install.hidden = true
  }
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) installed()
  window.addEventListener('appinstalled', installed)
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault()
    promptEvent = event
    install.hidden = false
  })
  install.onclick = async () => {
    if (!promptEvent) return
    install.hidden = true
    await promptEvent.prompt()
    promptEvent = null
  }

  const note = el('update-note')
  const offline = el('offline')
  const check = el('check-update')
  const network = el('network')
  const offlineNote = 'Brak sieci. Połącz się z internetem i ponownie sprawdź aktualizacje.'
  function connectivity() {
    if (navigator.onLine && note.textContent===offlineNote) note.textContent = 'Sieć jest dostępna. Możesz sprawdzić aktualizacje.'
    network.hidden = navigator.onLine
    network.textContent = navigator.onLine ? '' : 'Brak sieci. Możesz pracować lokalnie. Sprawdzanie aktualizacji wymaga połączenia.'
  }
  window.addEventListener('online',connectivity)
  window.addEventListener('offline',connectivity)
  connectivity()
  const unavailable = () => {
    offline.querySelector('span').textContent = 'Tryb offline niedostępny'
    offline.querySelector('svg').setAttribute('hidden', '')
    note.textContent = 'Otwórz aplikację przez HTTPS i sprawdź połączenie oraz miejsce na urządzeniu.'
  }
  if (!('serviceWorker' in navigator)) {
    unavailable()
    check.hidden = true
    return
  }
  let registration
  function activateUpdate() {
    if (registration.waiting) registration.waiting.postMessage('activate')
    else location.reload()
  }
  function offerUpdate() {
    el('update').hidden = false
    el('refresh').onclick = activateUpdate
    // Na ekranie aktualizacji zachowaj położenie i fokus tego samego przycisku.
    check.textContent = 'Zaktualizuj teraz'
    check.className = 'primary'
    note.textContent = 'Nowa wersja jest gotowa do zainstalowania.'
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
        else note.textContent = 'Nie pobrano aktualizacji. Poprzednia wersja pozostaje dostępna.'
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
          if (first.state === 'redundant') reject(new Error('Instalacja przerwana'))
        })
      })
    }
    if (!registration.active) throw new Error('Brak aktywnej wersji')
    await navigator.serviceWorker.ready
    offline.querySelector('span').textContent = 'Gotowa do pracy offline'
    offline.querySelector('svg').removeAttribute('hidden')
  }
  check.onclick = async () => {
    if (check.hasAttribute('aria-disabled')) return
    if (!el('update').hidden) return activateUpdate()
    if (!navigator.onLine) {
      note.textContent = offlineNote
      return
    }
    check.setAttribute('aria-disabled','true')
    note.textContent = 'Sprawdzam…'
    try {
      if (!registration?.active) await register()
      await registration.update()
      if (registration.waiting || !el('update').hidden) offerUpdate()
      else note.textContent = registration.installing ? 'Pobieram aktualizację…' : 'Masz aktualną wersję.'
    } catch { note.textContent = 'Nie udało się sprawdzić aktualizacji. Połącz się z siecią i spróbuj ponownie.' }
    finally { check.removeAttribute('aria-disabled') }
  }
  register().catch(unavailable)
}
