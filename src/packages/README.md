# Packages

Each folder here is a **deep module**: a lot of behaviour behind a small interface. A package's interface is its **entry points** (the files at its root). Everything in a subfolder is hidden.

```
src/packages/
  <name>/
    index.ts        ← an entry point. Import this from outside.
    client.ts       ← another entry point. A package may expose several.
    lib/            ← implementation: hidden from outside, free to import each other.
    tests/          ← co-located tests and fixtures (a subfolder, so private).
```

`example/` is a starter template: copy it to start a package, or delete it.

Import a package only through its entry points (its root files). Check with:

```sh
bun run lint:boundaries
```

## Rules

Enforced by dependency-cruiser (`.dependency-cruiser.cjs`), all as errors.

**Entry-point boundary.** Code outside a package, whether app code or another package, may import only that package's root files, never anything in its subfolders. Any subfolder is private, not only `lib/` and `tests/`, so a new folder never needs a config change.

**Intra-package freedom.** A package's own files import each other freely.

**Tests through the entry points.** Files under `<name>/tests/` may import any package's entry points and their own `tests/` fixtures, but no package's internals, not even their own. If a test needs to reach past the interface, the package is probably the wrong shape.

**No cycles.** No dependency cycles anywhere under `src/`.

## No barrels

Don't re-export a whole subtree through one `index.ts`. To expose more, add another small root file (`client.ts`, `server.ts`) and keep the implementation in `lib/`.

Packages are flat: one level of folders under `src/packages/`. A package's internals may nest as deep as they like, but a package may not contain another package.
