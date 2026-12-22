# GrandmaShield demonstration

**Project title**

GrandmaShield — Ecosystem-Adaptive Security Framework for Non-Technical Users

## Before the presentation

Open **Linux Lab.command** on the prepared Apple silicon Mac. Allow a few seconds for a fresh lab. Keep the terminal open and switch to the browser. Check that the top-right label says **Linux lab**. Keep **index.html** ready as an offline backup. To present a scan of your actual Mac or Linux computer instead, use **sh start.sh** and expect different results.

## Three-minute walkthrough

**0:00–0:30 · Explain the problem**

“Many computer users can tell that an update is available, but they may not know which other settings need attention. GrandmaShield brings those checks together and explains what the user can do.”

**0:30–1:10 · Run a live assessment**

Select **Run a scan**. The prepared Linux lab starts at **66/100**. Open **All checks**. Six checks pass, four need review and three are unverified. Show the unverified filter. Explain that the minimal lab lacks a desktop, a supported firewall and a service manager. The score only uses verified evidence.

**1:10–2:15 · Demonstrate real hardening**

1. Return to **Overview**. Choose **Review fix** beside **Make your home folder private**. Explain that 0755 allows other local accounts to list and enter this test folder. Select **Apply fix**. The score becomes **76**.
2. Review the sign-in key folder and select **Apply fix**. The score becomes **85**. Both changes apply only to empty folders inside this disposable Linux computer.
3. Scan again. In **All checks → Passed**, show that both folders now report 0700. Only the owner has ordinary access through these permission bits. Open **History** to show the before and after scores. Select **Save latest report** if a record is needed.

**2:15–3:00 · Explain what remains**

“The remaining recommendations involve system-wide configuration. GrandmaShield guides the user through them and leaves the decision with the administrator. A score only summarizes the checks we could perform.”

Press Control+C in the launcher to discard the lab. Reopen it for the next demonstration.

## Offline backup

Open **index.html** and choose **Try the sample demo**. Choose **Demo mode → Reset demo** if needed. Use **Review fix → Apply demo fix** for firewall, automatic updates and screen lock in order. The sample score moves through **78 → 88 → 95 → 100**. Tell the audience that these are simulated changes. The native Linux app provides guided steps for the first two and can apply the third in a compatible GNOME session.

## Questions you may get

**How is the framework adaptive?**

It chooses checks based on the OS, desktop, available tools, permissions and folders. For example, the sign-in key folder check appears only when the folder exists. Mac checks are read-only.

**Why does the lab gain more than eight score points for a folder?**

The 13 checks carry 108 total points. Three unverified checks exclude 22, leaving 86. The passing weights are 57, 65 and 73. Dividing each by 86 and rounding gives 66, 76 and 85.

**How does it avoid unnecessary privilege?**

The scanner runs as a regular user. It offers only specific changes, checks the current state again and verifies the result. There is no administrator password form.

**What has been tested?**

The 15 automated tests passed on macOS and inside the Linux guest. Both Linux folder fixes were verified through the browser and a fresh scan. GNOME behavior was tested with simulated settings, including a failed write and restoration. A full GNOME desktop still needs a live integration test.
