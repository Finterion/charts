# Contributing to Finterion Charts

## Development

Use Node.js 20 (the CI version) and pnpm 9.12.0. From the repository root:

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm test
pnpm size
```

Run `pnpm --filter @finterion/charts-playground dev` for the playground
(`http://localhost:5173`, with the standalone table at `/?demo=table`).
Run `pnpm --filter @finterion/charts-embed-app dev` for the iframe renderer
(`http://localhost:5174`).

For Python changes, use Python 3.10 or later. Build the offline embed and use
a virtual environment for the binding's development dependencies:

```bash
pnpm --filter '@finterion/charts-embed-app...' build
cd bindings/python
python -m pip install -e ".[dev]"
python -m pytest
```

For releasable JavaScript changes, run `pnpm changeset`, select the affected
packages and the appropriate version bump, and commit the resulting
`.changeset/` entry with your change.

## Releases

Changesets versions core, spec, and React together, and standalone separately.
The playground and embed apps are private and are not published to npm.

1. The [`release` workflow](.github/workflows/release.yml) opens a Version
   Packages PR on `main`. Merging it builds and stages tarballs via
   `pnpm release`; it does not publish to npm or create tags or releases.
   The workflow skips versions that are already staged or published.
2. With npm **11.21.1 or later** and a maintainer account with 2FA, use
   `npm stage list <package>` and `npm stage view <stage-id>` to review the
   IDs from the workflow summary. Run `npm stage approve <stage-id>` in
   dependency order: core, spec, then React. Approve standalone after React
   if it also has a stage.
3. Verify each package with `npm view <package>@<version> version`.

The workflow requires an `NPM_TOKEN` with staging access to the public packages.
Start a fresh run after updating the token or workflow; rerunning an older run
uses the original workflow code. For local staging, authenticate npm first.
See the [npm staged publishing documentation](https://docs.npmjs.com/cli/v11/commands/npm-stage).

Python publishes separately using a `python-vX.Y.Z` tag. See the
[`release-python` workflow](.github/workflows/release-python.yml) for the version
and Trusted Publishing setup.
