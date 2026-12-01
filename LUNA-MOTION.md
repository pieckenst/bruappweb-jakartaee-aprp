# Luna Motion / Adaptive Enyo refinement

This layer extends the original Enyo 1 controls without replacing Spring MVC, Hibernate or JSF.
It follows HP phone Quick Launch and webOS card motion, with tactile Smartisan-style controls.

- Floating rounded mobile navigation; safe-area spacing and animated selected icon.
- Responsive card/table selection based on actual available panel width (ResizeObserver), not viewport width alone. Explicit table mode retains horizontal scrolling.
- TV mode uses a wider work area and stacks forms when required. ID, monetary cells, action labels and column headings remain intact.
- Shared control feedback; FLIP-style positional animation for layout and table/card changes; new record appearance; modal entry/exit; busy indication.
- Progressive cross-document View Transitions, with a slow-navigation Enyo loading component. No fetch-based page swapping or artificial navigation delay: JSP and Faces lifecycle remains unchanged.
- Reduced-motion support. Existing localStorage preferences are retained.

## Fresh checkout

The original main tree does not contain `src/main/webapp/enyo`. If that directory is missing, restore the pinned Enyo 1 tree before Maven packaging:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\restore-enyo.ps1
```

The revision is from the existing project vendor tree. Existing Enyo installations are left untouched. Enyo is Apache 2.0; retain its license when redistributing. No new runtime package or CDN is introduced.

## Verification checklist

Run Clean and Build in NetBeans, deploy to GlassFish, and open all four screens. Test browser zoom (67%, 100%, 125%), 360–430 px phones, landscape tablet, 1366x768, 1920x1080 and 4K. In lab8 verify that ID, salary, action heading and Delete never split into letters; explicitly select Table at narrow widths and verify scrolling stays inside the panel. Switch Auto/TV and Cards/Table repeatedly; verify record values, focus, form input, theme, back/forward and all JSF Ajax actions survive. Check slow network navigation, modified clicks and reduced motion. Test CRUD with the actual SQL Server.

References: https://www.palminfocenter.com/news/10150/hp-touchpad-review/ and https://developer.chrome.com/docs/web-platform/view-transitions/cross-document.

The extension is separate from the vendor source so the old Enyo build can still be restored without patching generated framework internals. No live GlassFish validation is implied by this commit.

## Browser smoke test

With Node.js, the restored vendor tree, and Playwright installed (test-only), run `node tests/ui/browser-motion.cjs`. Use `npm install --no-save --no-package-lock playwright` and `npx playwright install chromium` if needed. The test uses actual Enyo 1 and mock HTTP responses; it does not start GlassFish or SQL Server.

## Vendored framework update

The main branch now includes Enyo (aea89f0); the restore script is only for older checkouts. See [ENYO-CORE-AUDIT.md](ENYO-CORE-AUDIT.md) for original source fixes and the two-mode test policy.
