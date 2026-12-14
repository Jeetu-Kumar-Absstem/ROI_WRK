# 09 — PHP Environment File Protection

Date: 2026-12-14
Branch: `roi-php`
Status: Verified.

The PHP application uses `php-rebuild/.env` for local configuration. The file is intentionally local and must never be committed.

## Protection

- The repository root `.gitignore` already ignores `.env`, `.env.local`, and local environment variants.
- Added `php-rebuild/.gitignore` with `.env` and `.env.*` rules plus an exception for `.env.example`.
- Verified `git check-ignore -v php-rebuild/.env` resolves to `php-rebuild/.gitignore`.
- Verified `php-rebuild/.env` is not tracked by Git and does not appear in the commit history inspected.
- `php-rebuild/.env.example` remains the safe template for sharing variable names without values.

No credentials were printed, copied into documentation, or changed.
