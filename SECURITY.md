# Security and data boundaries

The Vercel deployment serves a static browser application. Imported files and saved runs stay in the browser profile. Local storage is shared across tabs on the same origin and has no user authentication or encryption layer. Use a private profile on shared computers. Export first, then use Settings → Reset workspace to remove saved local runs. A JSON report contains the supplied price series. Share only what your data license allows.

Browser submissions choose known strategy functions. Custom Rule combines predefined indicators. The batch worker starts fixed Node or Python commands and transmits JSON on standard input. No broker route, remote code execution feature or credential field is provided.

## Optional API

- Bind to loopback. Use distinct, randomly generated bearer keys per tenant. Keep keys out of source, logs and screenshots. Rotate by replacing the environment mapping and restarting the API.
- All job reads and cancellations filter by tenant. Submission throttling is per tenant and per API process, with a 20-per-minute limit. The service bounds rows, JSON payload size and worker runtime. Add a request-size limit upstream before permitting untrusted clients.
- Database contents include full request and result data in plaintext JSON. Protect the database file or volume and define backup and retention policies before storing sensitive data.
- The worker receives database access. The computation subprocess gets a smaller environment. SQL updates check state and attempt before publishing a result. Cancellation prevents publication, with subprocess time bounded separately.

This is a local development service. It has no externally audited production identity system, centralized rate limiting or encrypted tenant storage. Report defects privately to the project owner with a minimal synthetic example. Exclude keys and licensed inputs.
