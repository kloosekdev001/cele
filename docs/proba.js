import { msg, preferredLanguage } from './i18n.js'
// Osobna strona zapobiega otwarciu prywatnej listy przez starszą wersję offline.
const loading = document.getElementById('loading')
const preferred = preferredLanguage()
const fallback = document.getElementById('trial-fallback')
fallback.textContent = msg(fallback.textContent,preferred)
document.documentElement.lang = preferred
loading.textContent = msg(loading.textContent,preferred)
document.title = msg(document.title,preferred)
try {
  const response = await fetch('./index.html')
  if (!response.ok) throw new Error()
  const shell = new DOMParser().parseFromString(await response.text(),'text/html')
  if (!shell.getElementById('open-trial')) throw new Error()
  const trial = document.getElementById('trial-template').content
  const practice = new URLSearchParams(location.search).get('practice')
  if (practice==='organize' || practice==='notes') {
    const steps = shell.getElementById(practice==='organize' ? 'organize-exercise' : 'notebook-exercise')
    trial.querySelector('ol').replaceChildren(...Array.from(steps.children,step=>step.cloneNode(true)))
  }
  if (practice==='organize') {
    trial.querySelector('details').open = true
    trial.querySelector('summary').textContent = 'Od szybkiej notatki do celu'
    // W otwartym edytorze tło jest niedostępne. Udostępnij te same kroki w oknie.
    const help = trial.querySelector('details').cloneNode(true)
    help.id = 'practice-help'
    help.open = false
    help.querySelector('summary').textContent = 'Instrukcja ćwiczenia'
    shell.getElementById('note-heading').after(help)
    shell.getElementById('note-editor').addEventListener('close',()=>{help.open = false})
  } else trial.getElementById('practice-actions').remove()
  const exit = trial.querySelector('.exit-trial')
  shell.querySelector('#menu .spread').after(exit.cloneNode(true))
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
  for (const link of document.querySelectorAll('.exit-trial')) {
    link.onclick = event=>{
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      event.preventDefault()
      location.replace(link.href)
    }
  }
  await import('./app.js?trial')
} catch {
  loading.textContent = msg('Próba wymaga Cele 0.9 lub nowszej wersji. Sprawdź połączenie, zaktualizuj aplikację i ponownie otwórz ten adres.',preferred)
  document.body.replaceChildren(loading,fallback)
}
