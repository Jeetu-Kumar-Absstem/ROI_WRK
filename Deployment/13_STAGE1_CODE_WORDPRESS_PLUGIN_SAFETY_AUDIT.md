# Stage 1: Complete Code and WordPress Plugin Safety Audit

## ABSSTEM ROI Calculator — `test-roi` Branch

Audit date: 2026-12-04  
Audit type: Read-only code, plugin, integration, and security audit  
Target test page: `https://absstem.com/roiCalculator/`  
Existing production page: `https://absstem.com/calculators/`

## Audit scope

This audit inspected the React/Vite application, WordPress plugin, generated plugin assets, authentication helpers, CSS configuration, deployment manifests, and existing project documentation.

No files were modified, created, deleted, regenerated, committed, pushed, deployed, or uploaded as part of the audit.

## 1. Project and Git verification

- Project directory: `C:\Users\HP\Desktop\ROI_ABSSTEM\ROI_WRK`
- Current branch: `test-roi`
- Current commit: `5ea35cf1e4a82958117179492841187bbb766ff3`
- Working tree: clean
- `hostinger-migration`: available locally
- `hostinger-branch`: not available locally
- No branch switch, reset, clean, merge, commit, or push was performed.

The current branch differs from `hostinger-migration` in the recent test-page routing, plugin, deployment manifest, and generated asset additions. The requested `hostinger-branch` comparison could not be performed because that branch is not available locally.

## 2. WordPress plugin architecture

The plugin registers the unchanged shortcode:

```text
[absstem_roi_calculator]
```

The shortcode renders:

```html
<div data-absstem-roi-calculator></div>
```

React searches for that attribute and mounts the calculator inside the element. WordPress, Astra, and Elementor continue to own the page shell, header, footer, global widgets, and SEO content.

The plugin supports:

- Primary page slug: `calculators`
- Additional test page slug: `roiCalculator`
- Lowercase WordPress-normalized alias: `roicalculator`
- Recovery routes for the configured calculator slugs
- Legacy `/reset-password` compatibility

Assets are enqueued during `wp_enqueue_scripts` only when WordPress identifies a configured calculator page or recovery request. The plugin does not modify Astra, Elementor, WordPress core, or other plugins.

Activation and deactivation only register and flush rewrite rules. No persistent plugin options, custom tables, user data, or site-wide settings are created or modified.

## 3. Findings

| Area | Status | Finding | File/line reference | Recommendation |
|---|---|---|---|---|
| Branch/worktree | PASS | Correct `test-roi` branch with a clean working tree | Git status | Preserve branch discipline |
| Shortcode contract | PASS | Shortcode output matches the React mount selector | `wordpress-plugin/absstem-roi/absstem-roi.php:323-334`, `src/main.tsx:6-14` | Keep the shortcode unchanged |
| React mounting | PASS | React mounts through the shortcode element and adds a mounted attribute | `src/main.tsx:16-55` | Verify in Elementor staging |
| Duplicate mounting | WARNING | A second call in the same module unmounts the current root instead of simply returning | `src/main.tsx:35-37` | Return without unmounting an already-mounted root |
| Standalone fallback | WARNING | React falls back to any element with `id="root"` | `src/main.tsx:12-14` | Consider disabling this fallback for WordPress builds |
| Page-specific assets | PASS | Assets are restricted to primary/additional pages and recovery routes | `absstem-roi.php:341-377` | Verify with WordPress network inspection |
| PHP hooks | WARNING | Rewrite, request, query-variable, canonical, init, and enqueue hooks exist globally, although most return quickly | `absstem-roi.php:379-460` | Profile on staging and avoid unnecessary page lookups if needed |
| PHP naming | PASS | Functions use the `absstem_roi_` prefix | Plugin file | Prefixing is adequate for this plugin |
| Activation behavior | PASS | Activation/deactivation only manage rewrite rules | `absstem-roi.php:462-471` | No persistent-data cleanup is currently required |
| Manifest validation | PASS | Entry, dependencies, stylesheets, public files, and traversal paths are validated | `absstem-roi.php:59-247` | Retain validation |
| Script execution mode | FAIL / HIGH | Vite output uses dynamic imports, but the plugin does not explicitly enqueue the entry as `type="module"` | `absstem-roi.php:311-317`, generated entry bundle | Resolve or explicitly validate module loading before staging |
| Asset base path | PASS | Generated assets use `/wp-content/plugins/absstem-roi/assets/` | `manifest.json`, generated JavaScript | Verify from the live WordPress origin |
| CSS utility scope | PASS | Tailwind utilities are prefixed with `.roi-calculator`; preflight is disabled | `tailwind.config.js` | Retain configuration |
| Global CSS variables | WARNING / LOW | Generated CSS contains a global `*,:before,:after` Tailwind variable selector | `assets/index-fb6fa6d6.css` | Scope generated custom-property declarations if required |
| Print CSS | WARNING / MEDIUM | Global `@page` sets A4 size and margins for the whole page | `src/index.css:5-8` | Verify WordPress-wide print behavior |
| Font declarations | WARNING / LOW | `@font-face` declarations are global, although usage is mostly calculator-scoped | `src/App.tsx:15-36` and related components | Use a calculator-specific font family if needed |
| JavaScript listeners | PASS | Resize listeners are removed during cleanup | `src/components/StaticChartComponents.tsx` | Retain cleanup behavior |
| Global JavaScript behavior | WARNING | Vite preload code uses `document`, `MutationObserver`, and dynamically inserted links | Generated entry bundle | Verify coexistence with optimization plugins |
| Promise error handling | WARNING / MEDIUM | Several auth/session promises lack outer `try/catch` handling | `src/App.tsx:53-84`, `src/components/Login.tsx:109-145` | Add user-visible rejection handling |
| Secrets | PASS | No service-role key or private credential pattern was found | Source and plugin scan | Keep `.env` and server secrets out of deployment |
| Authentication | NOT VERIFIED | URL handling supports both paths, but real Supabase flows were not tested | `src/utils/authUrls.ts` | Test real signup, confirmation, recovery, and refresh |
| Astra/Elementor changes | PASS | No Astra, Elementor, core, or theme files are modified | Repository inspection | Confirm the actual staging template |
| Direct refresh | NOT VERIFIED | Depends on WordPress page and rewrite resolution | Plugin rewrite logic | Test direct page and recovery refreshes |

## 4. React mounting and routing details

React mounts automatically when the bundle loads:

1. It searches for `[data-absstem-roi-calculator]`.
2. If not found, it searches for `#root`.
3. If neither exists, it logs an error and exits.
4. It marks the element with `data-absstem-roi-mounted`.
5. It renders the shared `App` component inside `.roi-calculator`.

The application recognizes:

- `/calculators/`
- `/calculators/reset-password`
- `/roiCalculator/`
- `/roiCalculator/reset-password`
- `/roicalculator/`
- `/roicalculator/reset-password`
- Legacy `/reset-password`

No second React application or duplicated calculator implementation exists.

## 5. CSS isolation findings

Positive findings:

- Tailwind preflight is disabled.
- Utility selectors are generated beneath `.roi-calculator`.
- No global `body`, `html`, heading, link, button, or form reset was found.
- Calculator positioning and overflow rules are generally scoped.

Remaining risks:

- `@page { size: A4; margin: 12mm; }` is global and may affect printing of surrounding Elementor content.
- Generated Tailwind CSS includes a global custom-property selector.
- `@font-face` declarations are global.
- Print rules use fixed and absolute positioning and require browser verification.

## 6. JavaScript and runtime isolation

The application uses Supabase authentication, browser history/location APIs, dynamic chunk loading, resize listeners, PDF generation, and temporary download links.

No custom global variables, `localStorage`, `sessionStorage`, `postMessage`, or global application event handlers were found in the source.

Potential runtime concerns:

- Vite’s generated preload helper interacts with the document head.
- Authentication calls may reject without an outer error boundary.
- React has no application-level error boundary.
- Elementor AJAX or delayed shortcode insertion is not explicitly supported.

## 7. Vite and plugin asset audit

The plugin manifest references:

- Entry JavaScript: `index-d69944f8.js`
- CSS: `index-fb6fa6d6.css`
- Dynamic JavaScript: `index.es-7fc29f4c.js`, `purify.es-2a6231f9.js`

All manifest-referenced files, fonts, and letterhead assets exist.

### Important module-loading issue

The generated entry bundle contains dynamic imports. The plugin currently calls `wp_enqueue_script()` without explicitly setting `type="module"`.

This may cause dynamic chunks to resolve relative to the WordPress page URL instead of the plugin asset URL, potentially breaking PDF-related functionality or other lazy-loaded code.

This must be resolved or verified in a browser before staging installation.

## 8. Supabase and authentication findings

Code-level verification shows:

- Signup redirects use the current calculator page path.
- Password recovery redirects use the current calculator page path.
- Both calculator routes are recognized.
- No private Supabase service key is present in the client source.

The following were not tested:

- Supabase redirect allowlist
- Confirmation emails
- Password reset emails
- Hash-token recovery
- PKCE recovery
- Session persistence
- Database permissions and RLS
- Edge Function CORS and email delivery

These require a real browser and the connected Supabase project.

## 9. Failure and rollback analysis

| Failure | Current behavior | Impact |
|---|---|---|
| PHP syntax error | Plugin may fail during load | Potential WordPress/plugin failure |
| Invalid manifest | Assets are not enqueued; debug message may be logged | Calculator unavailable, unrelated pages should remain unaffected |
| Missing JavaScript | Entry validation aborts enqueue | Calculator unavailable |
| Missing CSS | Stylesheet validation aborts enqueue | Calculator unavailable |
| Missing mount element | React logs an error and exits | Calculator unavailable on that page |
| React runtime exception | No React error boundary | Browser error may leave calculator unusable |
| Supabase unavailable | Some errors are displayed; rejected promises may remain unhandled | Authentication or persistence may fail noisily |
| Direct page refresh | Depends on WordPress permalink/page resolution | May return a WordPress 404 or wrong page if rewrite behavior is incorrect |
| Plugin deactivation | Assets and shortcode behavior stop; rewrite rules are flushed | Calculator page loses its React content |
| Plugin deletion | Shortcode no longer renders calculator assets | Existing WordPress page remains but calculator disappears |

Rollback is to deactivate the plugin and remove the shortcode from the test page. The existing `/calculators/` Elementor page is not modified by this audit.

## 10. Safe validations executed

| Command/check | Result |
|---|---|
| `git branch --show-current` and commit inspection | PASS |
| `git status --short --branch` | PASS; clean worktree |
| PHP syntax check with PHP 8.6 executable | PASS |
| `npx tsc --noEmit` | PASS; environment emitted an npm wrapper access warning but exited successfully |
| `npm run lint` | PASS |
| Manifest JSON validation | PASS |
| Manifest-referenced asset existence | PASS; 10 files checked |
| Forbidden secret-pattern scan | PASS |
| Generated CSS selector scan | WARNING; global `@page` and Tailwind variable selector found |
| `git diff --check` | PASS |
| Production build regeneration | NOT RUN; audit was read-only |
| WordPress runtime test | NOT VERIFIED |
| Browser test | NOT VERIFIED |
| Supabase authentication test | NOT VERIFIED |

## 11. Risk assessment

### High

- Vite dynamic-import loading may fail because the WordPress enqueue path does not explicitly mark the entry script as a module.

### Medium

- Global print settings may affect surrounding Elementor content.
- Authentication promise rejections may create unhandled browser errors.
- WordPress rewrite behavior and recovery URL preservation are unverified.
- WordPress optimization or caching plugins may change script execution behavior.

### Low

- Global Tailwind custom properties.
- Global font-face declarations.
- `#root` fallback mounting risk.
- PHP lookup overhead on unrelated requests.

## 12. Deployment readiness

# NOT READY

The code passes local PHP, TypeScript, lint, manifest, asset, and secret-pattern checks. However, the module-script behavior and all WordPress, browser, Elementor, and Supabase runtime behavior remain unresolved or unverified.

## 13. Required next steps

1. Resolve or explicitly verify module-script and dynamic-import loading in WordPress.
2. Install the plugin only in staging.
3. Create the Elementor page with `[absstem_roi_calculator]`.
4. Confirm the final normalized permalink for `/roiCalculator/`.
5. Verify asset requests and browser console output.
6. Confirm unrelated WordPress pages do not load calculator assets.
7. Test login, signup, email confirmation, password recovery, refresh, and logout.
8. Test all calculator tabs, PDF generation, email submission, CORS, and responsive layouts.
9. Verify Astra header/footer, consent controls, floating widgets, and Elementor styling remain unchanged.
10. Reassess production readiness only after staging results are recorded.

