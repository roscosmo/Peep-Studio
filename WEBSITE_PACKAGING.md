# Website packaging

Local development remains `npm run browser:dev` at http://localhost:5174.

## Create a tested deployment

From the Studio repository:

```powershell
npm run website:package
```

This verifies the pinned backend and matching contract snapshot, checks TypeScript,
builds for `/peep-studio/`, then runs the built interface in a hidden Chromium window.
The test creates a disposable project, saves it in isolated browser storage,
reloads, reopens the archive and runs/stops preview. It rejects missing resources
and external network requests. It does not use the developer's project or browser profile.

Only after acceptance passes does it generate:

- `dist-website/peep-studio.zip`
- `dist-website/peep-studio.zip.sha256`

The ZIP contains a `peep-studio/` directory ready to place under the website's
published root. It includes the complete pinned PeepOS runtime, `.nojekyll`, and
`deployment.json` with backend version/revision, Studio commit when available,
build time, acceptance results, and file hashes. Builds include working-tree edits;
the commit alone does not identify an uncommitted build. Generated output is ignored
by Git. Keep the source scripts in Studio, not hand-edited copies of generated files.

A fresh clone needs `npm ci` and `npm run browser:runtime` first. Runtime installation
downloads the pinned release and checks its hashes. Packaging thereafter works with
the installed runtime and never reads a local PeepOS checkout.

## Website repository handoff

1. Extract the ZIP to a staging directory.
2. Replace **only** the website's published `peep-studio/` directory with the extracted
   directory. Do not replace the website root, CNAME, or other content.
3. Review and commit that website change manually, then use its existing Pages workflow.
4. Visit `https://roscosmo.com/peep-studio/` and test the deployment on the target device.

No publishing or second-repository writes are performed by the packaging command.
If the website uses Jekyll, ensure its publishing configuration copies the runtime's
underscore-prefixed files; prefer copying this directory into the final static artifact
after Jekyll runs. The nested `.nojekyll` is not a substitute for that configuration.
A future site workflow can consume this ZIP without compiling Studio source.

Serve JavaScript, JSON and WebAssembly with their normal MIME types. Missing runtime
resources must return 404, not the app's index.html. No server-side Python or Node,
COOP/COEP headers, or third-party runtime CDN is needed.

## Storage and testing boundaries

Projects saved on localhost remain separate from projects saved on the live site.
Device/browser storage is local; use Download/Open to transfer projects. Publication
is not project synchronization. No service worker or offline-across-reloads promise is
introduced here. Runtime directories are revisioned and app assets are content-hashed.

Automated acceptance uses desktop Chromium. Physical Android touch, audio and device
performance still need testing on the published site. The test does not qualify every
project's export; existing backend readiness restrictions remain unchanged.
