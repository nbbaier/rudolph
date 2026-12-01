# One Bun-only package, installed per project

Rudolph began as two packages (`rudolph` and `create-rudolph`) and was later merged into one. We are keeping a single package, `@nbbaier/rudolph`, that holds both the CLI and the Library, installed as a local dependency of each Project rather than globally. A new Project is bootstrapped with `bunx @nbbaier/rudolph init`, which needs no prior install.

The CLI and the Library share the Solution contract and the day directory layout, so versioning them together stops them drifting, and pinning the Package per Project means an old year's Project keeps working with the version it was scaffolded with. The CLI's heavy dependencies cost nothing extra because every Project already installs it.

Rudolph requires Bun: the CLI runs on Bun and `init` always produces a Bun Project. It is built for its author first, and supporting Node as well meant a package-manager prompt and per-manager branching in `init`, a separate TypeScript loader for Solutions, and runtime branches throughout the CLI. Tests still run on vitest rather than `bun test`.

## Considered Options

- **Reviving `create-rudolph`**: rejected. It buys only the `bun create rudolph` spelling, at the cost of a second published artifact whose template versions must track the main package.
- **A separate library package**: rejected for now. Worth revisiting only if someone wants the Library without the CLI.
- **Global install of the CLI**: rejected as the documented path. It is only useful before a Project exists, and `bunx` covers that.
- **Supporting Node and other package managers**: rejected. Bun-only for the bootstrap command alone would have kept nearly all of the dual-runtime complexity, so the requirement applies throughout.

## Consequences

Adding Node support back later means rebuilding the Solution loader and the package-manager handling in `init`.
