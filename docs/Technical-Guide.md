# GrandmaShield technical guide

**Ecosystem-Adaptive Security Framework for Non-Technical Users**
Final-year project · Version 1.1.0 · macOS and Linux

[Run the app](../README.md#download-and-run) · [Slides](GrandmaShield.pdf) · [Rehearsal guide](GrandmaShield-Team-Guide.pdf) · [Short demonstration](../PRESENTATION.md) · [Security and privacy](../SECURITY.md)

## 1. Project overview

A student shares a Linux computer with family members. The student wants to keep coursework private and also needs to share some files. A permission value such as `0755` tells an experienced user who can enter a folder. The student needs to know which folder is affected, what other accounts can currently do, and which sharing arrangements could stop working.

GrandmaShield answers those questions using local operating system information. Its **Security Assessment Engine** reads settings and records evidence. Its **OS Hardening Engine** offers a small set of Linux changes that a regular user can approve individually. Each recommendation explains the trade-off. The user can decline, follow manual instructions or make a supported change and see the rechecked result.

The research question is whether people with little technical experience can use the findings to make informed decisions. This prototype demonstrates the technical workflow. Measuring comprehension requires a separate user study.

| Objective | Implementation | How to demonstrate it |
| --- | --- | --- |
| Identify security settings without administrator access | Local checks selected for the current OS | Compare a Mac scan with the Linux lab |
| Explain the evidence | Shared rules, three result states and a weighted score | Open a finding and expand **How this affects the score** |
| Let the user decide | A warning before each supported change and guidance for other findings | Cancel a proposed change and rescan |
| Confirm the outcome | Read the setting again after each change | Show both folder modes under **Passed** |
| Keep assessment data local | Local service, local assets, browser summaries and optional report files | Run with a prepared runtime while offline |

## 2. Choose a mode

| Dashboard label | What the program examines | Changes it can make |
| --- | --- | --- |
| This Mac | Ten settings on this Mac | Guidance only |
| Live Linux | Twelve baseline checks and a conditional folder check on this Linux computer | Eligible folders and supported GNOME lock preferences |
| Linux lab | A temporary Ubuntu system running on an Apple silicon Mac | Two test folder permissions in the guest |
| Demo mode | A fixed sample Ubuntu computer | Simulated firewall, update and screen lock examples |

### First run for a teammate

1. Sign in to the GitHub account with repository access. Open [GrandmaShield](https://github.com/okayayushhh/GrandmaShield), select **Code → Download ZIP** and extract the entire folder. If you already received the team ZIP, extract it directly.
2. For a live check, open **Start.command** on macOS. On either system you can open a terminal in the extracted folder and run `sh start.sh`. Use your regular account. The launcher refuses root.
3. Keep the terminal open. Confirm the computer label before interpreting any result. The automatic first scan only reads settings.
4. Under **All checks**, review **Needs attention** and **Unverified** separately. Open a finding for its evidence, explanation and possible next steps. Save an initial report if you want to record the old settings.
5. For a supported change, read **What will change**. Choose **Cancel** if you depend on sharing or are unsure. After an approved change, check the new evidence. After a manual change, select **Run a scan**.
6. Stop the local service with **Control+C** in its terminal. Closing the browser tab alone leaves the process running.

For a browser-only rehearsal, open [GrandmaShield Demo.html](../GrandmaShield%20Demo.html) from the extracted folder. A GitHub file preview cannot inspect the computer. The standalone sample contains the UI assets it needs.

### Requirements and first-launch downloads

The live program uses Node.js 22 or newer and built-in modules. No npm packages, remote database or cloud account are required to scan. A modern browser with JavaScript is needed for the dashboard. On Linux a session without a graphical display defaults to the terminal report.

[The runtime script](../scripts/runtime.sh) first looks for an installed Node.js. If none is suitable, it can download Node.js 24.24.0 for Apple silicon or Intel Macs and ARM64 or x86-64 Linux with compatible glibc. It verifies the archive against the digest in the script before unpacking it. The first download needs internet access, tar, curl or wget, and a supported SHA-256 utility. On other Linux systems install a compatible Node.js first.

The cache is under `~/Library/Caches/GrandmaShield` on Mac or `$XDG_CACHE_HOME/GrandmaShield` on Linux, usually `~/.cache/GrandmaShield`. The optional lab has its own downloads. To disallow downloads by the main launcher, run `GRANDMASHIELD_OFFLINE=1 sh start.sh`.

## 3. How the parts work together

```mermaid
flowchart TD
  A[Local launcher] --> B{Output}
  B -->|Browser| C[Local Node.js service]
  B -->|Text or JSON| D[Read-only report]
  D --> E[Assessment engine]
  C --> E
  E --> F{Operating system}
  F --> G[macOS tools and preferences]
  F --> H[Linux tools and file metadata]
  G --> I[Evidence for each check]
  H --> I
  I --> J[Shared rules and score]
  J --> K[Report or dashboard]
  K -->|Approved Linux action| L[Recheck eligibility]
  L -->|Still eligible| M[Hardening engine]
  M -->|Verify result| E
```

The diagram follows the live path. The offline demo builds a sample report in the browser. In the lab, the Mac runs the dashboard service while the Linux guest runs the assessment and folder actions.

| Implementation | Responsibility |
| --- | --- |
| [start.sh](../start.sh) and [Start.command](../Start.command) | Use the project directory, check the platform and user, select output and start the runtime |
| [server.js](../server.js) | Select the scanner, serve approved files and manage authenticated requests, validation and verification |
| [engine/scan.js](../engine/scan.js) | Collect local evidence through `linuxScan` or `macScan` |
| [ui/rules.js](../ui/rules.js) | Associate each check ID with its weight, explanation, recommendation and demo behavior |
| [engine/harden.js](../engine/harden.js) | Route the three named Linux actions to directory or GNOME operations |
| [engine/report.js](../engine/report.js) | Build the terminal text and structured JSON output |
| [index.html](../index.html), [ui/app.js](../ui/app.js) and [ui/style.css](../ui/style.css) | Render the dashboard, confirmation prompts, filters, history and export |
| [lab/prepare.sh](../lab/prepare.sh), [lab/host.js](../lab/host.js), [lab/init](../lab/init) and [lab/guest.js](../lab/guest.js) | Assemble and start the temporary system and exchange a limited set of actions over its console |

### A single finding from start to finish

1. `linuxScan` obtains the account's home directory and user ID from the operating system. `folderStatus` reads the directory metadata. In the lab it finds `0755`.
2. The scanner returns the ID `home`, state `issue`, permission evidence and eligibility for a fix. The rule supplies the title, eight-point weight and sharing warning.
3. The dashboard places eligible findings first. **Review fix** opens the details. **Apply fix** sends a request for the named action. The browser supplies no destination path.
4. The service runs a fresh assessment and confirms the problem still exists and is eligible. `restrictDirectory` checks the opened directory and removes group and other permissions.
5. A new assessment must return `pass` for `home`. The dashboard recalculates the score from the returned evidence. A separate manual rescan can confirm persistence.

## 4. Assessment rules

Each check returns `pass`, `issue` or `unknown`. A pass means the observed value met this project's rule. An issue calls for review and may reflect a deliberate choice. Unknown means the available information could not support a decision. In the UI these appear as **Passed**, **Needs attention** and **Unverified**.

The scanner executes fixed utilities with argument lists. The shared command runner sets a 3.5-second timeout and caps buffered output at 512 KiB. It requests a consistent locale for the text it parses. Missing commands and unrecognized responses can leave checks unverified. The check catalog below describes the implementation in [engine/scan.js](../engine/scan.js) and the weights in [ui/rules.js](../ui/rules.js).

### Linux

Ubuntu and Debian personal computers are the primary targets. Results can be partial on other distributions. GNOME is the supported desktop for lock changes.

| ID | Weight | What counts as a pass or needs explanation |
| --- | ---: | --- |
| `firewall` | 10 | firewalld reports running, UFW reports active, or UFW startup is enabled with an active service. The scanner does not inspect individual rules. |
| `updates` | 7 | The unattended-upgrade program exists, APT periodic processing is not explicitly disabled and both schedules are daily or always. Installation history remains outside the check. |
| `lock` | 5 | GNOME locking is on, the lock delay is zero and the blanking delay is between 1 and 300 seconds. |
| `accounts` | 12 | The only local entry with user ID zero is root. Other administrative rights such as sudo memberships are outside this test. |
| `passwd` | 10 | The local account list is a regular file owned by root with no group or other write bit. |
| `shadow` | 12 | Root owns the regular file, restricted permission bits are present and group read, if allowed, belongs to root or the shadow group. Only metadata is inspected. |
| `home` | 8 | The user's directory has no group or other permission bits. Unsupported ownership, links or special mode bits can prevent verification. |
| `remote` | 7 | The standard SSH services and sockets report inactive or failed. An active service prompts review because a user may rely on it. |
| `aslr` | 9 | The Linux memory address randomization setting equals 2. |
| `links` | 6 | Both protected hard link and symbolic link switches equal 1. |
| `tmp` | 7 | The temporary directory belongs to root and has the sticky bit, which restricts deletion by other users. |
| `restart` | 7 | On a Debian-family installation, the standard restart request file is absent. |
| `keys` | 8 | When `~/.ssh` is detected, the same restriction as for the personal directory applies. No key contents are read. |

### macOS

All ten checks are read-only. The service rejects Mac change requests. Preferences may be missing or managed by an organization, so confirm consequential decisions with the administrator.

| ID | Weight | Evidence the scanner looks for |
| --- | ---: | --- |
| `macwall` | 20 | The application firewall utility reports an enabled global state. |
| `vault` | 20 | FileVault reports that disk protection is on. |
| `gate` | 20 | Gatekeeper reports enabled app assessments. |
| `integrity` | 20 | The system utility explicitly reports System Integrity Protection enabled. |
| `guest` | 10 | The GuestEnabled preference is zero. |
| `store` | 10 | The App Store AutoUpdate preference is one. |
| `macupdate` | 8 | The software update tool reports automatic checking on. |
| `macinstall` | 8 | The automatic macOS installation preference is one. |
| `macremote` | 7 | The service manager explicitly reports the built-in Remote Login service missing from the system domain. A generic command error stays unverified. |
| `machome` | 7 | The home folder belongs to the user and has no group or other write bits. This check does not evaluate access control lists. |

## 5. Calculating and interpreting the score

**Score = round(100 × passing weight ÷ verified weight)**

Verified weight includes passes and issues. The algorithm excludes unknown checks from both sums. If the denominator is zero, the report contains `null` and the interface shows no numerical score. The Linux baseline totals 100, the optional key folder raises it to 108 and the Mac checks total 130. The dashboard normalizes each result to a 100-point scale.

### Worked example from the disposable lab

The first scan verified 10 of 13 settings. The three missing answers were firewall (10), screen lock (5) and remote sign-in (7). Subtracting their 22 points from 108 leaves 86. The initial six passes earned 12 + 10 + 12 + 9 + 7 + 7 = 57 points.

| Step | Passed | Review | Unverified | Passing / verified weight | Rounded score |
| --- | ---: | ---: | ---: | ---: | ---: |
| Initial scan | 6 | 4 | 3 | 57 / 86 | 66 |
| Restrict home folder | 7 | 3 | 3 | 65 / 86 | 76 |
| Restrict sign-in key folder | 8 | 2 | 3 | 73 / 86 | 85 |
| Run another scan | 8 | 2 | 3 | 73 / 86 | 85 |

Each folder contributes eight raw points. Rounding after division explains the displayed gains of ten and nine. The two outstanding items concern automatic updates and file link protections. The three unknowns remain visible.

[View the initial scan](images/linux-lab.png) · [View the fresh scan after both changes](images/linux-rescan.png)

The weights are prototype design choices. They have not been calibrated against incident data. A score of 100 can coexist with unavailable evidence. Check the coverage and the underlying results before comparing scans. A machine with a different operating system, available tools or user permissions may be assessed against a different set of rules.

## 6. Hardening, consent and recovery

### Folder access

On Linux, `home` and `keys` are the only directory actions. The program resolves them from the current account, opens the directory without following a final symbolic link, then inspects and changes that same open directory. It requires a non-root owner matching the current user, full owner rights and no special mode bits. The change removes group and other access without adding owner rights or recursively modifying children.

In the lab, `0755` permits the owner to read, write and enter the directory, and other accounts to list and enter it. At `0700` the owner retains those rights and the other two classes lose them. Access to files can therefore change even though their own permission bits stay the same. Additional access controls, privileged accounts and network filesystems can complicate the result.

**Recovery.** Record the original permissions before acting. If sharing stops, review the affected directory in **Properties → Permissions** and restore the intended access using the earlier report. Avoid applying changes to enclosed files. Ask the administrator about managed folders or special access rules. The app has no general undo button.

### GNOME screen lock

The scanner checks the desktop session and reads three settings with `gsettings`. It offers the change only when each setting that needs adjustment is writable. The engine enables locking, requests immediate locking when the screen blanks and sets an idle timeout of 300 seconds if the previous value was disabled or longer. A shorter positive timeout is preserved.

The engine reads the resulting settings. If a write or verification fails, it attempts to reverse earlier writes in reverse order when the values still match its own changes. This recovery can fail. Inspect **Settings → Privacy & Security → Screen Lock**, restore intended values and rescan. GNOME behavior has automated coverage with simulated preferences. A live GNOME integration run remains outstanding.

### Guided actions

The app leaves service configuration, firewall changes, updates, system account changes and all macOS actions to the user or administrator. For example, turning off an active remote sign-in service can interrupt legitimate access. A recommendation may be safely declined when it conflicts with a known requirement.

## 7. Reports and local service

Run these commands separately from the project folder. Only the dashboard command keeps a server open.

| Command | Expected behavior |
| --- | --- |
| `sh start.sh --help` | Display the launch options |
| `sh start.sh --scan` | Print the assessment and recommendations, then exit |
| `sh start.sh --json` | Print a structured live report, then exit |
| `sh start.sh --no-open` | Start the local dashboard and print a private link |

A completed report command can exit successfully even when settings need review. Check `needsAttention`, `unverified` and `score` before drawing conclusions. The report includes `source`, `platform`, `device`, `time` in milliseconds since the Unix epoch, counts, and a `checks` array. Each entry includes an ID, title, weight, state, evidence, recommendation and a Boolean that indicates whether a supported change is available.

One example entry from a Linux-style report illustrates the format.

```json
{
  "id": "home",
  "title": "Personal folder",
  "weight": 8,
  "state": "issue",
  "evidence": "Folder permissions: 0755.",
  "recommendation": "In Files, open the properties of your home folder. If you do not share it, set group and other access to None. Leave permissions inside the folder unchanged.",
  "fix": true
}
```

### Browser interface

The live dashboard normally uses `127.0.0.1` on port `43821`, with an available port as fallback. The lab uses a temporary port. The server creates a random 32-byte launch key. The browser receives it in the address fragment and normally keeps it in session storage while removing the fragment from the address bar. Keep the original terminal link private.

The server checks the expected host and serves a fixed list of interface files. For API calls it also requires a matching browser origin and the launch key in the `X-Shield-Key` header. Only one scan or fix can be in progress per server. The browser receives a raw assessment with the platform and source and applies the shared rules. The terminal's JSON report adds summaries and recommendations through `describe`.

| Local POST route | Purpose |
| --- | --- |
| `/scan` | Read the current settings |
| `/fix/home` | Restrict the current Linux user's eligible home folder |
| `/fix/keys` | Restrict the eligible sign-in key folder |
| `/fix/lock` | Apply supported GNOME lock preferences |

The Mac service rejects all three change routes. The lab supports only the two folder actions. User-supplied commands, file paths and network targets are outside the API.

| Response | Meaning and response for the operator |
| --- | --- |
| 200 | A report is available. Review individual findings. |
| 403 | The request failed an access check or attempted a Mac write. Use the current launch link and check the mode. |
| 404 | The requested file or authenticated action is unavailable. Check that the extracted files belong to the same version. |
| 409 | The service is busy or a previously offered fix no longer qualifies. Wait, then scan again. |
| 422 | A change failed or verification did not confirm success. Inspect current settings before attempting anything else. |
| 500 | A scan or service operation failed unexpectedly. Restart and try the terminal report. |

### Data and privacy

The live assessment runs locally. It sends no reports to GitHub. GitHub Actions checks the runner's operating system using its own checkout. The browser stores up to 50 summaries per mode and origin, including time, activity, score and counts. Storage restrictions may limit history to the current visit. **Reset demo** resets sample state only. Clearing site data removes saved browser history for that origin. Saved text or JSON reports remain wherever the user stored them.

Keep personal reports, private links, credentials and screenshots containing device information out of the repository. The included screenshots show only the disposable guest. Avoid forwarding the service or exposing it to a network. Software already controlling the signed-in account or operating system can alter what the scanner observes. See [SECURITY.md](../SECURITY.md).

## 8. Reproduce the demonstration

### Live Linux lab on Apple silicon

1. On a Mac with virtualization support, open **Linux Lab.command** or run `bash "Linux Lab.command"`. Prepare before the presentation. The first run needs internet, roughly 135 MB in lab downloads and around 700 MB free for preparation.
2. The launcher verifies pinned files and starts an Ubuntu 24.04.4 Base environment with an Alpine ARM64 kernel, two virtual CPUs and 768 MiB of memory. The guest has no network adapter or mounted Mac folders. The Mac dashboard exchanges fixed requests with the guest over a serial connection.
3. The guest prepares `/home/demo` and its `.ssh` subfolder at `0755`, then runs the scanner as user ID 1000. Confirm **Linux lab** in the browser before approving anything.
4. Verify the initial score of 66 for this prepared environment. Open **Review fix** for the home folder, read the warning, click **Apply fix** and check for 76. Repeat for the sign-in key folder and check for 85.
5. Select **Run a scan**. Under **All checks → Passed**, confirm both entries say `0700`. Review the remaining two issues and three unverified settings. The minimal guest lacks a supported firewall, GNOME session and systemd service manager.
6. Stop with **Control+C**. The guest discards changes when it shuts down. Reopen it to start a fresh demonstration.

### Alternative without the lab

Open **GrandmaShield Demo.html**. In **Demo mode**, choose **Reset demo** if necessary. Use **Review fix → Apply demo fix** for the firewall, automatic updates and screen lock in that order. The example moves from 78 to 88 to 95 to 100. Identify this as a simulation. On live Linux, firewall and update changes require manual review.

For a real scan without the lab, use `sh start.sh --scan` in an ordinary account. Scores will vary. Do not deliberately weaken someone’s computer for a demonstration.

## 9. Testing and maintenance

### Reproduce the tests

With Node.js 22 or newer available on the command line, run the following from the extracted directory with your regular account.

```sh
node --test tests/*.test.js
GRANDMASHIELD_OFFLINE=1 sh start.sh --scan
```

| Evidence | What it covers | What remains outside it |
| --- | --- | --- |
| [Engine tests](../tests/engine.test.js) | Sample score progression, unknown values, real temporary folder permissions, rejected links and wrong owners, unchanged children, simulated GNOME changes and rollback, current platform scan | Real GNOME preferences on a full desktop |
| [Launcher tests](../tests/launch.test.js) | Live reports from another working directory, Mac output interpretation and no-evidence behavior | Every runtime download environment |
| [Service tests](../tests/server.test.js) | Mac write refusal, invalid credentials, wrong origin, unsupported actions, stale findings and failed verification | A compromised local account |
| [Browser walkthrough](../PRESENTATION.md) | Two real guest directory changes and a manual rescan | Every Linux distribution and desktop |
| [GitHub workflow](../.github/workflows/test.yml) | macOS and Ubuntu, each with Node.js 22, 24 and 26. Shell checks, tests, demo build and live JSON smoke test | A full usability or accessibility study |

The [first GitHub run](https://github.com/okayayushhh/GrandmaShield/actions/runs/51062755042) passed all six combinations. The project suite contained 15 tests. An automated run cannot establish whether beginners understand a warning. The desktop lock tests use simulated settings, and live macOS checks provide guidance only.

### Team development

1. Download the ZIP for a one-time trial. To collaborate on code, clone the private repository using an account with access. Update your copy of `main` and make a separate branch for each change.
2. For a new read-only check, choose a stable ID, add the rule and weight in `ui/rules.js` and implement the platform-specific observation in `engine/scan.js`. Update the Linux list if relevant. Give unavailable or unexpected results an explicit treatment.
3. Add tests for expected, concerning and unavailable results. Recompute any examples affected by the new denominator. Keep operating system changes separate from assessment logic.
4. After changing the UI, rebuild the portable demo with `node scripts/build-demo.js`. Check both live and sample modes. Run the suite, inspect your changes for private data, update the documentation and open a pull request for review.
5. Before distributing a version, test the extracted archive as a regular user. Check that the standalone sample works with the local service stopped. Review the current [GitHub Actions results](https://github.com/okayayushhh/GrandmaShield/actions).

### Troubleshooting

| Symptom | What to do |
| --- | --- |
| GitHub says the repository is missing | Verify which GitHub account is signed in. Ask the owner for access to the private repository and accept the invitation. |
| A launcher does not open | Extract the entire folder, review the launcher and run `sh start.sh` from that folder. For the optional lab use `bash "Linux Lab.command"`. |
| A runtime or checksum check fails | Check internet access and available storage. Use a compatible locally installed Node.js for the main app. Keep verification enabled. |
| No dashboard appears | Try `sh start.sh --no-open` and use the complete link locally. On a headless system choose `--scan` or `--json`. |
| The dashboard shows simulated values | Check the top-right label. Start the local launcher for a real assessment. |
| A setting stays unverified | Check whether the OS, desktop, tools and account support that check. An unavailable answer calls for review. Running as root is unsupported. |
| History seems empty | Check the browser, mode and port. A new port has its own browser storage. |
| A change cannot be verified | Run another scan and check the setting in the OS. Review the recovery guidance in section 6 before retrying. |
| The lab cannot start | Check for Apple silicon and virtualization support. Use the standalone simulation or recorded screenshots if needed. |

## 10. Evaluation and future work

A suitable next study would use consenting participants and disposable test accounts. Give each participant a case where sharing is intentional and another where it is accidental. Ask them to identify the affected folder, explain the consequence of a change, decide whether to proceed and find the result afterwards. Record correct decisions, time, requests for help and mistaken interpretations of unverified checks. Compare with the same tasks in native settings and vary the order between participants. Keep these proposed measures separate from the completed technical tests.

Further work includes live GNOME integration testing, testing managed Mac preferences, evaluating accessibility with keyboard and screen reader users, reviewing weight choices with administrators and broadening distribution coverage. The current score summarizes selected configuration evidence. It cannot certify compliance, identify every vulnerability or rule out malware.

For operating system documentation and project asset attribution, see the [technical references and developer notes](../README.md#developer-notes).
