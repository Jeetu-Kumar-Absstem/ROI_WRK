# ABSSTEM WordPress Technical Audit

**Audit date:** 2026-11-24  
**Workspace:** `C:\Users\HP\Desktop\absstem_website_code`  
**Mode:** Read-only investigation. The only created file is this report.

## 1. Executive Summary

The workspace contains a WordPress document root with WordPress core, the Astra parent theme, an Astra Child theme, Elementor, Elementor Pro, Forminator, Yoast SEO, WP Mail SMTP, security, migration and history plugins, media uploads, and WordPress content-import exports.

The verified global website shell is Astra/Astra Child:

- Astra `header.php` calls `astra_header()`.
- Astra `footer.php` calls `astra_footer()` and `wp_footer()`.
- The Astra Header/Footer Builder attaches the configured header, navigation, mobile header, footer rows, footer menus, HTML blocks and widgets to those hooks.
- The Astra Child theme adds global CSS, JavaScript, `wp_head` output, a CookieYes loader, a site-wide ROI Calculator tab, a Forminator modal, and an external CRM widget through `wp_footer`.
- Normal WordPress page templates call `get_header()` and `get_footer()`, so they inherit this shell automatically.

The source tree does not contain the live WordPress database. Therefore the exact active theme setting, menu assignments, Astra Customizer values, Elementor template records, `/calculators/` page row, page content, shortcode attributes, plugin activation state, and Hostinger runtime configuration are not locally verifiable.

The strongest integration conclusion is that React should render inside normal WordPress page content. A shortcode or purpose-built WordPress integration that mounts React inside the content area can preserve the Astra/Astra Child shell and global WordPress changes. A physical static `/calculators/` directory would bypass WordPress and would not automatically receive the header, footer, navigation, CookieYes loader, ROI tab, CRM widget, or other `wp_head`/`wp_footer` output.

## 2. Scope and Investigation Methodology

The investigation searched the supplied workspace recursively and inspected:

- WordPress bootstrap, routing and version files.
- Astra parent templates, hooks, builder markup, menu components and widgets.
- Astra Child PHP, CSS, JavaScript, templates and fonts.
- All installed plugin directories and relevant plugin headers.
- Elementor-generated CSS and available uploads/import exports.
- Must-use Hostinger plugin files.
- Root `.htaccess`, WordPress configuration names, and existing migration documentation.
- Targeted terms including `wp_footer`, `wp_head`, `get_header`, `get_footer`, `wp_enqueue_script`, `wp_enqueue_style`, `wp_nav_menu`, `add_shortcode`, `elementor`, `forminator`, `cookie`, `consent`, `whatsapp`, `roi`, `calculator`, `rewrite` and `template_redirect`.

Evidence labels used below:

- **Verified locally:** directly supported by a file in this workspace.
- **Not verified:** requires the live database, WordPress admin, browser/network inspection, or Hostinger configuration.

No PHP, CSS, JavaScript, HTML, JSON, configuration or deployment file was modified.

## 3. Overall WordPress Architecture

### 3.1 Directory structure

The supplied root has the normal WordPress layout:

| Area | Evidence | Role |
|---|---|---|
| `wp-admin/` | Present | WordPress administration code and assets. |
| `wp-includes/` | Present | WordPress core libraries and APIs. |
| `wp-content/` | Present | Themes, plugins, uploads and must-use plugins. |
| `index.php` | Present | Front controller that loads `wp-blog-header.php`. |
| `wp-load.php` | Present | WordPress bootstrap and configuration loading. |
| `wp-config.php` | Present | Database and runtime configuration; contains sensitive values and is not reproduced here. |
| `.htaccess` | Present | Apache/LiteSpeed-compatible WordPress rewrite rules. |
| `wp-content/themes/astra/` | Present | Astra parent theme. |
| `wp-content/themes/astra-child/` | Present | ABSSTEM custom child theme. |
| `wp-content/plugins/` | Present | Installed plugin source directories. |
| `wp-content/mu-plugins/` | Present | Must-use Hostinger integration code. |
| `wp-content/uploads/` | Present | Media, generated Elementor CSS, Forminator assets and import/export data. |

### 3.2 Version evidence

- Bundled WordPress core reports version `7.1.3` in [wp-includes/version.php:19](wp-includes/version.php:19). This is the version in the supplied files, not proof of the live runtime version.
- Astra reports version `4.14.0` in [wp-content/themes/astra/style.css:1](wp-content/themes/astra/style.css:1).
- Astra Child declares `Template: astra` in [wp-content/themes/astra-child/style.css:1-7](wp-content/themes/astra-child/style.css:1).

The active theme option and current runtime version are stored/configured outside the theme source and are **NOT VERIFIED — REQUIRES LIVE WORDPRESS INSPECTION**.

### 3.3 Rendering hierarchy

The relevant dependency chain is:

```mermaid
flowchart TD
    A[Browser request] --> B{Physical file or directory?}
    B -- No --> C[Root .htaccess]
    C --> D[index.php]
    D --> E[WordPress bootstrap]
    E --> F[Database query and template hierarchy]
    F --> G[Active child theme]
    G --> H[Astra parent theme]
    H --> I[Installed active plugins]
    I --> J[Page content / Elementor / shortcodes]
    J --> K[wp_head, content, wp_footer]
    K --> L[HTML response]
    B -- Yes --> M[Web server serves physical asset]
```

WordPress normally loads the child theme first and uses the parent Astra templates where the child does not provide an override. Plugins load through WordPress's plugin bootstrap, but directory presence alone does not prove activation.

### 3.4 Important custom PHP functionality

[Astra Child `functions.php`](wp-content/themes/astra-child/functions.php) contains approximately 3,700 lines of custom code, including:

- Parent/child stylesheet and script enqueueing.
- SVG upload filters.
- The generic `[iframe]` shortcode at lines 46-59.
- Page-specific timeline JavaScript through `wp_footer`.
- Custom post types for press releases, events and testimonials.
- Custom taxonomies and AJAX filtering.
- Elementor query filtering.
- Schema and SEO output.
- CookieYes, Google Tag Manager and preload injection.
- Global ROI tab, Forminator markup and CRM widget output.
- Login, redirect, image, FAQ and sitemap-related filters.

## 4. Directory and Important File Map

| File or directory | Verified responsibility |
|---|---|
| [index.php](index.php) | WordPress front controller. |
| [wp-blog-header.php](wp-blog-header.php) | Loads WordPress environment and template execution. |
| [wp-load.php](wp-load.php) | Loads configuration and WordPress. |
| [wp-includes/version.php](wp-includes/version.php) | Bundled core version evidence. |
| [.htaccess](.htaccess) | WordPress rewrite fallback and LiteSpeed environment rule. |
| [wp-content/themes/astra/header.php](wp-content/themes/astra/header.php) | HTML shell and `astra_header()` call. |
| [wp-content/themes/astra/footer.php](wp-content/themes/astra/footer.php) | Content close, `astra_footer()`, `wp_footer()`. |
| [wp-content/themes/astra/page.php](wp-content/themes/astra/page.php) | Default page template using global shell. |
| [wp-content/themes/astra/sidebar.php](wp-content/themes/astra/sidebar.php) | Conventional content sidebar/widget area, distinct from ROI tab. |
| [wp-content/themes/astra/inc/core/theme-hooks.php](wp-content/themes/astra/inc/core/theme-hooks.php) | Astra semantic header/footer hooks. |
| [wp-content/themes/astra/inc/builder/markup/class-astra-builder-header.php](wp-content/themes/astra/inc/builder/markup/class-astra-builder-header.php) | Astra Header Builder registration and component hooks. |
| [wp-content/themes/astra/inc/builder/markup/class-astra-builder-footer.php](wp-content/themes/astra/inc/builder/markup/class-astra-builder-footer.php) | Astra Footer Builder registration and component hooks. |
| [wp-content/themes/astra/inc/builder/type/header/menu/class-astra-header-menu-component.php](wp-content/themes/astra/inc/builder/type/header/menu/class-astra-header-menu-component.php) | Header `wp_nav_menu()` rendering. |
| [wp-content/themes/astra/inc/builder/type/footer/menu/class-astra-footer-menu-component.php](wp-content/themes/astra/inc/builder/type/footer/menu/class-astra-footer-menu-component.php) | Footer menu rendering. |
| [wp-content/themes/astra-child/functions.php](wp-content/themes/astra-child/functions.php) | ABSSTEM custom PHP and global callbacks. |
| [wp-content/themes/astra-child/style.css](wp-content/themes/astra-child/style.css) | Child global styles, fonts, footer styles and ROI tab styles. |
| [wp-content/themes/astra-child/custom_script.js](wp-content/themes/astra-child/custom_script.js) | Globally enqueued custom browser behavior. |
| [wp-content/themes/astra-child/assets/blog-style.css](wp-content/themes/astra-child/assets/blog-style.css) | Additional CSS loaded for singles/pages by child PHP. |
| `wp-content/uploads/elementor/css/` | Generated Elementor CSS files such as `post-986.css`; page/template identity is not inferable from filenames alone. |
| `wp-content/mu-plugins/` | Hostinger auto-update and preview-domain code. |

## 5. Astra Parent Theme Analysis

### 5.1 Header

[Astra `header.php:35-69`](wp-content/themes/astra/header.php:35) creates the document/body shell, runs `wp_head()`, calls `wp_body_open()`, then calls:

1. `astra_header_before()`.
2. `astra_header()`.
3. `astra_header_after()`.
4. `astra_content_before()`.
5. Opens `#content` and the Astra container.

[theme-hooks.php:142-144](wp-content/themes/astra/inc/core/theme-hooks.php:142) defines `astra_header()` as the `astra_header` action.

[class-astra-builder-header.php:52-100](wp-content/themes/astra/inc/builder/markup/class-astra-builder-header.php:52) attaches Astra Header Builder output to that action when the builder is active. It registers desktop/mobile header rows and components for menus, HTML, social icons, buttons, search, account and mobile triggers.

The header component framework is global theme code. Which components are placed, their content, visibility, logo, colors and responsive settings are controlled by Astra Customizer/Header Builder settings, normally stored in the database. Those values are **NOT VERIFIED — REQUIRES LIVE WORDPRESS INSPECTION**.

### 5.2 Navigation and site identity

[class-astra-header-menu-component.php:131-147](wp-content/themes/astra/inc/builder/type/header/menu/class-astra-header-menu-component.php:131) checks `has_nav_menu()` and renders the selected theme location through `wp_nav_menu()`.

The component supports dropdown markup, desktop navigation classes and Astra's walker. [class-astra-mobile-menu-component.php](wp-content/themes/astra/inc/builder/type/header/mobile-menu/class-astra-mobile-menu-component.php) provides the mobile menu path.

The exact menu items, menu location assignments, site logo attachment, header search placement, header buttons and custom HTML are not represented in PHP. They require the database/customizer and live front-end inspection.

### 5.3 Footer

[Astra `footer.php:18-34`](wp-content/themes/astra/footer.php:18) closes the content/container, calls `astra_footer_before()`, `astra_footer()`, `astra_footer_after()`, then calls `wp_footer()`.

[class-astra-builder-footer.php:50-84](wp-content/themes/astra/inc/builder/markup/class-astra-builder-footer.php:50) attaches Footer Builder rows and components. It registers above-footer, primary-footer, below-footer, copyright, HTML, social, button and footer menu actions.

Footer navigation uses `footer_menu` through [class-astra-footer-menu-component.php:91-102](wp-content/themes/astra/inc/builder/type/footer/menu/class-astra-footer-menu-component.php:91).

The footer's actual contact text, product links, industry links, resource links, newsletter content, legal links, copyright text and any widget HTML are not hard-coded in the inspected Astra templates. They are expected to come from Astra builder settings, WordPress menus, widgets and/or database content. Exact live values are **NOT VERIFIED — REQUIRES LIVE WORDPRESS INSPECTION**.

### 5.4 Conventional sidebar

[Astra `sidebar.php:15-43`](wp-content/themes/astra/sidebar.php:15) renders the configured `sidebar-1` widget area into `#secondary` when a sidebar is active. This is a conventional content sidebar and is separate from the fixed ROI Calculator tab. Page templates include it only when `astra_page_layout()` returns a left- or right-sidebar layout.

## 6. Astra Child Theme Analysis

### 6.1 Styles and fonts

[style.css:13-29](wp-content/themes/astra-child/style.css:13) declares locally hosted Lufga regular, medium and bold fonts. [style.css:31-36](wp-content/themes/astra-child/style.css:31) applies Lufga globally to `body` and removes link underlines.

The child stylesheet also contains:

- Header dropdown behavior and responsive header rules.
- Footer builder section selectors such as `.site-footer-primary-section-3` and `.site-primary-footer-wrap`.
- Elementor-specific layout selectors.
- Product/industry side menus and page-specific sections.
- CookieYes positioning override for `.cky-consent-container.cky-box-top-left` at [style.css:1460-1463](wp-content/themes/astra-child/style.css:1460).
- ROI tab styling at [style.css:1468-1508](wp-content/themes/astra-child/style.css:1468).

The parent Astra stylesheet and generated dynamic CSS provide Astra's base layout, colors, typography controls, menu, responsive and builder styling. The child stylesheet is site customization, not a replacement for Astra.

### 6.2 Enqueues

- `astra_child_enqueue_styles()` is registered at [functions.php:11-17](wp-content/themes/astra-child/functions.php:11) and enqueues the parent stylesheet.
- The child stylesheet is also enqueued directly at [functions.php:60](wp-content/themes/astra-child/functions.php:60) using `get_stylesheet_uri()`.
- `custom_script.js` is enqueued in the footer at [functions.php:3039-3048](wp-content/themes/astra-child/functions.php:3039).
- Font Awesome is loaded from cdnjs at [functions.php:3051-3059](wp-content/themes/astra-child/functions.php:3051).
- `ajax-filter.js` is enqueued site-wide by the `wp_enqueue_scripts` callback at [functions.php:605-611](wp-content/themes/astra-child/functions.php:605).
- `blog-style.css` is enqueued on every `is_single()` or `is_page()` request at [functions.php:4063-4079](wp-content/themes/astra-child/functions.php:4063).

Because several child assets are enqueued based on broad conditionals, a normal WordPress calculator page would receive more than only its page body styles. Exact asset order still requires live HTML/network inspection.

### 6.3 Child templates

The child overrides templates for posts and custom post types, including:

- `single.php`
- `single-event.php`
- `single-press_release.php`
- `archive-event.php`
- `archive-press_release.php`
- `archive-testimonial.php`

These templates call `get_header()` and `get_footer()` and therefore preserve the global Astra shell. Normal pages fall through to Astra's parent `page.php` unless a database-selected custom template changes that behavior.

## 7. Header and Navigation Rendering Flow

```mermaid
sequenceDiagram
    participant Browser
    participant WP as WordPress
    participant Page as Page template
    participant Astra as Astra header builder
    participant DB as Database settings
    participant Child as Astra Child

    Browser->>WP: Request normal page
    WP->>Page: Select page.php or child override
    Page->>Astra: get_header()
    Astra->>Astra: header.php and astra_header()
    Astra->>DB: Read Header Builder/customizer/menu settings
    DB-->>Astra: Header rows, logo, menu locations, components
    Astra->>Child: Run wp_head and child head callbacks
    Astra-->>Browser: Header, navigation, head assets
```

### Component classification

| Component | Source/mechanism | Scope | Status |
|---|---|---|---|
| HTML/body shell | Astra `header.php` | Global normal WordPress requests | Verified locally. |
| Desktop/mobile header | Astra Header Builder | Global when builder is active | Rendering code verified; configured layout not verified. |
| Logo/site identity | Astra Header Builder site-identity component | Global | Code path verified; selected logo/settings not verified. |
| Main navigation | Astra menu component and `wp_nav_menu()` | Global | Code path verified; menu assignment/items not verified. |
| Dropdowns | Astra menu markup plus child CSS | Global header | Verified CSS/code; live behavior not tested. |
| Search/button/custom HTML | Astra builder components | Potentially global | Components exist; whether configured is not verified. |
| Scroll/fixed header behavior | Child `custom_script.js:131-145` | Globally enqueued | Verified code; it assumes Astra DOM elements. |

## 8. Footer Rendering Flow

```mermaid
flowchart TD
    A[Normal page template] --> B[get_footer()]
    B --> C[Astra footer.php]
    C --> D[astra_footer_before]
    D --> E[astra_footer action]
    E --> F[Astra Footer Builder rows/components]
    F --> G[Footer menus/widgets/HTML/social/copyright]
    G --> H[astra_footer_after]
    H --> I[wp_footer]
    I --> J[Astra Child global callbacks]
    J --> K[ROI tab, Forminator markup, CRM widget, page scripts]
```

This sequence is why a conventional WordPress calculator page can inherit future Astra header/footer changes without duplicating them in React.

## 9. ROI Floating Capsule and Modal Analysis

### 9.1 ROI tab

The ROI tab is directly verified in [functions.php:3603-3609](wp-content/themes/astra-child/functions.php:3603): an anonymous callback is attached to `wp_footer` without an explicit priority, so WordPress uses the default priority `10`.

The callback emits:

- An anchor with class `.sticky-roi-btn`.
- Relative destination `/calculators/`.
- Inline SVG calculator icon.
- Visible label `ROI Calculator`.

Its styling at [style.css:1468-1508](wp-content/themes/astra-child/style.css:1468) makes it fixed on the right edge, vertically centered, vertically written, blue, rounded on the left side, shadowed and high z-index.

This is not an Astra `sidebar.php` widget and no separate ROI plugin implementation was found. It is a child-theme global footer injection.

### 9.2 Modal/Forminator dependency

The same footer callback emits `#customModal`, `.custom-modal-content`, `.custom-close`, `#form-container`, and renders `[forminator_form id="11927"]` at [functions.php:3609-3615](wp-content/themes/astra-child/functions.php:3609).

The Forminator plugin owns the form rendering, validation and submission pipeline. The child theme supplies the shortcode invocation and custom modal markup. `custom_script.js` contains additional DOM behavior for the modal and Forminator submit button, including PDF-related interactions.

The visible ROI anchor itself is a navigation link to `/calculators/`; the inspected callback does not attach a click handler to that anchor. Whether the modal is opened by other page-specific controls is **NOT VERIFIED — REQUIRES LIVE FRONT-END INSPECTION**.

### 9.3 Scope

The callback is registered globally and has no page condition. It will run on normal WordPress pages that reach `wp_footer()`. It will not run on a physical static directory that bypasses WordPress.

## 10. Consent Preferences Analysis

Cookie consent is not supplied by a local plugin directory in the workspace. Instead, [functions.php:3183-3197](wp-content/themes/astra-child/functions.php:3183) injects a Google Tag Manager script, a preload, and the CookieYes client script through `add_head_custom()` on `wp_head`.

Verified evidence:

- Script element ID: `cookieyes`.
- External source: `cdn-cookieyes.com` with a site-specific client-data path.
- Child CSS targets CookieYes classes `.cky-consent-container` and `.cky-box-top-left`.

Not verifiable locally:

- CookieYes dashboard configuration.
- Consent categories and default states.
- Exact preference button markup.
- Cookie names, expiry, storage rules and consent API behavior.
- Whether the live page has additional CDN/plugin injection.

The CookieYes script is expected to run globally on normal WordPress pages because `wp_head()` runs from Astra `header.php`. It will not automatically run in a static React directory.

## 11. WhatsApp Widget Analysis

No WhatsApp-specific WordPress plugin directory was found. The verified custom implementation is an external CRM widget:

- Function: `absstem_crm_widget()` at [functions.php:3653](wp-content/themes/astra-child/functions.php:3653).
- Hook: `wp_footer` priority `100` at [functions.php:3684](wp-content/themes/astra-child/functions.php:3684).
- External script: `https://d3r49s2alut4u1.cloudfront.net/js/widget.js`.
- CRM ID: present in the child PHP.
- Company name: `Absstem`.
- Logo URL: a local `whatsapp.svg` upload.
- Phone number: present in the child PHP.

The callback skips the page slug `psa-plant-maintenance` at [functions.php:3655-3658](wp-content/themes/astra-child/functions.php:3655).

The source establishes an external CRM/chat widget configured with WhatsApp branding and a phone number. It does not, by itself, prove the final rendered UI, vendor name, click behavior, network requests, or whether it is technically WhatsApp rather than a CRM wrapper. Those require browser/network inspection.

## 12. Other Global Components

| Component | Local evidence | Scope/dependency | Verification status |
|---|---|---|---|
| ROI Calculator tab | Child `wp_footer` callback and `.sticky-roi-btn` CSS | Normal WordPress pages; depends on `wp_footer` | Verified locally. |
| Forminator modal/form | `[forminator_form id="11927"]` in child footer callback | Depends on Forminator plugin and footer execution | Markup invocation verified; live form configuration not verified. |
| CookieYes consent | Child `wp_head` external script | Normal pages with `wp_head`; external CookieYes account | Loader verified; behavior/settings not verified. |
| Google Tag Manager | Child `wp_head` injection | Normal pages with `wp_head`; external GTM container | Loader verified; container configuration not verified. |
| CRM/WhatsApp-branded widget | Child `wp_footer` external CloudFront widget | Normal pages except `psa-plant-maintenance` | Loader/config verified; rendered behavior not verified. |
| FAQ script | Inline footer script in child ROI/FAQ callback | Normal pages; expects `.faq-item` markup | Script verified; page coverage not verified. |
| Schema output | Multiple child `wp_head` callbacks | Front page, FAQ/blog conditions | Verified code; final output depends on query context. |
| Font Awesome | Child enqueue from cdnjs | Globally enqueued by child | Verified enqueue; CDN availability not tested. |
| Custom timeline | `wp_footer` callback conditional on `about-us` | Only `about-us` | Verified page condition and script. |
| AJAX taxonomy filter | Child enqueue and `wp_ajax_*` callbacks | Broadly enqueued; primarily archives/blog | Verified code; actual page use not verified. |

No additional local floating/chat plugin implementation was found in the installed plugin directories.

## 13. WordPress Page and Template Architecture

### 13.1 Default pages

[Astra `page.php:20-44`](wp-content/themes/astra/page.php:20) calls `get_header()`, conditionally calls `get_sidebar()`, renders `astra_content_page_loop()`, and calls `get_footer()`.

The parent `single.php`, `archive.php` and `index.php` follow the same shell pattern. The child custom templates also call `get_header()` and `get_footer()`.

### 13.2 Shortcodes and content integration

The child registers:

- `[iframe]` at [functions.php:46-59](wp-content/themes/astra-child/functions.php:46).
- `[taxonomy_filter_form]` at [functions.php:469](wp-content/themes/astra-child/functions.php:469).
- `[trimmed_title]` at [functions.php:644](wp-content/themes/astra-child/functions.php:644).
- `[blog_faqs]` at [functions.php:3571](wp-content/themes/astra-child/functions.php:3571).

The `[iframe]` shortcode is generic. Its PHP default is a Brevo/Sendinblue form URL, not the ROI application URL. Its use on `/calculators/` is stored in page content and is not locally verifiable.

### 13.3 Custom post types

The child registers press releases, events and testimonials, with corresponding archive/single templates. These are separate from the normal page route and do not establish the calculator page implementation.

### 13.4 `/calculators/`

No physical `calculators/` directory, calculator `index.html`, calculator build assets, or exact Vercel URL was found in the supplied source. The root `.htaccess` sends non-file/non-directory requests to WordPress `index.php`.

It is therefore plausible that `/calculators/` is a database-backed WordPress page, but the following are **NOT VERIFIED — REQUIRES LIVE WORDPRESS INSPECTION**:

- Page existence, ID, status, slug, parent and canonical URL.
- Page template and Astra layout settings.
- Elementor versus classic content.
- The exact embed, shortcode, HTML widget or iframe source.
- Page-specific CSS, scripts and responsive settings.
- Menu placement and SEO metadata.

## 14. Elementor Analysis

Elementor and Elementor Pro source directories are present:

- `wp-content/plugins/elementor/` — version evidence `4.2.4` in its plugin header.
- `wp-content/plugins/elementor-pro/` — version evidence `4.2.3`; requires Elementor.

Elementor-generated CSS exists under `wp-content/uploads/elementor/css/`, including many `post-*.css` files and `loop-468.css`. The child theme also:

- Uses the `elementor/query/query_args` action at [functions.php:664-670](wp-content/themes/astra-child/functions.php:664).
- Contains Elementor-specific selectors in `style.css`.
- Uses Elementor class names in `custom_script.js`.

These facts prove Elementor is used somewhere in the site source, but they do not prove that `/calculators/` is an Elementor page or that a global header/footer is supplied by Elementor Theme Builder.

No complete Elementor template export, `elementor_library` database export, display-condition record, or reliable `wp_postmeta` export was found. Elementor Pro contains the implementation code for Theme Builder and reusable templates, but installed plugin source is not evidence that those features are configured or active.

Required live checks:

1. Edit the `calculators` page and identify its editor, page template and layout settings.
2. Inspect Elementor Theme Builder templates and display conditions for header/footer/popups.
3. Inspect the page's Elementor HTML/shortcode widgets and custom CSS.
4. Record the page ID and `_elementor_data`/`_elementor_edit_mode` metadata.
5. Check whether Astra or Elementor owns the rendered header/footer on a representative live page.

## 15. `/calculators/` Current Architecture and URL Ownership

The current root rewrite rules at [.htaccess:7-21](.htaccess:7) are standard WordPress rules:

- Enable rewrite engine.
- Preserve `HTTP_AUTHORIZATION`.
- Set rewrite base `/`.
- Exclude `index.php` itself.
- Exclude existing files and directories.
- Route all other requests to `/index.php`.

No physical calculator directory is present, so this checkout does not currently demonstrate static URL ownership. If the live database has a `calculators` page, WordPress would resolve that slug through the page query after the rewrite.

A physical `/calculators/` directory would be recognized as a directory before the WordPress non-directory fallback. That would serve the static application and bypass the WordPress lifecycle for that path. Nested client-side routes need a server fallback, but the exact server behavior and Hostinger/LiteSpeed configuration are not verifiable locally.

The intended requirement that future WordPress header/footer changes automatically appear on the calculator page is incompatible with a fully independent physical static directory unless a separate server-side integration preserves the WordPress shell. The safer architecture for that requirement is a WordPress-rendered page with React mounted in its content.

## 16. Global CSS and Font Architecture

### 16.1 Parent CSS

Astra supplies the base stylesheet and many minified/dynamic CSS assets under `wp-content/themes/astra/`, including frontend, menu animation, layout, responsive and compatibility files. Astra's dynamic CSS is generated from Customizer/settings and cannot be reconstructed completely from static PHP alone.

### 16.2 Child CSS

The child stylesheet is global and includes:

- Lufga font-face declarations.
- Body and link defaults.
- Header dropdown transition/visibility rules.
- Footer builder section layout overrides.
- Elementor page styling.
- Mobile media-query adjustments.
- CookieYes positioning.
- ROI tab positioning and appearance.

The child also imports the parent stylesheet and separately enqueues the child stylesheet, so loading order and duplicate parent CSS should be checked in live HTML before any future optimization.

### 16.3 Plugin/generated CSS

Elementor generated CSS is stored in uploads and is page/document-specific. Forminator stores generated form CSS in its upload area. Astra, Elementor, Forminator and other plugins may conditionally enqueue their own frontend assets. The exact asset list for `/calculators/` requires a live request or WordPress page metadata.

### 16.4 React/Tailwind conflict risks

The main foreseeable conflicts are:

- Global `body`, `a`, heading and form rules from Astra Child.
- Astra global colors and layout variables.
- Elementor's broad widget selectors and generated page CSS.
- Forminator styles and shared class names.
- Child JavaScript querying global IDs/classes that may also exist in the app.
- Fixed/sticky elements and z-index collisions with React modals.
- Font loading and typography inheritance.

The React app should remain content-scoped and must not assume that a global reset, root-level typography, or global z-index scale is safe. The exact isolation strategy belongs in the separate React audit and implementation stage.

## 17. Global JavaScript and Asset Loading

### 17.1 Child JavaScript

[custom_script.js](wp-content/themes/astra-child/custom_script.js) is globally enqueued in the footer and includes:

- UTM/referrer classification and first-party cookie persistence.
- Form field population for referral data.
- Scroll-based Astra desktop/mobile header class changes.
- Form field length limits.
- Elementor product/industry side-menu activation.
- Modal close behavior.
- Forminator/PDF interaction behavior.
- Timeline and page-specific UI behavior.

The script assumes WordPress/Astra DOM and may log errors if required elements are absent; some blocks are guarded while others are not. A normal page-mounted React app inherits this global script, while a static directory does not.

### 17.2 Head/footer scripts

Child `wp_head` callbacks add:

- Custom schema.
- Twitter/Yoast-related metadata.
- Google Tag Manager.
- CookieYes.
- Preload hints.
- Dynamic schema.

Child `wp_footer` callbacks add:

- About-page timeline script.
- ROI/Forminator modal markup and script.
- CRM widget.

### 17.3 Loading conditions

Some assets are broad/global; others are conditional:

| Asset/behavior | Condition |
|---|---|
| Parent and child CSS | Frontend theme loading; exact runtime order not verified. |
| `custom_script.js` | Globally enqueued. |
| Font Awesome | Globally enqueued. |
| `ajax-filter.js` | Broadly enqueued on `wp_enqueue_scripts`. |
| `blog-style.css` | `is_single()` or `is_page()`. |
| Timeline inline script | `is_page('about-us')`. |
| CRM widget | All normal pages except `psa-plant-maintenance`. |
| ROI tab/Forminator callback | All normal pages that execute `wp_footer()`. |
| CookieYes/GTM | All normal pages that execute `wp_head()`. |

## 18. Plugin and Third-Party Dependencies

Installed source directories are not proof of active status. The following inventory is verified as present locally:

| Plugin/source | Local role/evidence | Integration relevance |
|---|---|---|
| Elementor | Page builder source; version header `4.2.4` | May own page content, widgets and generated CSS. Active/page usage not verified. |
| Elementor Pro | Theme Builder, reusable templates, Pro widgets; version header `4.2.3` | May provide global templates or popups. Configuration not verified. |
| Forminator | Form shortcode and generated assets | Forminator form `11927` is invoked globally by child footer code. Form settings/submission destinations not verified. |
| Yoast SEO | SEO metadata/sitemap source, header `28.5` | Child filters Yoast robots/JSON-LD output. Live sitemap/canonical behavior not verified. |
| WP Mail SMTP | Email delivery plugin, header `4.9.0` | May deliver Forminator/WordPress mail. SMTP provider settings not verified. |
| Classic Editor | Editor compatibility | May affect page editing workflow, not frontend shell directly. Active state not verified. |
| All-in-One WP Migration | Backup/import source, header `7.111` | Migration tooling; no complete database dump was found. |
| All-in-One WP Security | Security/firewall source | Effective settings are database/runtime-dependent. |
| Simple History | Admin change logging | No direct calculator frontend role established. |
| Hostinger auto-updates MU plugin | Must-use source | Disables automatic core/theme/plugin updates and adds Hostinger proxy behavior. Runtime execution depends on this directory being the active document root. |
| Hostinger preview-domain MU plugin | Must-use source | Rewrites URLs/content for preview-domain scenarios; production behavior requires environment verification. |

No local cookie-consent or WhatsApp plugin directory was found. Consent and chat-related behavior is custom/external code in the child theme.

## 19. Hosting and Rewrite Rules

### 19.1 Local evidence

The root `.htaccess` contains standard WordPress rewrite rules and a LiteSpeed `SetEnv noabort 1` block. It does not contain a calculator-specific exclusion, redirect or static SPA fallback.

`.htaccess.bk` exists as a historical backup, but it is not evidence of the active server configuration.

The filesystem contains LiteSpeed markers and Hostinger MU plugins, but this does not prove the live server, document root, cache mode, CDN, PHP handler, or enabled Apache modules.

### 19.2 Not locally verifiable

- Hostinger document root and account/domain mapping.
- Apache versus LiteSpeed request processing details.
- hPanel redirects, cache rules, CDN configuration and purge state.
- File ownership, permissions and symlink policy.
- Response headers, CSP, CORS, MIME types and compression.
- Whether another `.htaccess` exists above or below this supplied root.
- Live canonical redirects and trailing-slash behavior.

### 19.3 Consequence for URL ownership

The normal WordPress route preserves the global website shell. A static directory changes URL ownership and bypasses WordPress. This must be treated as an architecture decision, not just a deployment detail.

## 20. React Integration Options Comparison

| Option | Maintainability | Global shell preservation | Elementor compatibility | Routing/auth | Rollback/risk | Assessment |
|---|---|---|---|---|---|---|
| A. Custom WordPress plugin + shortcode/asset loader | High if isolated and versioned | Strong; page still calls Astra header/footer | Works with normal page content and Elementor shortcode/HTML widget | React can use a basename under `/calculators/`; auth remains in React/Supabase | Good rollback by disabling plugin/removing page embed | Recommended. |
| B. Custom WordPress page template | Medium | Strong if template calls normal header/footer and footer | Less flexible for Elementor-authored content | Routing/asset loading must be handled in template | Clear but more theme-coupled | Viable when page must be tightly controlled. |
| C. Direct Astra Child modification | Low to medium | Strong | Can work, but couples calculator to site theme | Easy to accidentally load app globally or affect all pages | Higher theme regression risk | Not preferred for the application itself. |
| D. Physical static directory | High for standalone deployment, low for shared shell | None automatically | Bypasses Elementor and page content | Requires base path and server SPA fallback | Easy to deploy/remove, but changes URL ownership | Only suitable if the calculator is intentionally standalone. |
| E. External iframe | Low WordPress coupling | WordPress page shell can remain | Likely compatible with existing generic shortcode | React routing stays external; cross-frame behavior limited | Easy rollback, but weaker integration and UX | Current/possible transitional mechanism; exact current use unverified. |

## 21. Recommended Integration Architecture

Use a normal WordPress page at `/calculators/` and mount the React application inside its content region:

```mermaid
flowchart LR
    A[Browser /calculators/] --> B[WordPress rewrite]
    B --> C[Normal page template]
    C --> D[Astra header + navigation]
    C --> E[Calculator content mount]
    C --> F[Astra footer]
    F --> G[Child wp_footer callbacks]
    G --> H[ROI tab, CookieYes-compatible page lifecycle, Forminator/CRM assets]
    E --> I[React calculator]
    I --> J[React auth/dashboard/calculators/reports]
    J --> K[Existing Supabase backend]
```

The preferred mechanism is a small, isolated WordPress integration that registers a shortcode or page-specific asset loader and mounts React only on the calculator page. That keeps the WordPress page lifecycle intact while avoiding a duplicate React header/footer.

This report does not implement that mechanism or generate implementation code.

## 22. Required PHP Changes

No PHP change is authorized or made in this audit.

Based on the source findings, the eventual integration will need a controlled way to:

- Provide a React mount element inside WordPress content.
- Load the compiled React assets only for the calculator page.
- Preserve `get_header()`, `get_footer()`, `wp_head()` and `wp_footer()` execution.
- Avoid loading calculator assets on unrelated pages.
- Avoid duplicating the ROI tab, CookieYes, CRM widget or Astra layout.

Whether to use a plugin, shortcode, or custom page template should be confirmed after inspecting the live calculator page and the separate React source.

## 23. Expected React-Side Changes

Only the following questions can be derived from the WordPress audit; the React source still needs a separate audit:

- React must render inside a WordPress-owned content mount, not recreate global website chrome.
- The app must tolerate inherited Astra/child typography, link, form, CSS-variable and z-index rules.
- The app must not claim the `/calculators/` URL with an independent server shell if WordPress is expected to own the page.
- Asset loading and client-side routes must be compatible with the final WordPress integration method.
- React must not duplicate the ROI tab, consent preferences or CRM/WhatsApp-branded widget.

Still unknown from this WordPress audit: router type, basename, build tool/base path, asset naming, Supabase origins, authentication callbacks, password-reset route behavior, service worker/manifest use, and required browser security headers.

## 24. Integration Risks and Preventive Measures

The five biggest risks are:

1. **Database ambiguity:** The live page, Elementor data, menu assignments and active plugin state are not in the workspace. Verify them before changing the page.
2. **Shell bypass:** A physical static directory would bypass Astra/Astra Child global output, contrary to the requirement that future WordPress design changes flow through.
3. **CSS/JavaScript collisions:** Global Astra, Elementor, Forminator and child-theme selectors/scripts can affect React markup and modals.
4. **Duplicate global widgets:** Recreating the ROI tab, CookieYes or CRM widget in React could create duplicate UI, analytics and consent behavior.
5. **Routing and cache mismatch:** WordPress rewrites, Hostinger/LiteSpeed cache, client-side routes and asset base paths can disagree, especially on direct refresh of nested React routes.

Additional risks include external CookieYes/GTM/CRM availability, Forminator lead-capture expectations, Yoast canonical/sitemap state, and credentials/secrets in runtime configuration.

## 25. Live WordPress/Hostinger Verification Checklist

### WordPress dashboard

- [ ] Confirm active theme is Astra Child and record parent/theme versions.
- [ ] Locate the page with slug `calculators`; record ID, status, template, parent, permalink and page layout.
- [ ] Open the page in Classic/Block/Elementor editor and record the actual content/embed mechanism.
- [ ] Inspect Elementor Theme Builder for header/footer templates and display conditions.
- [ ] Inspect Elementor popups/reusable templates affecting all pages.
- [ ] Confirm Astra Header Builder rows, site identity, desktop/mobile menus, search, buttons and custom HTML.
- [ ] Confirm Astra Footer Builder rows, widgets, footer menu and copyright/legal content.
- [ ] Confirm registered menu locations and actual menu items.
- [ ] Confirm active plugins, especially Elementor Pro, Forminator, Yoast, security and any consent/chat integrations.
- [ ] Inspect Forminator form `11927`, submission destinations, validation, notifications and whether it is used by the calculator workflow.
- [ ] Inspect CookieYes dashboard, consent categories, cookie names, preference UI and domain configuration.
- [ ] Inspect GTM container configuration and whether calculator analytics must be included.
- [ ] Inspect the external CRM widget account/configuration and its page exclusions.
- [ ] Check page-specific CSS, scripts, SEO metadata and canonical output.
- [ ] Export relevant `wp_posts`, `wp_postmeta`, `wp_options` and menu data for a reproducible audit, with secrets removed.

### Hostinger/File Manager/server

- [ ] Confirm the actual document root for `absstem.com`.
- [ ] Confirm Apache/LiteSpeed handler and supported `.htaccess` directives.
- [ ] Inspect parent/child `.htaccess` files, hPanel redirects and CDN rules.
- [ ] Confirm cache layers and purge controls.
- [ ] Check PHP version/extensions and WordPress runtime version.
- [ ] Inspect response headers, CSP, CORS, MIME types, compression and security headers.
- [ ] Confirm file ownership/permissions and whether static directories are permitted.
- [ ] Test `/calculators/`, nested React routes, direct refresh, trailing slashes and query strings.
- [ ] Test normal pages to ensure header, navigation, footer, consent, CRM widget and ROI tab remain unchanged.
- [ ] Verify sitemap, robots and canonical behavior for the calculator URL.

## 26. Implementation Roadmap

This is a planning sequence only; no implementation was performed.

1. Inspect and document the live calculator page and database-backed Elementor/content state.
2. Audit the separate React repository for build, router, authentication and external-service requirements.
3. Choose the WordPress-rendered page integration, preferably a page-scoped plugin/shortcode or controlled page template.
4. Preserve Astra/Astra Child header, footer, `wp_head`, `wp_footer` and existing global widgets.
5. Scope React assets and styles to the calculator mount area.
6. Test authentication, password recovery, nested routes and form/CRM/consent interactions.
7. Validate normal site pages and WordPress admin behavior.
8. Deploy only after recording a rollback point and confirming Hostinger routing/cache behavior.

## 27. Files That Must Not Be Modified

During this audit, none were modified. Future work should avoid unnecessary changes to:

- `wp-admin/` and `wp-includes/` core files.
- `wp-content/themes/astra/` parent theme files.
- Existing Astra Child PHP/CSS/JS unless the chosen integration explicitly requires a reviewed, minimal change.
- Existing plugin source directories.
- Existing WordPress page/database content before rollback and live verification.
- `wp-config.php` and any file containing credentials.
- `.htaccess` until live routing and Hostinger behavior are confirmed.

The existing generic `[iframe]` shortcode, global ROI tab, Forminator footer markup, CookieYes/GTM loader and CRM widget should not be removed or duplicated merely to add React.

## 28. Final Conclusions and Open Questions

### Conclusions

1. The verified global ABSSTEM design is Astra plus Astra Child, rendered through the normal WordPress template lifecycle.
2. Header, navigation and footer are Astra Builder components whose exact settings live in the WordPress database/customizer.
3. The floating ROI Calculator tab is child-theme PHP/CSS emitted through `wp_footer`, not a React component and not the conventional Astra sidebar.
4. Forminator, CookieYes/GTM and the external CRM widget are additional WordPress-page dependencies.
5. Elementor is installed and clearly used somewhere, but its global template/page assignments are not verifiable from this filesystem.
6. No physical calculator build or calculator directory exists in this workspace.
7. The source tree does not prove the current `/calculators/` page implementation or active plugin list.
8. A WordPress-rendered page with React mounted only in the content area best satisfies the requirement that future global WordPress design changes flow through automatically.

### Open questions

- Is Astra Child the active theme in production?
- Does `/calculators/` currently exist as a WordPress page, and what exact content does it contain?
- Is the current app embedded through Elementor, `[iframe]`, raw HTML, or another method?
- Are Astra or Elementor Theme Builder templates responsible for any global shell sections?
- Which plugins are active and what are their database settings?
- Does the live calculator need CookieYes, GTM, Forminator or the CRM widget?
- What are the React router, build-base, authentication callback and password-reset requirements?
- What Hostinger/LiteSpeed/CDN rules and security headers govern the live site?

**Audit status:** Complete for the supplied filesystem. Live WordPress database, browser/runtime behavior and Hostinger configuration remain explicitly **NOT VERIFIED — REQUIRES LIVE WORDPRESS/HOSTINGER INSPECTION**.
