'use strict'
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const { randomBytes } = require('node:crypto')
const { execFile } = require('node:child_process')
const { macScan, linuxScan } = require('./engine/scan')
const { apply } = require('./engine/harden')
const { describe, textReport } = require('./engine/report')
const platform = process.platform
const localScan = platform === 'linux' ? linuxScan : macScan
const files = new Map(
  [
    'index.html',
    'ui/app.js',
    'ui/rules.js',
    'ui/style.css',
    'ui/grandma.png',
    'ui/dmsans.woff2',
    'ui/logo.svg',
  ].map((name) => ['/' + name, name]),
)
files.set('/', 'index.html')
const types = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css',
  png: 'image/png',
  woff2: 'font/woff2',
  svg: 'image/svg+xml',
}

function createApp(
  scan = localScan,
  harden = apply,
  profile = platform,
) {
  const token = randomBytes(32).toString('hex')
  let busy = false
  const host = () => '127.0.0.1:' + server.address().port
  const server = http.createServer(async (req, res) => {
    const end = (status, body = '') => {
      res.statusCode = status
      res.end(body)
    }
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'",
    )
    if (req.headers.host !== host()) return end(403)
    const file = files.get(req.url)
    if (req.method === 'GET' && file) {
      res.setHeader('Content-Type', types[file.split('.').pop()])
      return fs.readFile(path.join(__dirname, file), (err, data) =>
        err ? end(404) : end(200, data),
      )
    }
    if (
      req.method !== 'POST' ||
      req.headers.origin !== 'http://' + host() ||
      req.headers['x-shield-key'] !== token
    )
      return end(403)
    const fix = req.url.match(/^\/fix\/(home|keys|lock)$/)?.[1]
    if (!fix && req.url !== '/scan') return end(404)
    if (fix && profile === 'darwin') return end(403)
    if (busy) return end(409)
    busy = true
    try {
      let report = await scan()
      if (fix) {
        if (!report.checks.some((c) => c.id === fix && c.state === 'issue' && c.fix))
          return end(409)
        try {
          await harden(fix)
        } catch {
          return end(422)
        }
        report = await scan()
        if (!report.checks.some((c) => c.id === fix && c.state === 'pass')) return end(422)
      }
      res.setHeader('Content-Type', 'application/json')
      end(200, JSON.stringify({ ...report, platform: profile, source: profile === 'lab' ? 'lab' : 'live' }))
    } catch {
      end(500)
    } finally {
      busy = false
    }
  })
  return { server, url: () => 'http://' + host() + '/#' + profile + '-' + token }
}
async function main(args) {
  if (!['linux', 'darwin'].includes(platform) || process.getuid() === 0)
    throw Error('Run from a regular macOS or Linux account without sudo.')
  if (args.length > 1 || !['--open', '--scan', '--json', '--no-open'].includes(args[0] ?? '--no-open'))
    throw Error('Use --open, --no-open, --scan or --json.')

  const headless = platform === 'linux' && !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY
  if (args[0] === '--scan' || args[0] === '--json' || (headless && args[0] === '--open')) {
    const report = describe(await localScan(), platform)
    console.log(args[0] === '--json' ? JSON.stringify(report, null, 2) : textReport(report))
    return
  }

  const { server, url } = createApp()
  const listen = (port) => server.listen(port, '127.0.0.1')
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') listen(0)
    else {
      console.error('GrandmaShield could not start the dashboard. Try sh start.sh --scan.')
      process.exitCode = 1
    }
  })
  server.on('listening', () => {
    console.log('GrandmaShield is running. Open this private link on this computer:\n' +
      url() + '\nPress Control+C to stop.')
    if (args[0] === '--open')
      execFile(platform === 'darwin' ? '/usr/bin/open' : '/usr/bin/xdg-open', [url()], (err) => {
        if (err) console.error('Open the link above manually or run sh start.sh --scan for a terminal report.')
      })
  })
  listen(43821)
}
if (require.main === module)
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
module.exports = { createApp }
