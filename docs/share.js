import { msg, language } from './i18n.js'
const el = id => document.getElementById(id)

// Odbiorca widzi instrukcję przed aktualizacjami tylko po wejściu z zaproszenia.
function openInstallation() {
  if (new URLSearchParams(location.search).get('instalacja') !== '1' || location.hash) return
  history.replaceState(null, '', location.pathname + '#instalacja')
  const guide = el('install-guide')
  el('updates').before(guide)
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
    el('install-android').before(el('install-ios'))
  }
  window.addEventListener('hashchange', () => el('updates').after(guide), {once:true})
}

export function setupSharing() {
  openInstallation()
  // Stały adres z metadanych. Nigdy nie udostępniamy bieżącego URL ani danych użytkownika.
  const base = document.querySelector('meta[property="og:url"]').content
  const description = () => [
    msg('📲 Zainstaluj Cele na telefonie'),
    msg('Zapisuj marzenia, ustalaj priorytety i wybieraj kolejne kroki. Cele to bezpłatna aplikacja do prywatnego planowania, którą stworzył Kloosek. Działa bez logowania.'),
    msg('iPhone — otwórz link w Safari.\n') + el('ios-path').textContent,
    msg('Android — otwórz link w Chrome.\n') + el('android-path').textContent,
    msg('Otwórz Cele z ikony na ekranie głównym. Gdy zobaczysz „Gotowa do pracy offline”, możesz korzystać z aplikacji bez internetu.')
  ].join('\n\n')
  const dialog = el('invitation')
  const include = el('include-description')
  const message = el('invite-message')
  const note = el('invite-note')
  const send = el('send-invite')
  const copy = el('copy-invite')
  let invitation

  function update() {
    const url = language==='en' ? base+'&lang=en' : base
    const text = description()
    el('invite-qr').src = language==='en' ? 'art/instalacja-en.png' : 'art/instalacja.png'
    invitation = include.checked ? {title:'Cele · Kloosek', text, url} : {url}
    message.value = include.checked ? text + '\n\n' + url : url
    message.rows = include.checked ? 7 : 2
    message.setSelectionRange(0,0)
    message.scrollTop = 0
    note.textContent = ''
    copy.textContent = include.checked ? msg('Kopiuj wiadomość i link') : msg('Kopiuj sam link')
  }

  for (const button of document.querySelectorAll('[data-share]')) {
    button.onclick = () => {
      if (el('menu').open) el('menu').close()
      const qr = el('invite-qr')
      if (button.dataset.share === 'qr') el('invite-hint').after(qr)
      else message.after(qr)
      include.checked = true
      send.hidden = typeof navigator.share !== 'function'
      update()
      dialog.showModal()
      dialog.scrollTop = 0
    }
  }
  el('close-invite').onclick = () => dialog.close()
  include.onchange = update
  message.onclick = () => message.select()
  copy.onclick = async () => {
    const current = invitation
    try {
      await navigator.clipboard.writeText(message.value)
      if (invitation === current) note.textContent = include.checked ? msg('Skopiowano wiadomość i link.') : msg('Skopiowano link.')
    } catch {
      if (invitation !== current || !dialog.open) return
      message.focus()
      message.select()
      message.setSelectionRange(0,message.value.length)
      note.textContent = msg('Wybierz „Kopiuj” w menu urządzenia, aby skopiować zaznaczony tekst.')
    }
  }
  send.onclick = async () => {
    const current = invitation
    note.textContent = ''
    send.disabled = true
    try {
      if (navigator.canShare && !navigator.canShare(current)) {
        note.textContent = msg('Przeglądarka nie obsługuje tej wiadomości. Użyj przycisku kopiowania.')
        return
      }
      await navigator.share(current)
      if (current === invitation) dialog.close()
    } catch (error) {
      if (current === invitation && error.name !== 'AbortError') {
        note.textContent = msg('Nie udało się otworzyć udostępniania. Użyj przycisku kopiowania.')
      }
    } finally {
      send.disabled = false
    }
  }
}
