import { msg, preferredLanguage } from './i18n.js'
// Osobna strona zapobiega otwarciu prywatnej listy przez starszą wersję offline.
const loading = document.getElementById('loading')
const preferred = preferredLanguage()
document.documentElement.lang = preferred
loading.textContent = msg(loading.textContent,preferred)
document.title = msg(document.title,preferred)
try {
  const response = await fetch('./index.html')
  if (!response.ok) throw new Error()
  const shell = new DOMParser().parseFromString(await response.text(),'text/html')
  if (!shell.getElementById('open-trial')) throw new Error()
  const trial = document.getElementById('trial-template').content
  if (new URLSearchParams(location.search).get('practice')==='notes') {
    const steps = shell.getElementById('notebook-exercise')
    trial.querySelector('ol').replaceChildren(...Array.from(steps.children,step=>step.cloneNode(true)))
  }
  shell.getElementById('back').before(trial)
  for (const selector of ['#open-trial','[data-share]','a[href="#instalacja"]','a[href="#kopia"]',
    '#settings-backup','[data-export]','#choose','#file']) {
    for (const element of shell.querySelectorAll(selector)) element.hidden = true
  }
  shell.getElementById('settings-privacy').textContent = 'W tej próbie ustawienia i wpisy są tymczasowe.'
  shell.getElementById('capture-hint').textContent = 'Wpis zniknie po odświeżeniu próby.'
  shell.getElementById('open-trial').nextElementSibling.textContent = 'Wpisy próbne znikają po odświeżeniu.'
  for (const link of shell.querySelectorAll('#guide-faq a[hidden]')) link.replaceWith(link.textContent)
  document.body.replaceChildren(...shell.body.childNodes)
  await import('./app.js?trial')
} catch {
  loading.textContent = msg('Próba wymaga Cele 0.9 lub nowszej wersji. Sprawdź połączenie, zaktualizuj aplikację i ponownie otwórz ten adres.',preferred)
  document.body.replaceChildren(loading)
}
