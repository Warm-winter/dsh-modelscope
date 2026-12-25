# Submitting ModelScope Hub to the community list

The upstream list is generated from one YAML file per plugin. Do not edit its generated README files by hand.

After the repository is public for at least one day and has the `dsh-plugin` topic, add one file named after the repository:

`data/plugins/<owner>__<repo>.yml`

```yaml
url: https://github.com/<owner>/<repo>
name: <owner>/<repo>
category: market
description:
  en: Brings ModelScope MCP servers, skills and agents into one Plugins tab and imports agents as official DSH modes.
  zh: 在 DSH 插件页提供统一的魔搭社区入口，导入 MCP、Skills，并将 Agent 导入为官方 DSH 模式。
```

Before opening the PR:

1. Confirm `package.json` declares `dsh.bundle` and points to `cordis.patch.yml`.
2. Confirm the repository contains the working plugin, tests, built `dist/` files and screenshots.
3. Keep a GitHub-hosted raster icon in the optional `icon:` field if desired.
4. Use a GitHub Release tarball in the optional `tarball:` field if install-from-source is not desired.
5. Verify claims in `description.en` against actual code. The maintainers check numbers, API names and behavior.
6. Point npm-based installation at `dsh-modelscope-hub`; the similarly named `dsh-modelscope` package belongs to another maintainer.

Only one entry is needed. Do not edit unrelated entries or the generated READMEs.
