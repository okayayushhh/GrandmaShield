'use strict'
// The Mac hosts the UI. The guest accepts only fixed actions over its console.
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { spawn, execFile, execFileSync } = require('node:child_process')
const { createInterface } = require('node:readline')
const { createApp } = require('../server')
const cwd = path.join(os.homedir(), 'Library/Caches/GrandmaShield')
const kernel = fs.readFileSync(path.join(cwd, 'kernel'))
const start = kernel.readUInt32LE(8)
fs.writeFileSync(
  path.join(cwd, 'Image'),
  require('node:zlib').gunzipSync(kernel.subarray(start, start + kernel.readUInt32LE(12))),
)
const vm = spawn(
  path.join(cwd, 'runner'),
  [
    '--cpus',
    '2',
    '--memory',
    '768',
    '--kernel',
    'Image',
    '--initrd',
    'initrd',
    '--kernel-cmdline',
    'console=hvc0 quiet panic=-1',
    '--device',
    'virtio-rng',
    '--device',
    'virtio-serial,pty',
  ],
  { cwd },
)
let serial, waiting
const bootTimer = setTimeout(() => fail('Unable to start the Linux lab.'), 30000)
function fail(message) {
  console.error(message)
  vm.kill()
  process.exit(1)
}
function command(action) {
  return new Promise((resolve, reject) => {
    if (waiting) return reject(Error('Lab busy'))
    const timeout = setTimeout(() => fail('The Linux lab stopped responding.'), 15000)
    waiting = (result) => {
      clearTimeout(timeout)
      waiting = null
      if (result) resolve({ ...result, time: Date.now(), device: 'Linux lab · ' + result.device })
      else reject(Error('Check failed'))
    }
    fs.writeSync(serial, action + '\n')
  })
}
function handle(line) {
  if (line === 'GS_READY') {
    clearTimeout(bootTimer)
    const { server, url } = createApp(
      () => command('scan'),
      (id) => command(id),
      'lab',
    )
    server.listen(0, '127.0.0.1', () => {
      console.log(
        'Your isolated Linux lab is running. Press Control+C to close and discard changes.\n' +
          url(),
      )
      if (process.argv.includes('--open')) execFile('/usr/bin/open', [url()], () => {})
    })
  } else if (line.startsWith('GS_RESULT ')) waiting?.(JSON.parse(line.slice(10)))
  else if (line === 'GS_ERROR') waiting?.(null)
}
function connect(line) {
  const tty = line.match(/pty path: (\/dev\/ttys[0-9]+)/)?.[1]
  if (!tty || serial !== undefined) return
  execFileSync('/bin/stty', ['-f', tty, 'raw', '-echo'])
  serial = fs.openSync(tty, 'r+')
  const stream = fs.createReadStream(null, { fd: serial, autoClose: false })
  stream.on('error', () => fail('Lab connection closed.'))
  createInterface({ input: stream, crlfDelay: Infinity }).on('line', handle)
}
for (const input of [vm.stdout, vm.stderr]) createInterface({ input }).on('line', connect)
vm.on('error', (e) => fail(e.message))
vm.on('exit', () => {
  console.log('Linux lab stopped.')
  process.exit(0)
})
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => vm.kill('SIGKILL'))
process.on('exit', () => vm.kill('SIGKILL'))
