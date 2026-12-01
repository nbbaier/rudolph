# Rudolph

Tooling for solving Advent of Code puzzles in TypeScript: a command-line tool and an importable library, shipped together.

## Language

**Package**:
The single published npm artifact, `@nbbaier/rudolph`, containing both the **CLI** and the **Library**.
_Avoid_: Using "package" to mean only the importable code

**CLI**:
The `rudolph` command, which scaffolds a **Project** and talks to the Advent of Code site on its behalf.
_Avoid_: Tool, binary

**Library**:
The code a **Project** imports from the **Package** while solving and testing puzzles.
_Avoid_: Package, utils

**Project**:
A user's Advent of Code repository, which depends on the **Package** locally and holds their solutions.
_Avoid_: Workspace, repo

**Solution**:
The code a **Project** holds for one day's puzzle, exposing an answer function for each of the puzzle's two parts.
_Avoid_: Runner, script

**Example**:
One puzzle input paired with its expected answer for one part.
_Avoid_: Test case, test data

**Sample**:
The single **Example** input a day stores on its own, shared by both parts; not every day has one.
_Avoid_: Using "sample" for any **Example**
