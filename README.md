<p align="center">
  <a href="https://conflix.ai">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/assets/readme-header-dark.png">
      <source media="(prefers-color-scheme: light)" srcset=".github/assets/readme-header-light.png">
      <img alt="Conflix CLI: semantic comparison for code, docs and specs, from your terminal and CI." src=".github/assets/readme-header-dark.png" width="100%">
    </picture>
  </a>
</p>

# Conflix CLI

Semantic comparison engine for repositories, specs, and docs — CLI client for [Conflix](https://conflix.ai).

Compare two versions of code, docs, specs, or plans and surface conflicts, tensions, agreements, and unique insights beyond what a line-based diff can see.

## Install

```bash
npm install -g @naw103/conflix
```

Needs Node 18 or later.

## Sign in

Create an API token under **Settings → Integrations** on [conflix.ai](https://conflix.ai/settings/integrations), then:

```bash
conflix login --token <your-token>
```

In CI, set `CONFLIX_API_TOKEN` instead of running `login`.

## Compare

```bash
conflix compare main my-branch
```

| Option | Effect |
|---|---|
| `--json` | Print only a JSON summary on stdout. For CI and `jq`. |
| `--format table\|json` | Output format. Defaults to `table`. |
| `--severity <level>` | Only show findings at `low`, `medium`, `high` or `critical` and above. |
| `--no-agreements` | Hide agreements. |
| `--web` | Open the result in the browser when it finishes. |
| `--config <path>` | Use a config file other than `.conflix.yml`. |

Both arguments are git refs (branches, tags or commits) in the repository you run it from.

Other commands: `conflix status [id]`, `conflix open <id>`, `conflix logout`.

## Configuration

A `.conflix.yml` in the repository root is optional. `ignore` takes glob patterns for files to leave out:

```yaml
ignore:
  - "dist/**"
  - "**/*.lock"
```

## GitHub Action

```yaml
- uses: naw103/conflix-action@v1
  with:
    api-token: ${{ secrets.CONFLIX_API_TOKEN }}
```

See [naw103/conflix-action](https://github.com/naw103/conflix-action).

## Environment

| Variable | Use |
|---|---|
| `CONFLIX_API_TOKEN` | API token, used when `conflix login` has not saved one. |
| `CONFLIX_API_URL` | API URL, used when `conflix login --api-url` has not saved one. Defaults to `https://conflix.ai/api`. |

The CLI always verifies TLS certificates. To use a local server with a self-signed certificate, trust that certificate rather than turning checks off:

```bash
NODE_EXTRA_CA_CERTS=/path/to/local-ca.pem conflix compare main my-branch
```

## License

[MIT](./LICENSE)
