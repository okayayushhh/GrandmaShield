'use strict'
// Rebuild the single-file demo from the same source used for live scans.
const fs = require('node:fs')
const path = require('node:path')
process.chdir(path.join(__dirname, '..'))
function embed(name, type) {
  return 'data:' + type + ';base64,' + fs.readFileSync('ui/' + name).toString('base64')
}
let html = fs.readFileSync('index.html', 'utf8')
const style = fs
  .readFileSync('ui/style.css', 'utf8')
  .replace('dmsans.woff2', embed('dmsans.woff2', 'font/woff2'))
const js = ['rules', 'app']
  .map((name) => fs.readFileSync('ui/' + name + '.js', 'utf8'))
  .join('\n;\n')
html = html
  .replace('<html lang="en">', '<html lang="en" data-demo>')
  .replace(
    /  <link rel="stylesheet".*\n(  <script defer.*\n){2}/,
    () => '<style>' + style + '</style>\n',
  )
  .replaceAll('ui/logo.svg', embed('logo.svg', 'image/svg+xml'))
  .replace(
    '</body>',
    () =>
      '<script>' +
      js.replace('ui/grandma.png', embed('grandma.png', 'image/png')) +
      '</script></body>',
  )
const license = fs.readFileSync('ui/OFL.txt', 'utf8')
html = html.replace('</body>', () => '<template id="font-license">' + license + '</template></body>')
fs.writeFileSync('GrandmaShield Demo.html', html)
