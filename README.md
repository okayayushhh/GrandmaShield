# GrandmaShield

GrandmaShield is a local security checkup for **macOS and Linux**. It inspects the computer you run it on, explains the results and suggests next steps in plain language. Scanning is read-only. On Linux you can also approve selected changes one at a time.

**[Download the project ZIP](https://github.com/okayayushhh/GrandmaShield/archive/refs/heads/main.zip)** · [Technical guide](docs/Technical-Guide.md) · [Presentation](docs/GrandmaShield.pdf) · [Rehearsal guide](docs/GrandmaShield-Team-Guide.pdf)

## Team resources

| Goal | Where to start |
| --- | --- |
| Run a real check | [Download and run](#download-and-run) on your own Mac or Linux computer |
| Understand the project | [Technical guide](docs/Technical-Guide.md) with architecture, scoring, evidence, recovery, testing and limitations |
| Present the project | [Editable PowerPoint with speaker notes](docs/GrandmaShield.pptx) or [slides in PDF](docs/GrandmaShield.pdf) |
| Rehearse together | [Editable Word guide](docs/GrandmaShield-Team-Guide.docx) or [printable PDF](docs/GrandmaShield-Team-Guide.pdf) with timings, handoffs and panel questions |
| Show the software | [Three-minute walkthrough](PRESENTATION.md) or open [GrandmaShield Demo.html](GrandmaShield%20Demo.html) from the extracted folder for a simulation |

<details>
<summary>See the Linux lab dashboard before both folder changes</summary>

![The disposable Ubuntu lab showing a score of 66, four findings and three unverified settings](docs/images/linux-lab.png)

[View the result after both changes and a fresh scan](docs/images/linux-rescan.png)

</details>

## Download and run

1. On GitHub choose **Code → Download ZIP**. Extract the entire folder.
2. **Mac** — double-click **Start.command**. If the launcher cannot be opened, review the source and use the terminal command below from the extracted folder.
3. **Linux** — open the extracted folder in your file manager, choose **Open in Terminal** and run the same command.

```sh
sh start.sh
```

The dashboard opens in your default browser and scans your computer immediately. Look for **This Mac** or **Live Linux**, your operating system and the number of verified settings. Keep the terminal open. Press **Control+C** there to stop. If the browser doesn't open, copy the full private link from the terminal. Don't share it.

On a Mac, you can open Terminal in the extracted folder by selecting the folder in Finder and using **Services → New Terminal at Folder** in its context menu. The shell command also works if extracting the ZIP removed executable permissions.

**First launch** uses Node.js 22 or newer if installed. Otherwise the launcher downloads a pinned Node.js 24 runtime from [nodejs.org](https://nodejs.org/en/download) to your account, checks the [published SHA-256 digest](https://nodejs.org/dist/v24.24.0/SHASUMS256.txt) before unpacking and caches the binary and its license. This requires internet access, tar, curl or wget, and shasum or sha256sum. The cache is under `~/Library/Caches/GrandmaShield` on macOS and `$XDG_CACHE_HOME/GrandmaShield` (usually `~/.cache/GrandmaShield`) on Linux. No npm installation, administrator password or ChatGPT account is required.

The download supports Apple silicon and Intel Macs, and ARM64 and x86-64 Linux with compatible glibc. For other Linux environments, install a supported Node.js LTS build for the system. Use a regular account without sudo. Once the runtime is available you can scan offline. Use `GRANDMASHIELD_OFFLINE=1 sh start.sh` to prohibit a runtime download.

### Terminal reports

| Command | Result |
| --- | --- |
| `sh start.sh --scan` | Print the score, evidence and recommendations, then exit. |
| `sh start.sh --json` | Write the live results as JSON to standard output. |
| `sh start.sh --no-open` | Start the dashboard and print a private link without opening a browser. |
| `sh start.sh --help` | Show launch options. |

On Linux without a graphical session the default command prints the text report. Both report commands work without a browser or running server. A successful scan exits with status zero even when findings need review. Inspect `needsAttention`, `unverified` and `score` in JSON. A null score means no checks could be verified.

### Demo and classroom use

For sample results, open **GrandmaShield Demo.html** in the extracted folder, or switch modes from the live dashboard. Opening a web page alone cannot inspect the operating system. **Linux Lab.command** starts a separate, temporary Linux computer on an Apple silicon Mac. See [the presentation guide](PRESENTATION.md).

## How to use it

1. Check the top-right label. **Demo mode** is simulated, **Linux lab** is a temporary virtual machine, **Live Linux** checks the current computer and **This Mac** is read-only.
2. Select **Run a scan**. Open **Review fix** for an explanation. On Linux, **Apply fix** modifies the specified setting in your account. Review possible effects on sharing before continuing. Where only instructions appear, you can follow them and rescan.
3. Use **All checks** to filter results, inspect evidence and **Save report** as a text file. The report contains configuration details. Review it before sharing.
4. **History** shows up to 50 summaries per mode and browser origin. A different port or browser starts a separate history. The lab uses a new port each session. If storage is disabled the app uses memory for this visit. Clear site data to remove history. **Reset demo** only restores the sample checks and clears their history.

## What adapts to the computer

The Linux target is a personal Ubuntu or Debian desktop, with GNOME for screen lock changes. Other Linux systems can return partial results. Missing services, unreadable configuration and unsupported desktops can leave checks unverified. The framework looks for available evidence instead of requiring administrator rights.

| Linux check | Weight | Evidence and response |
| --- | ---: | --- |
| Firewall | 10 | UFW status, firewalld state or UFW startup configuration and systemd state. Guided review. Does not evaluate packet filtering rules. |
| Automatic updates | 7 | APT configuration and unattended-upgrade program. Looks for daily schedules. Does not check installed patch levels or confirm successful timer runs. |
| Screen lock | 5 | GNOME lock-enabled, lock-delay and idle-delay. Can enable locking, set the lock delay to zero and set up to five minutes of inactivity. Keeps a shorter timeout. |
| Administrator accounts | 12 | Checks the local account list for exactly one UID 0 entry named root. Does not audit every sudo or directory-service entitlement. |
| Account list | 10 | Checks ownership and group/other write permissions of /etc/passwd. |
| Password file | 12 | Checks /etc/shadow metadata only, including permitted group read access. Never reads password hashes. |
| Personal folder | 8 | Checks the user’s own directory. Can restrict a supported folder to owner access. |
| Remote sign-in | 7 | Looks at standard SSH systemd services and sockets. Active access prompts review because it may be intentional. |
| Memory protection | 9 | Checks for full Linux address space randomization. |
| File links | 6 | Reads both Linux protected link switches. |
| Temporary files | 7 | Checks /tmp ownership and sticky bit. |
| Restart request | 7 | Checks the Debian/Ubuntu restart marker. |
| Sign-in key folder | 8 | Only included when ~/.ssh is detected. Can restrict the folder to owner access. No keys are read. |

### macOS checks

The Mac adapter reads ten settings and offers guided steps. The Mac API rejects all fix requests. The weights below apply only to the Mac score.

| Setting | Weight | What the scan verifies |
| --- | ---: | --- |
| Firewall | 20 | Application firewall global state |
| FileVault | 20 | Reported disk protection state |
| Gatekeeper | 20 | Downloaded app verification status |
| System Integrity Protection | 20 | Explicit enabled or disabled status |
| Guest sign-in | 10 | Guest access preference |
| App Store updates | 10 | App Store auto-update preference |
| macOS update checks | 8 | Reported update check schedule |
| Automatic macOS installation | 8 | Automatic installation preference |
| Remote Login | 7 | Whether the built-in SSH service is loaded by launchd |
| Home folder write access | 7 | Whether group or other users have the write permission bit |

A preference may be absent, subject to management policy or different from the effective setting. A missing or unrecognized answer is unverified. These checks do not confirm installed patch versions, evaluate macOS access control lists or inspect personal file contents.

### Scoring

The score is the rounded percentage of verified check weight that passed. Unverified checks stay visible and are excluded from both totals. If nothing can be verified, no numerical score is given. The 12 standard Linux checks total 100 weight points. An existing sign-in key folder adds eight points to the denominator before normalization. The offline demo starts with 78 points out of 100. Its firewall, update and screen lock examples carry 10, 7 and 5 points.

These weights are design choices for a university prototype. The score measures selected settings. It cannot estimate the probability of compromise, certify compliance or rule out malware. Scores from different environments may cover different checks.

## Security boundaries and recovery

- The scan uses fixed local OS tools. No results are uploaded. The web service listens on 127.0.0.1 and validates the host, origin and a random launch key for API requests. It serves an explicit file list and accepts only fixed actions. Scan results and reports are processed locally. The browser stores summaries, including timestamps and scores.
- A live fix requires a fresh finding, explicit selection and a successful recheck. The engine accepts no arbitrary shell instructions or file paths from the browser. Privileged, service and network changes remain guided.
- Folder fixes require an ordinary directory owned by the signed-in user, full owner permissions and no special mode bits. The engine opens the directory without following a final symlink, verifies the descriptor, and removes only group and other mode bits. It does not recursively modify files. POSIX ACLs or network filesystems may have additional effects. Avoid this action on deliberately shared folders.
- Save the initial report to record previous settings. Restore intended folder access using the folder’s **Properties → Permissions** if sharing is interrupted. Ask an administrator for help with managed folders or ACLs. Use **Settings → Privacy & Security → Screen Lock** to restore earlier GNOME preferences. The engine attempts to restore earlier writes if a multi-setting change fails. Always rescan after a failure.

## Apple silicon Linux lab

The optional lab requires a compatible macOS version with virtualization support. It boots an Ubuntu 24.04.4 Base user space with an Alpine 6.12 ARM64 kernel using [vfkit](https://github.com/crc-org/vfkit). It uses 768 MiB of guest RAM, two virtual CPUs, a temporary memory filesystem, no network adapter and no mounted Mac folders. A local serial channel sends only scan and folder actions to a regular Linux user. The browser runs on the Mac. The two empty test folders intentionally start at 0755. Closing the launcher discards all guest changes.

The launcher builds the guest from the current source. First use on a new Mac downloads about 135 MB of pinned artifacts into `~/Library/Caches/GrandmaShield` and verifies SHA-256 hashes. Allow around 700 MB of free disk space during preparation. The cache can be removed when the lab is stopped. If a download disappears or a vendor replaces a file, preparation stops on verification failure. Use the offline demo or a normal Linux installation until the source and checksum have been reviewed. The lab is headless and has no GNOME session, systemd service manager or supported firewall installation. It deliberately shows three unverified checks.

## Developer notes

| File | Purpose |
| --- | --- |
| start.sh, scripts/runtime.sh | OS selection and verified runtime setup |
| engine/report.js | Read-only text and JSON output |
| engine/scan.js | Read-only Linux and Mac probes |
| engine/harden.js | Allowlisted Linux changes, permission safeguards and GNOME rollback |
| ui/rules.js | Plain-language recommendations, scoring and demo fixture |
| ui/app.js, ui/style.css, index.html | Responsive dashboard, dialogs, history and export |
| server.js | Loopback server, API checks and post-change verification |
| lab/ | Guest preparation, guest entry point and Mac controller |
| tests/ | Built-in Node test suite |

With Node.js on PATH, run `node --test tests/*.test.js` as an ordinary user. The GitHub Actions workflow runs tests on macOS and Ubuntu with Node.js 22, 24 and 26. The suite checks scoring, unknown values, a temporary directory, symlink and ownership safeguards, mocked GNOME changes, a real read-only platform scan, API restrictions and verification. Rebuild the portable HTML with `node scripts/build-demo.js` after editing the UI. The website assets are included locally. DM Sans is under the [SIL Open Font License](ui/OFL.txt). The grandmother illustration was generated for this project.

### Technical references

- Ubuntu documents [firewall administration](https://ubuntu.com/server/docs/how-to/security/firewalls/) and [automatic update configuration](https://ubuntu.com/server/docs/how-to/software/automatic-updates/).
- GNOME documents the [idle and screen lock settings](https://help.gnome.org/system-admin-guide/desktop-lockscreen.html).
- The Linux documentation covers [filesystem protections](https://docs.kernel.org/admin-guide/sysctl/fs.html) and the [file permission interface](https://man7.org/linux/man-pages/man2/chmod.2.html).
- Apple describes [the Mac firewall](https://support.apple.com/en-in/guide/mac-help/mh34041/mac) and [Remote Login](https://support.apple.com/guide/mac-help/allow-a-remote-computer-to-access-your-mac-mchlp1066/mac).
