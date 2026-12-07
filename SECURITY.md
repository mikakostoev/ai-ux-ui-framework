# Security Policy

## Supported versions

The latest commit on `main` is the only supported version. The npm package
(release `1.0.0`+) is supported once published.

## Reporting a vulnerability

Do not open a public issue for security problems. Report them privately:

1. Open a GitHub Security Advisory: **Security → Advisories → Report a
   vulnerability** in the repository, or
2. Email the maintainer.

Please include:

- A description of the vulnerability
- Steps to reproduce
- Affected versions / commit
- Possible impact

You will receive an acknowledgement within 7 days. We will coordinate a fix
and disclose after a patch is released, crediting the reporter if desired.

## Scope

The project is a local, single-user workflow tool:

- The MCP server runs over stdio and only mutates a local SQLite database in
  the project directory.
- Tool input is validated with Zod schemas; state transitions are guarded by
  the state machine.
- Issues in this area: MCP tool argument validation, SQLite database handling,
  project scaffolding (`vibe-design init`) writing files into directories.
