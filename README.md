# @feelanet/create-xpilot-prism-app

Sets up and updates the Xpilot Prism application template in a repository.

Requires Node.js 24 or later and `git`.

## Check for a new version

```bash
pnpm dlx @feelanet/create-xpilot-prism-app status
```

Run at the root of the repository. Shows the template version the repository is on and the latest release of its channel. Changes nothing.

## Update the template

Run at the root of a repository that already has the template (it contains `xpilot-prism.yaml`), with a clean work tree:

```bash
pnpm dlx @feelanet/create-xpilot-prism-app update
```

The command compares the template release the repository came from with the latest release, and applies only what changed in the template. Your own changes are kept:

- Files you did not touch are replaced with the new version, or removed when the template dropped them.
- Files changed on both sides are merged. Where the same lines changed, conflict markers (`<<<<<<< yours` … `>>>>>>> template (new)`) are left for you to resolve.
- Lock files and binary files changed on both sides are left as they are and listed in the output.
- `xpilot-prism.yaml` keeps your values; only `xpilotPrismAppTemplateVersion` is set to the new version.

Nothing is committed. Afterwards resolve any conflicts, reinstall dependencies (`pnpm install`, or `uv sync --all-packages` in a Python folder), run the checks and commit. To undo, run `git checkout . && git clean -fd`.

The exit code is `1` when conflicts remain, `0` otherwise.

The release channel follows the current version (`0.1.0-beta-<build>` stays on `beta`; the former `alpha` releases continue on `beta`). Pass `--channel beta|stable` to switch.

## Add the template to a folder

```bash
pnpm dlx @feelanet/create-xpilot-prism-app init [directory] [--channel beta|stable]
```

Adds the latest release (default channel: `stable`) and never overwrites existing files. A repository connected through Xpilot Prism already receives the template when it is connected, so this is only for folders set up by hand.
