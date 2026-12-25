# Release and marketplace metadata

The distributable npm package is **`dsh-modelscope-hub`**. Do not publish it as `dsh-modelscope`: that package name is already held by another maintainer on npm.

## Published release

Version **0.2.0** is public on the default npm registry; `latest` points to it. Published 2026-12-25.

| Field | Published value |
|---|---|
| Package | `https://www.npmjs.com/package/dsh-modelscope-hub` |
| Tarball | `https://registry.npmjs.org/dsh-modelscope-hub/-/dsh-modelscope-hub-0.2.0.tgz` |
| Integrity | `sha512-I/30DspwlvgWrZQfsxfPlSyvYCVyf63+IHUWBGElAs6W9+B4nO8MadZGv/n1oAA1nQ5THsXDrBlv7VBOEHvaVg==` |
| SHA-1 shasum | `1b8ba63ee7ede2aafc4f2c28eaf8dbea5d02ba9d` |

The downloaded public tarball matched the integrity and shasum of the locally verified artifact. A fresh isolated WSL DSH rc.5 profile installed the registry copy with `dsh plugin add dsh-modelscope-hub@0.2.0` and passed the real-UI install / import / mode / removal regression. See [TESTING.md](TESTING.md). The npm registry also lists an older staging placeholder `0.0.0-stage`; it is not `latest` and is not this release. Do not overwrite a published version; future changes require a new version.

## Before a future publishing

```bash
pnpm install --ignore-scripts
pnpm run build
npm test
pnpm run check
npm pack --dry-run
```

The tarball is self-contained: `dist/` contains the prebuilt Host, browser module and SSE bridge. Consumer installs need no pnpm, esbuild or lifecycle build script. The package's `files` allowlist includes the bundle patch, locales, icons, bilingual detail documents and screenshots.

The repository does not store npm credentials. Future releases require an authenticated npm account authorized to publish `dsh-modelscope-hub`:

```bash
npm whoami
npm publish --access public
npm view dsh-modelscope-hub@0.2.0 version dist.integrity
```

After publication, verify a clean install both with `dsh plugin add dsh-modelscope-hub@0.2.0` and through **插件 → 添加插件**.

## Release tag

Build the tarball once and attach that exact file to the release:

```bash
npm pack
# attach dsh-modelscope-hub-0.2.0.tgz to the v0.2.0 GitHub Release
```

The install-by-URL example in the README uses:

`https://github.com/Warm-winter/dsh-modelscope-hub/releases/download/v0.2.0/dsh-modelscope-hub-0.2.0.tgz`

## Marketplace compatibility

An index entry should point to this repository and its npm package/version, using these supplied fields:

- package: `dsh-modelscope-hub`, version `0.2.0`
- repository: `https://github.com/Warm-winter/dsh-modelscope-hub`
- license: MIT
- keywords include `deepseek-harness`, `dsh-plugin`, `modelscope`, `mcp`, `skills`, `agents`
- localized titles: 中文 **魔搭社区**, English **ModelScope**
- icon: `assets/icon.svg`
- package detail: `docs/DETAIL.zh.md` / `docs/DETAIL.md`
- screenshots: the files listed in `screenshots.json`

[community-submission.md](community-submission.md) describes the community list submission shape. No marketplace repository or PR is modified by this release; listing is a separate upstream review. A marketplace that installs npm packages should use the same standard `dsh.bundle` package, not a second copy of the plugin.
