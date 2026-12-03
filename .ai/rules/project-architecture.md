# Rule: project-architecture

> little.bootstrapper Universal AI Rule (Core) — applies across Open Code, Antigravity, Claude, Codex, and Cursor.

- Architecture Pattern: `modular`
- Folder Organization: `module-based`
- File Naming Convention (per workspace): `apps/cli: kebab-case`
- File naming defaults by language: TypeScript `kebab-case`, Rust & Go `snake_case` (required for module identifiers), Solidity `PascalCase`.
- Test File Organization: `dedicated-tests`
- Strict Boundaries: `true`
- Path Aliases: `true`
- Barrel Exports: `true`
- Separated UI Packages: `packages/ui-web` and `packages/ui-mobile` (only what this stack uses); CLI UI components live inside the Ink app.
- Native workspaces (Go, Rust, Solidity) are orchestrated through Nx plugins: @nx-go/nx-go for Go with go.work, @monodon/rust for Rust with a root Cargo workspace, and nx:run-commands for Foundry/Hardhat. Each native project exposes build, test, typecheck, and (for apps) start/dev targets.
- **Atomic Unit Isolation**: `src/commands/`, `src/modules/`, `src/ui/screens/`, `src/types/`, `src/assets/` with barrel-only cross-module imports.
