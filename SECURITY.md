# Security Policy

## Reporting

Please report security issues privately to the repository owner through GitHub Security Advisories or a private channel. Do not open public issues for sensitive vulnerabilities.

## Scope

This repository is a static portfolio site. It contains no backend, database, or user authentication.

## Guidelines

- Do not commit secrets or tokens.
- Use `GITHUB_TOKEN` only in local env/CI secrets when needed.
- Demo commands in this site must not expose Docker sockets or run arbitrary remote scripts.
