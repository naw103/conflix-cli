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
npm install -g @conflix/cli
```

Requires Node.js ≥ 18.

## Setup

Create an API token at <https://conflix.ai/settings/integrations>, then:

```bash
conflix login --token <your-token>
```

Or set `CONFLIX_API_URL` and `CONFLIX_API_TOKEN` env vars for CI.

## Usage

```bash
# Compare two refs in the current repo
conflix compare HEAD~10 HEAD

# Compare two files
conflix compare old.md new.md

# Check status of a comparison
conflix status <comparison-id>

# Open the comparison in your browser
conflix open <comparison-id>
```

### GitHub Action

```yaml
- uses: naw103/conflix-cli/.github/workflows/compare@v1
  with:
    token: ${{ secrets.CONFLIX_TOKEN }}
    base: ${{ github.event.pull_request.base.sha }}
    head: ${{ github.event.pull_request.head.sha }}
```

## Configuration

A project-level `.conflix.yml` is optional:

```yaml
api_url: https://conflix.ai/api
rules:
  - path: "docs/**/*.md"
    severity: high
```

## License

MIT
