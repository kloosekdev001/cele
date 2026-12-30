// Wszystkie piktogramy interfejsu korzystają z symboli w index.html.
export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  const use = document.createElementNS(svg.namespaceURI, 'use')
  svg.setAttribute('aria-hidden', 'true')
  use.setAttribute('href', '#' + name)
  svg.append(use)
  return svg
}
