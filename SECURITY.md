# Security and privacy

Run GrandmaShield locally as a regular macOS or Linux user. Review scripts from unfamiliar downloads. Use a maintained Node.js LTS release. To prevent runtime downloads, set `GRANDMASHIELD_OFFLINE=1` when using the main launcher. The optional Linux lab has separate downloads.

The dashboard uses a private loopback address. Keep the complete launch link local and close the process after use. Never expose the service via a tunnel, port forward or public server. Anyone with the private link and access to the local machine may be able to act as the running account within the available API. The demo is simulated. Reports and scan history can reveal security posture. Keep them out of version control.

The project is an educational configuration checker. It cannot rule out malware or a compromised operating system. A local attacker who already controls your account or system can falsify results.

If you find a security issue, use GitHub's private vulnerability reporting feature if the repository has enabled it, or contact the maintainer privately. Please omit private launch URLs, personal reports and identifying information from public issues.
