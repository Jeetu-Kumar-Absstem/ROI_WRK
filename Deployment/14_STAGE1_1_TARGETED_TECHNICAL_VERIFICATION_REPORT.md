# ABSSTEM ROI – Stage 1.1 Targeted Technical Verification

Audit date: 2026-12-04  
Branch: `test-roi`  
Audit type: Read-only verification  
Target: `/roiCalculator/`

## Scope

This report verifies the findings from Stage 1 without modifying files, configuration, dependencies, generated assets, or Git state.

## 1. Vite dynamic imports and WordPress script loading

Manifest entry:

```text
wordpress-plugin/absstem-roi/assets/index-d69944f8.js
```

Static inspection found:

- No executable static ES module imports.
- No executable static exports.
- No `import.meta` usage.
- Two dynamic `import()` calls.
- Vite’s `modulepreload` helper is included.
- Dynamic chunks are `purify.es-2a6231f9.js` and `index.es-7fc29f4c.js`.

The apparent `import ws from "ws"` matches are embedded library/source text, not executable top-level module syntax.

The plugin enqueues the entry with normal `wp_enqueue_script()` at:

```text
wordpress-plugin/absstem-roi/absstem-roi.php:311-317
```

Dynamic `import()` is valid inside classic scripts. It does not require the original script element to use `type="module"`. The browser resolves the relative dynamic import against the active script URL, so the generated chunks resolve from:

```text
/wp-content/plugins/absstem-roi/assets/
```

The HTML Standard documents that dynamic imports work in both classic and module scripts and resolve relative to the active script. Therefore, the previous conclusion that `type="module"` was definitely required is disproved. The Vite modulepreload helper is useful for preloading and fallback behavior but is not, by itself, proof that a module script tag is required.

### Result

**PASS — code-level verification.**

No code change is required based on static inspection. Browser testing is still required to confirm that deployed dynamic chunks are requested from the plugin asset directory.

Required browser test:

1. Open `/roiCalculator/` in staging.
2. Trigger PDF generation or another lazy-loaded feature.
3. Inspect the Network panel.
4. Confirm requests target `/wp-content/plugins/absstem-roi/assets/`.
5. Confirm there is no `Failed to fetch dynamically imported module` error.

## 2. CSS global impact

### Global `@page`

Source: `src/index.css:5-8`

```css
@page {
  size: A4;
  margin: 12mm;
}
```

This is genuinely global at print time and can affect printing of the surrounding Elementor document.

Result: **WARNING — non-blocking for screen staging.**

### Tailwind custom-property selector

Generated CSS contains a global selector equivalent to:

```css
*,:before,:after { --tw-... }
```

This only defines Tailwind custom properties. It does not reset margins, fonts, buttons, links, headings, or layout.

Result: **WARNING — low practical risk and non-blocking.**

### Global `@font-face`

Runtime font declarations exist in:

- `src/App.tsx:15-35`
- `src/components/Login.tsx:7-22`
- Related calculator/report components

The `Lufga` family is explicitly used by calculator elements. No global `body`, `html`, heading, link, button, or form font rule was found.

Result: **WARNING — low practical conflict risk and non-blocking.**

### Print CSS

Print-specific rules are scoped beneath `.roi-calculator`, including letterhead, tables, charts, report pages, positioning, and visibility rules.

References:

- `src/index.css:40-206`
- `src/index.css:304-306`

Result: **PASS for selector isolation.** The separate global `@page` rule remains a print-only warning.

## 3. React mounting

References:

- `src/main.tsx:12-14`
- `src/main.tsx:27-53`

### Duplicate mounting

When `mountCalculator()` is called again in the same module instance, it returns the `unmountCalculator` function but does not invoke it. Therefore, the second call does not itself unmount the current calculator.

The mounted attribute also prevents another bundle instance from mounting into the same element.

Result: **Original duplicate-unmount finding disproved.**

### `#root` fallback

The code falls back to `document.getElementById('root')` when the shortcode mount is absent. If an unrelated WordPress element uses `id="root"`, the calculator could mount there.

Result: **WARNING — genuine but low risk.**

Safest WordPress behavior: require `[data-absstem-roi-calculator]` for the plugin build and retain `#root` only for standalone development.

## 4. PHP plugin isolation

### `wp_enqueue_scripts`

Reference: `absstem-roi.php:372-377`

Runs on front-end requests, checks configured calculator pages, and enqueues assets only on matching pages. It performs page/slug lookups on other pages but does not enqueue assets there.

Result: **PASS**, with minor page-detection overhead.

### `init`

Reference: `absstem-roi.php:379-393`

Runs on every request and registers recovery rewrite rules in memory. It does not flush rewrite rules on every request.

Result: **PASS.**

### `query_vars`

Reference: `absstem-roi.php:395-398`

Adds only `absstem_roi_recovery` to WordPress query variables.

Result: **PASS.**

### `request`

Reference: `absstem-roi.php:400-429`

Changes query variables only when the plugin recovery query variable is present, mapping recovery URLs to the matching calculator page.

Result: **PASS**, subject to WordPress runtime testing.

### `redirect_canonical`

Reference: `absstem-roi.php:449-459`

Suppresses canonical redirects only for matching recovery URLs. Ordinary pages are unaffected.

Result: **PASS.**

### Activation and deactivation

Reference: `absstem-roi.php:462-471`

Registers and flushes rewrite rules only during activation/deactivation. It does not write options, tables, posts, users, or theme settings.

Result: **PASS.**

### Effect on `/calculators/`

If `/calculators/` is a WordPress page, the plugin intentionally treats it as the primary calculator page and may enqueue calculator assets there. If it is a separate Vercel origin, this WordPress plugin cannot affect that deployment.

The actual live routing arrangement remains unverified.

## 5. Verification summary

| Original finding | Verification | Staging impact |
|---|---|---|
| `type="module"` is required | Disproved as a definite requirement | Does not block staging |
| Dynamic chunks resolve incorrectly | Not supported by static analysis | Browser verification required |
| Global `@page` rule | Verified | Non-blocking; print testing required |
| Global Tailwind variables | Verified but limited to custom properties | Non-blocking |
| Global fonts | Verified but calculator usage is explicit | Non-blocking |
| Duplicate mounting unmounts the app | Disproved for normal invocation | Non-blocking |
| `#root` fallback risk | Verified | Low-risk recommendation |
| PHP hooks affect unrelated pages | Hooks run globally, but changes are request-specific | No confirmed unrelated-page effect |
| Existing Vercel deployment is affected | Not possible across separate origins | Confirm actual DNS/routing arrangement |

## 6. Confirmed blockers

None confirmed by this static verification.

## 7. Confirmed non-blocking issues

- Global `@page` print rule
- Global Tailwind custom properties
- Global font-face declarations
- `#root` fallback
- Minor page-detection overhead
- Missing browser, WordPress, Elementor, and Supabase runtime verification

## Conclusion

The Stage 1 high-priority module-script finding is not confirmed and should not be treated as a staging blocker. The implementation is suitable for targeted staging verification, provided the dynamic chunk requests, PDF flow, WordPress rendering, and authentication flows are tested in a real browser environment.

No code changes were made during this verification.
