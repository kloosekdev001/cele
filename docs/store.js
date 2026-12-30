export const themes = {light:'Jasny', sage:'Szałwia', sepia:'Sepia', dark:'Ciemny', oled:'OLED'}
export const sizes = {normal:'Zwykły', large:'Duży', larger:'Bardzo duży'}
const schema = 1

function exactly(value, keys) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key))
}

function validated(settings) {
  if (!exactly(settings, ['theme','size']) ||
      !Object.hasOwn(themes, settings.theme) || typeof settings.theme !== 'string' ||
      !Object.hasOwn(sizes, settings.size) || typeof settings.size !== 'string') {
    throw new Error('Nieprawidłowe ustawienia.')
  }
  return settings
}

export function exportText(settings, date) {
  return JSON.stringify({app:'cele', schema, exportedAt:date, settings:validated(settings)}, null, 2)
}

export async function readBackup(file) {
  if (!/\.json$/i.test(file.name) || file.size > 65536) {
    throw new Error('Wybierz kopię Cele w formacie JSON do 64 KB.')
  }
  let copy
  try { copy = JSON.parse(await file.text()) }
  catch { throw new Error('Nie udało się odczytać pliku JSON.') }
  if (copy?.app !== 'cele') throw new Error('To nie jest kopia Cele.')
  if (copy.schema !== schema) throw new Error('Ta wersja kopii nie jest obsługiwana.')
  if (!exactly(copy, ['app','schema','exportedAt','settings']) ||
      typeof copy.exportedAt !== 'string' || !Number.isFinite(Date.parse(copy.exportedAt)) ||
      new Date(copy.exportedAt).toISOString() !== copy.exportedAt) {
    throw new Error('Nieprawidłowa struktura kopii.')
  }
  return validated(copy.settings)
}

export function openDatabase(onClose) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('cele', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('preferences')
    req.onerror = req.onblocked = () => reject(new Error('Nie można otworzyć bazy Cele.'))
    req.onsuccess = () => {
      const db = req.result
      db.onversionchange = () => { db.close(); onClose() }
      db.onclose = onClose
      resolve(db)
    }
  })
}

// Odczyt i warunkowy zapis w tej samej transakcji chronią przed utratą zmian z innej karty.
export function preferences(db, patch, revision) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('preferences', patch ? 'readwrite' : 'readonly')
    const store = tx.objectStore('preferences')
    const read = store.get('current')
    let state, reason
    read.onsuccess = () => {
      state = read.result ?? {revision:0, settings:{theme:'light', size:'normal'}, lastExport:null}
      try {
        validated(state.settings)
        if (!patch) return
        if (state.revision !== revision) throw new Error('conflict')
        state = {...state, ...patch, revision:revision + 1}
        validated(state.settings)
        store.put(state, 'current')
      } catch (error) {
        reason = error
        tx.abort()
      }
    }
    tx.onabort = () => reject(reason || tx.error)
    tx.oncomplete = () => resolve(state)
  })
}
