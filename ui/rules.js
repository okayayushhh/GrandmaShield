// Shared by the offline demo, the browser and the local assessment engine.
const Shield = (() => {
  const rules = {}
  function rule(id, weight, icon, color, title, action, why, steps) {
    rules[id] = { id, weight, icon, color, title, action, why, steps }
  }
  rule(
    'firewall',
    10,
    'wall',
    'peach',
    'Firewall',
    'Turn on your firewall',
    'A firewall helps block unwanted connections to your computer.',
    'If you use Ubuntu’s Firewall Configuration app, review the rules and turn Status on. Ask your administrator first if you use remote access, share files or use another firewall. Check the active rules with them before relying on this setting.',
  )
  rule(
    'updates',
    7,
    'refresh',
    'blue',
    'Automatic updates',
    'Enable automatic updates',
    'Get important security fixes without having to remember.',
    'In Ubuntu, open Software & Updates → Updates. Check daily and choose to download and install security updates automatically. On other systems, ask your administrator to review the automatic update schedule.',
  )
  rule(
    'lock',
    5,
    'lock',
    'purple',
    'Screen lock',
    'Set up automatic screen lock',
    'Keep your screen private when you step away.',
    'In GNOME Settings, open Privacy & Security → Screen Lock. Turn on automatic locking, set the blank screen delay to five minutes or less and lock immediately when the screen goes blank.',
  )
  rule(
    'accounts',
    12,
    'users',
    'blue',
    'Administrator accounts',
    'Review powerful accounts',
    'Only the built-in root account should have user number zero, which gives complete control.',
    'Ask a trusted administrator to check local accounts with user number zero. Never remove an account without checking who needs it.',
  )
  rule(
    'passwd',
    10,
    'users',
    'blue',
    'Account list permissions',
    'Protect the account list',
    'Other users should not be able to rewrite the list of local accounts.',
    'Ask your administrator to check ownership and write access for /etc/passwd against your system defaults.',
  )
  rule(
    'shadow',
    12,
    'lock',
    'purple',
    'Password file permissions',
    'Restrict password file access',
    'The file holding password records should have tightly limited access.',
    'Ask the administrator to review the owner, group and permissions of /etc/shadow. Do not share its contents.',
  )
  rule(
    'home',
    8,
    'folder',
    'peach',
    'Personal folder',
    'Make your home folder private',
    'Other accounts may be able to browse your personal files.',
    'In Files, open the properties of your home folder. If you do not share it, set group and other access to None. Leave permissions inside the folder unchanged.',
  )
  rule(
    'remote',
    7,
    'monitor',
    'blue',
    'Remote sign-in',
    'Review remote sign-in',
    'A remote sign-in service lets people with access use this computer from another device.',
    'If you do not use remote login, review Sharing or Remote Login in Settings with your administrator. Keep it on if you depend on it to reach this computer.',
  )
  rule(
    'aslr',
    9,
    'shield',
    'purple',
    'Memory protection',
    'Review memory protection',
    'Varying where programs store data helps make some attacks harder.',
    'Ask your administrator why full address randomization is unavailable. Some applications need special settings.',
  )
  rule(
    'links',
    6,
    'folder',
    'peach',
    'File link protection',
    'Check shared file protections',
    'Linux can restrict unsafe file links in shared locations.',
    'Have your administrator review the protected_symlinks and protected_hardlinks settings for your distribution.',
  )
  rule(
    'tmp',
    7,
    'folder',
    'blue',
    'Temporary files',
    'Protect temporary files',
    'People sharing the computer should not be able to remove one another’s temporary files.',
    'Ask the administrator to check that the shared temporary folder is owned by root and has the sticky bit set.',
  )
  rule(
    'restart',
    7,
    'refresh',
    'purple',
    'Restart after updates',
    'Restart your computer',
    'Some installed fixes only take effect after you restart.',
    'Save your work, restart when convenient, then run another scan.',
  )
  const linux = Object.keys(rules)
  rule(
    'keys',
    8,
    'folder',
    'purple',
    'Sign-in key folder',
    'Restrict your sign-in key folder',
    'Your .ssh folder can hold sensitive sign-in details.',
    'If you do not share this folder, use its properties to remove access for the group and other users.',
  )
  rule(
    'macwall',
    20,
    'wall',
    'peach',
    'Mac firewall',
    'Turn on your firewall',
    rules.firewall.why,
    'Open System Settings → Network → Firewall. Review Options and turn Firewall on. If you share services or use remote access, check with your administrator first.',
  )
  rule(
    'vault',
    20,
    'lock',
    'purple',
    'FileVault',
    'Review disk encryption',
    'FileVault adds protection for your files if the Mac is lost.',
    'Open System Settings → Privacy & Security → FileVault. Check your backup and recovery options before turning it on. Keep the recovery key somewhere safe.',
  )
  rule(
    'gate',
    20,
    'shield',
    'blue',
    'App verification',
    'Check downloaded apps',
    'Gatekeeper checks downloaded apps before they run.',
    'Open System Settings → Privacy & Security and review which downloaded apps are allowed with a trusted administrator.',
  )
  rule(
    'integrity',
    20,
    'shield',
    'purple',
    'System Integrity Protection',
    'Review system protection',
    'Your Mac can limit changes to critical system files.',
    'Ask Apple Support or your administrator to review System Integrity Protection before making changes.',
  )
  rule(
    'guest',
    10,
    'users',
    'blue',
    'Guest sign-in',
    'Review guest sign-in',
    'Guest sign-in lets other people use this Mac without your account.',
    'Open System Settings → Users & Groups → Guest User. Review Find My and sharing needs before turning guest access off.',
  )
  rule(
    'store',
    10,
    'refresh',
    'blue',
    'App Store updates',
    'Enable App Store updates',
    'Automatic updates can keep apps from the App Store up to date.',
    'Open the App Store, choose Settings and turn on Automatic Updates.',
  )
  rule(
    'macupdate', 8, 'refresh', 'blue', 'macOS update checks', 'Check for macOS updates automatically',
    'Automatic checks can let you know when Apple has released new fixes.',
    'Open System Settings → General → Software Update. Review Automatic Updates and check for available updates.',
  )
  rule(
    'macinstall', 8, 'refresh', 'blue', 'Automatic macOS installation', 'Review automatic macOS updates',
    'Checking for updates and installing them are separate settings.',
    'Open System Settings → General → Software Update. Review Automatic Updates and the option to install macOS updates. On a managed Mac, ask your administrator.',
  )
  rule(
    'macremote', 7, 'monitor', 'blue', 'Remote Login', 'Review Remote Login',
    rules.remote.why,
    'Open System Settings → General → Sharing → Remote Login. Review who needs access. Keep it enabled if you or an administrator rely on it.',
  )
  rule(
    'machome', 7, 'folder', 'peach', 'Home folder write access', 'Review who can change your files',
    'Other accounts may have permission to change the contents of your home folder.',
    'In Finder choose Go → Home, then File → Get Info. Review Sharing & Permissions with your administrator. Avoid applying changes to enclosed items.',
  )
  function summary(checks) {
    const pass = checks.filter((c) => c.state === 'pass')
    const issues = checks.filter((c) => c.state === 'issue')
    const weight = (list) => list.reduce((n, c) => n + rules[c.id].weight, 0)
    const possible = weight([...pass, ...issues])
    return {
      pass,
      issues,
      unknown: checks.filter((c) => c.state === 'unknown'),
      score: possible ? Math.round((weight(pass) * 100) / possible) : null,
    }
  }
  function demo(fixed = []) {
    const scenarios = {
      firewall: ['Ubuntu firewall is off.', 'Ubuntu firewall is on.'],
      updates: ['Automatic update schedule is off.', 'Daily updates are scheduled.'],
      lock: ['Screen stays unlocked when idle.', 'Screen locks after five minutes.'],
    }
    const evidence = {
      accounts: 'Only root has user number zero.',
      passwd: 'Only root can write the local account list.',
      shadow: 'Password file permissions are restricted.',
      home: 'Home folder permissions are private.',
      remote: 'The standard SSH services are inactive.',
      aslr: 'Full address randomization is on.',
      links: 'Both file link protections are on.',
      tmp: 'The shared temporary folder has deletion restrictions.',
      restart: 'No restart request found.',
    }
    return {
      device: 'Ubuntu Desktop',
      time: Date.now(),
      checks: linux.map((id) => {
        const issue = !!scenarios[id] && !fixed.includes(id)
        return {
          id,
          state: issue ? 'issue' : 'pass',
          evidence: scenarios[id]?.[issue ? 0 : 1] || evidence[id],
          fix: issue,
        }
      }),
    }
  }
  return { rules, linux, summary, demo }
})()
if (typeof module !== 'undefined') module.exports = Shield
