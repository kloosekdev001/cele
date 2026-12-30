// Każda lista ma własną stronę. Filtr i kolejność dotyczą pełnego zbioru.
const size = 50
export function pages(list,label,position = {}) {
  let index = position.index || 0, filter, items = [], build
  function controls() {
    const bar = document.createElement('div')
    bar.className = 'list-pages'
    bar.setAttribute('role','group')
    bar.setAttribute('aria-label',label)
    const button = (text,delta)=>{
      const action = document.createElement('button')
      action.type = 'button'
      action.className = 'secondary'
      action.textContent = text
      action.onclick = ()=>go(index+delta)
      return action
    }
    const select = document.createElement('select')
    select.setAttribute('aria-label','Zakres wpisów · '+label)
    select.onchange = ()=>go(select.selectedIndex)
    bar.append(select,button('Poprzednia',-1),button('Następna',1))
    return bar
  }
  const top = controls(), bottom = controls()

  function paint() {
    const count = Math.ceil(items.length/size)
    index = Math.max(0,Math.min(index,count-1))
    position.index = index
    if (count<=1) {
      top.remove()
      bottom.remove()
    } else if (!top.parentNode) {
      list.before(top)
      list.after(bottom)
    }
    if (count>1) for (const bar of [top,bottom]) {
      const [select,prev,next] = bar.children
      prev.disabled = index===0
      next.disabled = index===count-1
      const options = []
      for (let i=0;i<count;i++) {
        const range = (i*size+1)+'–'+Math.min((i+1)*size,items.length)+' z '+items.length
        options.push(new Option(range,String(i)))
      }
      select.replaceChildren(...options)
      select.selectedIndex = index
    }
    const start = index*size
    if (list.tagName==='OL') list.start = start+1
    list.replaceChildren(...items.slice(start,start+size).map((item,i)=>build(item,i)))
  }
  function go(page) {
    index = page
    paint()
    top.scrollIntoView({block:'start'})
    list.querySelector('button:not(:disabled), input:not(:disabled)')?.focus({preventScroll:true})
  }
  function render(rows,make,key) {
    if (key!==filter) index = 0
    filter = key
    items = rows
    build = make
    paint()
  }
  function reveal(id) {
    const offset = items.findIndex(item=>item.id===id)
    if (offset<0 || Math.floor(offset/size)===index) return
    index = Math.floor(offset/size)
    paint()
  }
  return {render,reveal}
}
