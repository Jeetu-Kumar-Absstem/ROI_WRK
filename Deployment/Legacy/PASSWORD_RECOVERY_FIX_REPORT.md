# Password Recovery Fix Report

**Date:** 2026-11-19  
**Target:** Local Vite development, future Hostinger `/calculators/` deployment, and existing root-path Vercel deployment  
**Status:** Code fix implemented and static checks pass; real Supabase email flow remains pending

## Result

The source contained a confirmed recovery-flow inconsistency:

- `App.tsx` returned immediately from its auth effect in recovery mode.
- `PasswordRecovery.tsx` therefore did not receive the manual hash-processing behavior described in its own comment.
- `PasswordRecovery.tsx` immediately called `getSession()` and could report an invalid link before Supabase URL processing or an auth-state event completed.
- Recovery and signup URLs were hardcoded to the Hostinger production path, so local development and the root-path Vercel deployment did not receive environment-appropriate callbacks.

The smallest safe fix was implemented without changing the Supabase client architecture, calculator formulas, PDF functionality, dependencies, database, Edge Functions, WordPress, Hostinger, DNS, or `dist`.

## Files inspected

- `src/App.tsx`
- `src/components/PasswordRecovery.tsx`
- `src/components/Login.tsx`
- `src/utils/supabaseClient.ts`
- `vite.config.ts`
- `src/main.tsx`
- Existing environment-variable references and migration reports

## Files modified

### `src/utils/authUrls.ts` — added

Added shared URL helpers that combine:

- `window.location.origin`
- `import.meta.env.BASE_URL`

The base path is normalized to end in `/`, then used to generate:

- the calculator application URL
- the password recovery URL

This produces no hardcoded localhost or production origin in shared recovery logic.

### `src/components/Login.tsx`

- `resetPasswordForEmail` now receives `getRecoveryRedirectUrl()`.
- Signup confirmation now receives `getCalculatorBaseUrl()`.

### `src/App.tsx`

- Recovery cancel navigation now uses the current origin and Vite base path.
- The existing non-recovery hash fallback now redirects to the dynamically generated recovery URL.
- The non-recovery hash cleanup now returns to the dynamically generated calculator base URL.
- Existing support for both `/calculators/reset-password` and `/reset-password` remains unchanged.

### `src/components/PasswordRecovery.tsx`

Added one recovery-session initializer and one auth listener:

1. Subscribe to `onAuthStateChange` before processing the callback.
2. Check for an already-established session first.
3. If a `code` query parameter is present and no session exists, call `exchangeCodeForSession(code)` for PKCE compatibility.
4. Otherwise allow the Supabase client’s normal hash-token processing to complete.
5. If both hash tokens are present and no session has appeared, use `setSession` as a narrowly scoped fallback.
6. Wait briefly for asynchronous URL processing before showing the invalid/expired-link message.
7. Clear the timeout when a session becomes ready.
8. Unsubscribe the listener on unmount.
9. Use the dynamic calculator base URL after a successful password update.

The implementation avoids exchanging a code when the SDK has already established the session and avoids duplicate listeners.

## Generated URL behavior

The URL helper uses the build-time Vite base path while taking the origin from the current browser.

| Build/runtime | `import.meta.env.BASE_URL` | Generated recovery URL |
|---|---:|---|
| Local development | `/` | `http://localhost:5173/reset-password` |
| Hostinger production build | `/calculators/` | `https://absstem.com/calculators/reset-password` |
| Existing Vercel root deployment | `/` | `https://returnoninvestmentmoduleforabsstem.vercel.app/reset-password` |

The Vercel row assumes the existing Vercel deployment origin. The code does not hardcode that origin; it uses whichever origin is serving the application.

Signup confirmation similarly resolves to the calculator base URL:

- Local: `http://localhost:5173/`
- Hostinger: `https://absstem.com/calculators/`
- Vercel root: the current Vercel origin with `/`

## Supabase token and session handling

The browser client in `src/utils/supabaseClient.ts` remains unchanged and continues to use the existing `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` values.

The recovery component now supports the relevant callback shapes without forcing an unnecessary exchange:

- Hash-based implicit recovery: the Supabase client’s default URL handling and `PASSWORD_RECOVERY`/session event are used; the explicit `setSession` path is only a fallback when both tokens are still present and no session exists.
- PKCE authorization-code recovery: a `code` query parameter is exchanged only after checking that the SDK has not already established a session.
- Direct opening in a new tab: initialization subscribes before checking session state and waits for asynchronous callback processing.
- Refresh: a persisted recovery session is accepted by `getSession()`; a callback still containing a code or hash can be processed again through the guarded path.
- Invalid/expired link: the user receives `Invalid or expired recovery link. Please request a new one.` after processing fails or the short callback wait expires.
- Normal login/session behavior: the existing App-level session listener and default Supabase persistence remain in place.

## Checks performed

| Check | Result |
|---|---|
| TypeScript | PASS — `tsc -b --pretty false` |
| ESLint | PASS — `eslint src --report-unused-disable-directives --max-warnings 0` |
| Local URL assertion | PASS — generated `http://localhost:5173/reset-password` |
| Hostinger URL assertion | PASS — generated `https://absstem.com/calculators/reset-password` |
| Vercel URL assertion | PASS — root-path URL generated from the current origin/base configuration |
| Existing production `dist` | Preserved; not rebuilt or overwritten for this fix |
| Calculator formulas | Unchanged |
| PDF functionality | Unchanged |
| Packages | Unchanged |
| Supabase dashboard/backend | Not modified |

No real Supabase email was sent during this task. No password update, token exchange against the live project, or persistent-session browser test is claimed as passed.

## Supabase dashboard configuration required

Do not modify the dashboard as part of this code change. The Auth URL configuration must allow these recovery URLs:

```text
http://localhost:5173/reset-password
https://absstem.com/calculators/reset-password
https://returnoninvestmentmoduleforabsstem.vercel.app/reset-password
```

The signup confirmation destinations should also be allowed:

```text
http://localhost:5173/
https://absstem.com/calculators/
https://returnoninvestmentmoduleforabsstem.vercel.app/
```

The exact existing Vercel origin should be retained if the project uses a different configured Vercel domain.

### Email templates

The password-recovery template should use Supabase’s dynamic `{{ .RedirectTo }}` value when constructing its action link. The signup-confirmation template should likewise use the supplied dynamic redirect value rather than hardcoding a Hostinger, localhost, or Vercel URL.

No template change is required if both templates already use the Supabase-provided redirect placeholder. If either template hardcodes a URL, update the template in the dashboard separately and verify all three environments.

## Manual test with a disposable account

Perform this test separately for local development and the future deployed environment:

1. Add the corresponding URL to the Supabase Auth redirect allowlist.
2. Start the app at the intended origin, or open the deployed calculator URL.
3. Create a disposable account with an email address you control.
4. Complete the confirmation link and verify the app opens at the calculator base URL.
5. Sign out, then use **Forgot password**.
6. Open the recovery email link in a new browser tab or private window.
7. Confirm the URL is exactly the environment-specific recovery URL, with Supabase callback parameters attached.
8. Confirm the page remains on the recovery form while the session is established; it must not briefly redirect to the login screen.
9. Refresh the recovery page before submitting the new password.
10. Set a new password and wait for the redirect to the calculator base URL.
11. Sign in with the new password.
12. Repeat with an expired or already-used link and confirm the clear invalid/expired message.
13. Inspect the browser console and network panel for failed Supabase requests or duplicate token exchanges.

For local testing, use:

```text
http://localhost:5173/reset-password
```

For a future Hostinger build, use:

```powershell
$env:VITE_BASE_PATH = '/calculators/'
```

and test:

```text
https://absstem.com/calculators/reset-password
```

Do not test the future Hostinger URL until the artifact is actually deployed and the documented Hostinger rewrite rules are applied. The code is prepared for that configuration; deployment has not occurred.

## Remaining known risks

- Real Supabase email delivery and password update are still unverified.
- The actual callback format emitted by the configured Supabase email templates must be observed once with a disposable account.
- Supabase Site URL, redirect allowlist, confirmation/recovery templates, and session expiry settings remain dashboard responsibilities.
- Hostinger’s root WordPress exclusion and nested calculator fallback remain external deployment requirements.
- The existing Vercel and Hostinger builds must be produced with their respective base-path settings; this fix does not replace the build process.

## Final status

- **Ready for local password-recovery testing:** Yes. TypeScript, ESLint, and the local URL generation assertion pass.
- **Configured correctly for a future Hostinger production build:** Yes, at the source/configuration level. Build with `VITE_BASE_PATH=/calculators/`; no Hostinger deployment is claimed.
- **Completely resolved:** Not yet. Real recovery email/session/password-update testing is still required.
- **Exact next test:** Run the disposable-account sequence above locally, beginning with a password-reset request and opening the received link in a new private browser tab, then repeat after the Hostinger artifact is actually deployed.
