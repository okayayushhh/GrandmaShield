'use strict'
const fs = require('node:fs/promises')
const { constants } = require('node:fs')
const os = require('node:os')
const { settings, lockValues, gsettings, meetsLockPolicy } = require('./scan')

// Open the directory once. A path swap after the ownership check cannot
// redirect fchmod. Never add a permission or change files inside the folder.
async function restrictDirectory(path, uid) {
  const fd = await fs.open(path, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW)
  try {
    const s = await fd.stat()
    if (s.uid !== uid || uid === 0 || (s.mode & 0o7700) !== 0o700)
      throw Error('Unsupported directory')
    await fd.chmod(s.mode & 0o700)
    if ((await fd.stat()).mode & 0o077) throw Error('Verification failed')
  } finally {
    await fd.close()
  }
}

async function secureLock(get = lockValues, set = gsettings) {
  const before = await get()
  if (!before) throw Error('Cannot read settings')
  const changed = []
  try {
    for (let i = 0; i < settings.length; i++) {
      if (meetsLockPolicy(before[i], i)) continue
      if ((await set('set', i, settings[i][2])) === null) throw Error('Setting unavailable')
      changed.push(i)
    }
    if (!(await get())?.every(meetsLockPolicy)) throw Error('Verification failed')
  } catch (e) {
    for (const i of changed.reverse()) {
      if ((await get())?.[i] === settings[i][2]) await set('set', i, before[i])
    }
    throw e
  }
}
async function apply(id) {
  if (process.platform !== 'linux' || process.getuid() === 0) throw Error('Unsupported session')
  const { homedir, uid } = os.userInfo()
  if (id === 'lock') return secureLock()
  if (id === 'home' || id === 'keys')
    return restrictDirectory(id === 'home' ? homedir : homedir + '/.ssh', uid)
  throw Error('No automatic fix')
}
module.exports = { apply, secureLock, restrictDirectory }
