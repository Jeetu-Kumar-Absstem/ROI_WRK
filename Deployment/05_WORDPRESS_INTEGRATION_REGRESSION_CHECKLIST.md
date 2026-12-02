# WordPress Integration Regression Checklist

All items are `NOT TESTED` in the real WordPress/Elementor environment unless evidence is added by the next stage.

- [ ] NOT TESTED — Calculator page loads inside the WordPress page.
- [ ] NOT TESTED — Astra header and navigation remain visible.
- [ ] NOT TESTED — Astra footer remains visible.
- [ ] NOT TESTED — Existing Elementor layout remains unchanged.
- [ ] NOT TESTED — Fonts and typography remain correct.
- [ ] NOT TESTED — Calculator tabs work.
- [ ] NOT TESTED — All existing calculation flows work.
- [ ] NOT TESTED — Login works.
- [ ] NOT TESTED — Signup works.
- [ ] NOT TESTED — Email verification works.
- [ ] NOT TESTED — Password recovery works.
- [ ] NOT TESTED — Supabase database operations work.
- [ ] NOT TESTED — PDF generation works.
- [ ] NOT TESTED — PDF downloads work.
- [ ] NOT TESTED — Correct letterhead appears.
- [ ] NOT TESTED — Email/report submission works.
- [ ] NOT TESTED — No duplicate ROI button.
- [ ] NOT TESTED — Cookie preference UI remains intact.
- [ ] NOT TESTED — CRM/WhatsApp widgets remain intact.
- [ ] NOT TESTED — Modals and dropdowns appear above the correct elements.
- [ ] NOT TESTED — Desktop, tablet, and mobile layouts work.
- [ ] NOT TESTED — Normal WordPress pages remain unaffected.
- [ ] NOT TESTED — No broken network requests.
- [ ] NOT TESTED — No unexpected JavaScript console errors.
- [ ] NOT TESTED — Direct refresh and authentication callback behavior work.

## Local automated evidence

- TypeScript/build: PASSED (`npm run build`).
- ESLint: PASSED (`npm run lint`).
- WordPress, live Supabase, email, and browser regression: NOT TESTED.
