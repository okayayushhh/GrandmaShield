'use strict'
const fs = require('node:fs/promises')
const os = require('node:os')
const { execFile } = require('node:child_process')
const { promisify } = require('node:util')
const execute = promisify(execFile)
const { linux } = require('../ui/rules')

async function run(file, ...args) {
  try {
    const { stdout } = await execute(file, args, {
      timeout: 3500,
      maxBuffer: 512 * 1024,
      env: { ...process.env, PATH: '/usr/sbin:/usr/bin:/sbin:/bin', LC_ALL: 'C' },
    })
    return stdout.trim()
  } catch {
    return null
  }
}
const read = (path) =>
  fs
    .readFile(path, 'utf8')
    .then((s) => s.trim())
    .catch(() => null)
const stat = (path) => fs.lstat(path).catch(() => null)
const unknown = (evidence) => ({
  state: 'unknown',
  evidence: evidence || 'This setting was unavailable or requires administrator access.',
})
const result = (ok, evidence, fix = false) => ({
  state: ok ? 'pass' : 'issue',
  evidence,
  fix: !ok && fix,
})
const mode = (s) => (s.mode & 0o7777).toString(8).padStart(4, '0')

async function folderStatus(path, uid) {
  const s = await stat(path)
  if (!s?.isDirectory() || s.uid !== uid || s.mode & 0o7000)
    return unknown(
      'This folder is unavailable, linked, specially configured or owned by someone else.',
    )
  return result(
    !(s.mode & 0o077),
    'Folder permissions: ' + mode(s) + '.',
    uid !== 0 && (s.mode & 0o700) === 0o700,
  )
}

const settings = [
  ['org.gnome.desktop.screensaver', 'lock-enabled', 'true'],
  ['org.gnome.desktop.screensaver', 'lock-delay', '0'],
  ['org.gnome.desktop.session', 'idle-delay', '300'],
]
const gsettings = (cmd, i, ...args) =>
  run('/usr/bin/gsettings', cmd, ...settings[i].slice(0, 2), ...args)
async function lockValues() {
  const values = await Promise.all(settings.map((_, i) => gsettings('get', i)))
  if (!/^(true|false)$/.test(values[0]) || !values.slice(1).every((v) => /^uint32 \d+$/.test(v)))
    return null
  return values.map((v) => v.replace('uint32 ', ''))
}
function meetsLockPolicy(v, i) {
  return i === 2 ? Number(v) > 0 && Number(v) <= 300 : v === settings[i][2]
}

async function firewall() {
  const [ufw, firewalld, config, active] = await Promise.all([
    run('/usr/sbin/ufw', 'status'),
    run('/usr/bin/firewall-cmd', '--state'),
    read('/etc/ufw/ufw.conf'),
    run('/usr/bin/systemctl', 'is-active', 'ufw.service'),
  ])
  if (firewalld === 'running')
    return result(true, 'The firewalld service is running. Individual rules were not inspected.')
  if (/^Status: active/m.test(ufw))
    return result(true, 'UFW reports active. Individual rules were not inspected.')
  if (/^Status: inactive/m.test(ufw))
    return result(false, 'UFW reports inactive. Other filters may still be present.')
  if (/^ENABLED=yes$/m.test(config) && active === 'active')
    return result(
      true,
      'UFW startup is enabled and its service is active. Live rules require an administrator.',
    )
  if (/^ENABLED=no$/m.test(config))
    return result(false, 'UFW startup is disabled. Other filters may still be present.')
  return unknown('Could not confirm UFW or firewalld. Another firewall may be in use.')
}
async function updates() {
  const cfg = await run('/usr/bin/apt-config', 'dump')
  if (cfg === null) return unknown('This check supports the APT automatic update schedule.')
  const interval = (key) =>
    cfg
      .split('\n')
      .find((l) => l.startsWith('APT::Periodic::' + key + ' '))
      ?.split('"')[1]
  const daily = (key) => ['1', 'always'].includes(interval(key))
  const installed = await stat('/usr/bin/unattended-upgrade')
  const ok =
    installed &&
    interval('Enable') !== '0' &&
    daily('Update-Package-Lists') &&
    daily('Unattended-Upgrade')
  return result(
    ok,
    ok
      ? 'APT is configured for daily unattended updates. Installation history was not checked.'
      : 'Daily unattended APT updates are not fully configured.',
  )
}
async function remote() {
  const states = await Promise.all(
    ['ssh.service', 'sshd.service', 'ssh.socket', 'sshd.socket'].map((s) =>
      run('/usr/bin/systemctl', 'show', '--property=ActiveState', '--value', s),
    ),
  )
  if (states.includes('active'))
    return result(false, 'A standard SSH service or socket is active. This may be intentional.')
  if (states.every((s) => ['inactive', 'failed'].includes(s)))
    return result(true, 'The standard SSH services and sockets are inactive.')
  return unknown('Could not confirm the status of the standard systemd SSH services.')
}
async function linuxScan(home = os.userInfo().homedir, uid = process.getuid()) {
  const probes = {
    firewall,
    updates,
    remote,
    async lock() {
      if (!/gnome/i.test(process.env.XDG_CURRENT_DESKTOP))
        return unknown('Automatic screen lock checks require a GNOME desktop session.')
      const v = await lockValues()
      if (!v) return unknown()
      const writable = await Promise.all(settings.map((_, i) => gsettings('writable', i)))
      return result(
        v.every(meetsLockPolicy),
        'GNOME lock: ' +
          (v[0] === 'true' ? 'on' : 'off') +
          '. Screen blanking: ' +
          (v[2] === '0' ? 'off' : v[2] + ' seconds') +
          '. Lock delay: ' +
          v[1] +
          ' seconds.',
        uid !== 0 && writable.every((s, i) => s === 'true' || meetsLockPolicy(v[i], i)),
      )
    },
    async accounts() {
      const users = await read('/etc/passwd')
      if (!users) return unknown()
      const admins = users.split('\n').filter((line) => line.split(':')[2] === '0')
      const ok = admins.length === 1 && admins[0].startsWith('root:')
      return result(
        ok,
        ok
          ? 'Only root has user number zero in the local account list.'
          : 'Unexpected local accounts with user number zero. Count: ' + admins.length + '.',
      )
    },
    async passwd() {
      const s = await stat('/etc/passwd')
      return s?.isFile()
        ? result(
            s.uid === 0 && !(s.mode & 0o022),
            'Account list permissions: ' + mode(s) + '. Owner ID: ' + s.uid + '.',
          )
        : unknown()
    },
    async shadow() {
      const s = await stat('/etc/shadow')
      if (!s?.isFile()) return unknown()
      const group = (await read('/etc/group'))
        ?.split('\n')
        .find((l) => l.startsWith('shadow:'))
        ?.split(':')[2]
      const allowed = (s.mode & 0o040) === 0 || s.gid === 0 || String(s.gid) === group
      return result(
        s.uid === 0 && !(s.mode & 0o7137) && allowed,
        'Password file permissions: ' + mode(s) + '. Only metadata was checked.',
      )
    },
    home: () => folderStatus(home, uid),
    keys: () => folderStatus(home + '/.ssh', uid),
    async aslr() {
      const v = await read('/proc/sys/kernel/randomize_va_space')
      return v === null
        ? unknown()
        : result(v === '2', 'Address randomization setting: ' + v + ' (full protection is 2).')
    },
    async links() {
      const v = await Promise.all(
        ['hardlinks', 'symlinks'].map((k) => read('/proc/sys/fs/protected_' + k)),
      )
      return v.includes(null)
        ? unknown()
        : result(
            v.every((k) => k === '1'),
            'Hard link and symbolic link restrictions: ' + v.join(', ') + ' (1 means on).',
          )
    },
    async tmp() {
      const s = await stat('/tmp')
      return s?.isDirectory()
        ? result(
            s.uid === 0 && !!(s.mode & 0o1000),
            'Temporary folder permissions: ' + mode(s) + '. Owner ID: ' + s.uid + '.',
          )
        : unknown()
    },
    async restart() {
      if (!(await stat('/etc/debian_version')))
        return unknown('This check uses the Debian and Ubuntu restart request file.')
      try {
        await fs.stat('/run/reboot-required')
        return result(false, 'The system has requested a restart.')
      } catch (e) {
        return e.code === 'ENOENT' ? result(true, 'No restart request file found.') : unknown()
      }
    },
  }
  const ids = [...linux]
  if (await stat(home + '/.ssh')) ids.push('keys')
  const release = await read('/etc/os-release')
  const device = release?.match(/^PRETTY_NAME="?([^"\n]+)/m)?.[1]?.replace(/[\x00-\x1f\x7f-\x9f]/g, '').slice(0, 100) || 'Linux'
  const checks = await Promise.all(
    ids.map(async (id) => ({ id, ...(await probes[id]().catch(() => unknown())) })),
  )
  return { device, checks, time: Date.now() }
}
// Only an explicit "service missing" message counts as an unloaded daemon.
// A failed command or permission error is not a pass.
async function macRemote() {
  try {
    const { stdout } = await execute('/bin/launchctl', ['print', 'system/com.openssh.sshd'], {
      timeout: 3500, maxBuffer: 128 * 1024, env: { ...process.env, LC_ALL: 'C' },
    })
    if (stdout.includes('com.openssh.sshd'))
      return result(false, 'The built-in remote login service is loaded. This may be intentional.')
  } catch (e) {
    if (/Could not find service "com\.openssh\.sshd" in domain for system/.test(e.stderr))
      return result(true, 'The built-in remote login service is not loaded.')
  }
  return unknown('Could not verify the built-in remote login service.')
}

async function macHome(home, uid) {
  const s = await stat(home)
  if (!s?.isDirectory() || s.uid !== uid) return unknown('Your home folder could not be verified.')
  return result(!(s.mode & 0o022), 'Home folder permissions: ' + mode(s) +
    '. Checked group and other write permissions. Additional access lists were not inspected.')
}

async function macScan(probe = run) {
  const defaults = (domain, key) => [
    '/usr/bin/defaults',
    'read',
    '/Library/Preferences/' + domain,
    key,
  ]
  const probes = [
    [
      'macwall',
      ['/usr/libexec/ApplicationFirewall/socketfilterfw', '--getglobalstate'],
      /State = [12]\)/,
      /State = 0\)/,
      'Firewall',
    ],
    [
      'vault',
      ['/usr/bin/fdesetup', 'status'],
      /^FileVault is On\./,
      /^FileVault is Off\./,
      'FileVault',
    ],
    [
      'gate',
      ['/usr/sbin/spctl', '--status'],
      /^assessments enabled/,
      /^assessments disabled/,
      'Gatekeeper',
    ],
    [
      'integrity',
      ['/usr/bin/csrutil', 'status'],
      /status: enabled\./,
      /status: disabled\./,
      'System Integrity Protection',
    ],
    ['guest', defaults('com.apple.loginwindow', 'GuestEnabled'), /^0$/, /^1$/, 'Guest access'],
    [
      'store',
      defaults('com.apple.commerce', 'AutoUpdate'),
      /^1$/,
      /^0$/,
      'Automatic updating for App Store apps',
    ],
    [
      'macupdate', ['/usr/sbin/softwareupdate', '--schedule'],
      /^Automatic checking for updates is turned on\.?$/i,
      /^Automatic checking for updates is turned off\.?$/i,
      'Automatic checking for macOS updates',
    ],
    [
      'macinstall', defaults('com.apple.SoftwareUpdate', 'AutomaticallyInstallMacOSUpdates'),
      /^1$/, /^0$/, 'The automatic macOS installation preference',
    ],
  ]
  const checks = await Promise.all(
    probes.map(async ([id, args, good, bad, name]) => {
      const v = await probe(...args)
      const ok = good.test(v)
      return {
        id,
        ...(ok || bad.test(v)
          ? result(ok, name + (ok !== (id === 'guest') ? ' is on.' : ' is off.'))
          : unknown()),
      }
    }),
  )
  const { homedir, uid } = os.userInfo()
  checks.push({ id: 'macremote', ...(await macRemote()) })
  checks.push({ id: 'machome', ...(await macHome(homedir, uid)) })
  const version = await probe('/usr/bin/sw_vers', '-productVersion')
  const device = /^\d+(?:\.\d+)*$/.test(version) ? 'macOS ' + version : 'macOS'
  return { device, checks, time: Date.now() }
}
module.exports = {
  linuxScan,
  macScan,
  folderStatus,
  settings,
  gsettings,
  lockValues,
  meetsLockPolicy,
}
