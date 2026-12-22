'use strict'
const { linuxScan } = require('./engine/scan')
const { apply } = require('./engine/harden')
async function serve() {
  const input = require('node:readline').createInterface({ input: process.stdin, terminal: false })
  console.log('GS_READY')
  for await (const command of input) {
    try {
      if (command === 'stop') break
      if (command === 'home' || command === 'keys') await apply(command)
      else if (command !== 'scan') throw Error('Unsupported action')
      console.log('GS_RESULT ' + JSON.stringify(await linuxScan()))
    } catch {
      console.log('GS_ERROR')
    }
  }
}
serve()
