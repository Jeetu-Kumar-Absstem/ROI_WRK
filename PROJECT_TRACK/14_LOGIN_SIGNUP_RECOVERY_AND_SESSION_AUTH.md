# Stage 14: Login, Signup, Password Recovery & PHP Session Auth

Date: 2026-12-15
Branch: `roi-php`

## Summary of Changes

Implemented the authentication UI and server-side Supabase Auth session flow matching the original React application (`src/components/Login.tsx`, `src/components/PasswordRecovery.tsx`, and `src/App.tsx`):
1. **Login & Signup View (`views/auth/login.php` + `css/auth.css`)**:
   - Exact radial-blue gradient + 38px grid backdrop, left dark-slate hero card (`Absstem ROI Calculators`, `Secure access for industrial ROI planning.`, 3 product benefit cards), and right frosted-white auth card with `Sign In` / `Create Account` toggle.
   - Sign In form (`Email address`, `Password` with show/hide Eye toggle, `Forgot password?` action, `Sign In` submit).
   - Create Account form (2-column responsive grid with `Full name`, `Company name`, `Country` with all 22 countries, `Email address`, `Phone number`, `Engineer reference`, `Password`, `Confirm password` with Eye toggles, and `Complete Registration` submit).
2. **Password Recovery View (`views/auth/password-recovery.php`)**:
   - Exact centered `Password Recovery` card (`Set a new password`, verifying banner, alerts, `New password` + `Confirm new password` with Eye toggles, `Update Password` & `Back` controls) activated via `?mode=recovery`, `/reset-password`, or Supabase `#access_token=...&type=recovery` links.
3. **Server-Side Supabase Auth Proxy (`api/auth.php`) & PHP Session Gating (`index.php` + `js/auth.js` + `js/app.js`)**:
   - Reads `ABSSTEM_SUPABASE_URL` and `ABSSTEM_SUPABASE_ANON_KEY` strictly server-side via `absstem_php_config()` (`includes/config.php`); `.env` values are never rendered into HTML or frontend JavaScript.
   - Manages PHP `$_SESSION['roi_auth']` HttpOnly session cookies across `status`, `login`, `signup` (including `profiles` upsert when immediate session exists), `recover`, `exchange_hash`, `update_password`, and `logout` (`Sign Out` button on the workspace pill bar).
   - Supports PHP `curl`, PHP `openssl` streams (`http_get_last_response_headers()` for PHP 8.5 compatibility, avoiding deprecated `$http_response_header` compile notices corrupting JSON), and system `curl -K -` with `C:\Windows\System32\curl.exe` resolution + `ssl-no-revoke` and stdin header config so credentials stay out of process arguments.
   - Added a hidden `autocomplete="username"` input inside `[data-auth-form="recovery"]` to resolve Chrome's password-form accessibility console notice.

## Files Created
- `php-rebuild/api/auth.php`
- `php-rebuild/css/auth.css`
- `php-rebuild/js/auth.js`
- `php-rebuild/views/auth/login.php`
- `php-rebuild/views/auth/password-recovery.php`
- `php-rebuild/PROJECT_TRACK/14_LOGIN_SIGNUP_RECOVERY_AND_SESSION_AUTH.md`

## Files Modified
- `php-rebuild/index.php`
- `php-rebuild/js/app.js`
- `php-rebuild/PROJECT_TRACK/PROJECT_TRACKER.md`

## Verification Summary
- PHP syntax checks (`php -l`) passed on all PHP files; JS syntax checks (`node --check`) passed on all JS modules.
- Playwright Chromium verification (`verify_auth.mjs`) verified Sign In, Create Account, Password Recovery, Eye/EyeOff password visibility toggles, empty-email Forgot Password & password-mismatch validations, `api/auth.php` status/validation responses, desktop (`1440x900`) & mobile (`390x844`) zero-overflow layouts, and visual screenshot match with zero browser console or page errors.
