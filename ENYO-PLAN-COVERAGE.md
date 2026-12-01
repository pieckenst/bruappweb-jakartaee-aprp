# Research-to-implementation coverage
This tracks the archived 2026-12-01/02 research plan (not a claim of full visual equivalence to webOS, Smartisan OS or ColorOS).

| Original plan item | Implementation | Evidence / remaining limitation |
|---|---|---|
| FlexLayout / SlidingPane | original source and bundle geometry fixes | vendor parity, wide/narrow regression |
| Carousel | velocity/displacement snap decision on original BasicCarousel | cache retained; physical touch tuning still needed |
| Gesture / PressFeedback | per-pointer pulse, delayed row highlight, cancellation | same-node and concurrent-pointer tests |
| ToggleButton | continuous drag with original change event | legacy and new switch tested |
| Popup / ContextualPopup / FloatingPanel | monotonic open stack, visual viewport placement, original modal lifecycle | stack and keyboard menu tests |
| Toaster | reversible Animator-driven motion, single open event | live showcase; additional exact edge cases need physical validation |
| Toolbar / Pane / PageStack | staged title/back/commands; original Pane transition and history; page-stack choreography | interruption/normal-motion tests |
| ProgressButton / ProgressText | split-color text; real request phases in BRU | indeterminate unless actual percent supplied |
| VirtualList / SectionList | original range selection; variable-height virtualization, grouped real Lab7 data | 5000-row bounded DOM test |
| DatePicker / TimePicker / WheelPicker | fractional inertia, grouped transactional wheels, leap years/minutes | date/time commit/cancel tests |
| Spinner / graphics | original Onyx HiDPI + Heritage sprite correction; all 197 PNGs indexed | CSS missing-reference + parity checks; not pixel-level equivalence |
| CommandMenu / SwipeItem / QuickIndex | reusable kinds, real row menu actions and section navigation | server path preserved |
| Toast | bounded notification queue, timing, focus/hover pause, action | BRU integration and tests |
| QuickLaunch | real links, mobile dock/desktop sidebar, optional local selection | actual lab navigation |
| Animated search | existing native form enhancement, original SearchInput icon transition | JSF input retained |
| SpatialNavigation | geometry scoring, modal scoping, editable widget ownership | browser tests; no physical remote |
| Heritage/Onyx enhanced tokens | common surfaces, elevation, accent, semantic/density/motion, independent graphite | visual refinement still possible |
| Showcase | original + extended controls, normal-motion/DPR/resize matrix | test fixtures, not full original SDK catalog |

## Validation boundaries
The UI CI uses Chromium and a local HTTP fixture. It does not validate live GlassFish, SQL Server, actual TV remotes, physical high-refresh panels or pixel-level appearance on real devices. Fifth-iteration Firefox/WebKit subsets are not full Safari device validation. Original Android artwork is not copied. The early ColorOS code available in the research is incomplete; the project implements the researched mechanisms, not a purported exact OS clone.

## Fourth-iteration additions and explicit gaps

| Research requirement | Actual implementation / scope |
|---|---|
| Eight independent token groups | materials.css extends surface/elevation/accent/semantic/typography/density/motion/shape; scale, texture, rendering policy and TV density settings |
| Native control states | shared state observer and press policy, original RadioGroup animated indicator, native input/button/list styling; vector checkbox state; remaining SDK vector states are open |
| Staged ColorOS command changes | replaceCommands: old set exits, new set is installed and enters with stagger; cancellable |
| Contextual activator, panel header, pullout | real kinds in composition.js, Pullout subclasses Toaster |
| Application/View menus, ActionBar, QuickSettings | actual BRU commands / settings; search targets existing routes and inputs |
| Dashboard/WorkspaceOverview | real home page and app menu; actual server facts and native links |
| NotificationBar / history | persistent footer control and bounded current-tab notification history; no fabricated messages |
| Modern adaptive panels | explicit modes and container breakpoints, opt-in Flexbox, original SlidingPane resize handling; forms kept alive |
| Bulk selection and delete | actual Lab7 HTTP mutations, confirmed row collapse, partial-failure handling and fixture test |
| Full showcase programme | 10 searchable sections with expanded original controls, independent material settings and lifecycle tests; not every SDK kind |
| Reference visual evidence | computed CSS geometry and CI screenshot matrix; reference images are not an automated pixel oracle |
| Original assets | previous 197 PNG inventory, source/build parity and CSS URLs retained; additional pixel-level state audit still needed |
| Calendar representation | transactional wheels and calendar grid implemented; confirm/cancel and keyboard verified |
| Physical input and cross-browser | Chromium plus Firefox/WebKit source/build compatibility subsets passed; real hardware outstanding |

## Fifth iteration — verified calendar, rendering and visual evidence

- 2317cac: standalone LunaCalendar and explicit calendar mode on DatePicker; date-only selection preserves time, cancellation preserves the value, hidden fields retain the wheel path. Gregorian leap/range arithmetic, month/year jump, locale and keyboard navigation. [WAI-ARIA date picker reference](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/).
- f51ee71: 18 native rendering recipes, independent simultaneous state flags, expanded vector slider/search/cancel/grab/chevron/spinner rendering; native raster layer removed only in enhanced/vector modes. ea5c4de refines native fields and segment dimensions, checked by computed geometry.
- a84cfa9: decoded RGBA equality, alpha bounds, hashes, contact sheets of 197 PNGs, six state-strip comparisons. 2de2479: visually confirmed reversal of both Onyx HiDPI checkbox state pairs, fixed all four CSS offsets in source and shipped bundle without editing PNGs. RadioButton similarity anomalies inspected without speculative remapping. Heritage spinner frames exported.
- Visual inspection exposed incorrect active lab and ActionBar commands, and cramped mobile search. Navigation initialization, theme/layout state and responsive search corrected; current Lab7 screenshot inspected and correct active route/commands confirmed.
- fb6916d: additional functional SDK samples for Group, Divider, RoundedInput, RoundedSearchInput, ToolInput, TabGroup, RadioToolButtonGroup, ToolButtonGroup, PrevNextBanner, ProgressSlider, IntegerPicker, Spinner, SpinnerLarge. Firefox and WebKit jobs test source/build startup, checkbox, contextual menu, calendar keyboard selection and phone layout.

All three jobs passed at `ea5c4de` in [CI 46766202590](https://github.com/pieckenst/bruappweb-jakartaee-aprp/actions/runs/46766202590). Earlier calendar failures were ambiguous option locators, corrected by scoping the wheel. [Visual archive](https://github.com/pieckenst/bruappweb-jakartaee-aprp/actions/runs/46766202590/artifacts/15548997856): 48 lab/home captures, 20 catalogue captures, 10 artwork sheets, pixel audit and two geometry reports. [Firefox](https://github.com/pieckenst/bruappweb-jakartaee-aprp/actions/runs/46766202590/artifacts/15548359078), [WebKit](https://github.com/pieckenst/bruappweb-jakartaee-aprp/actions/runs/46766202590/artifacts/15550506153), [asset inventory](https://github.com/pieckenst/bruappweb-jakartaee-aprp/actions/runs/46766202590/artifacts/15550493406). Visual archive retention 30 days. App screenshots use actual application JS with HTTP fixtures, not a deployed Java/SQL stack.

Remaining: exhaustive SDK catalogue and vector state recipes, visual comparison to every reference, native Heritage/Onyx fidelity across every control, physical high-refresh and remote testing, real GlassFish/SQL deployment. Engine compatibility subsets are not full Safari device validation. Decoded source/build equality is not equivalence to every reference OS. This section supersedes earlier open calendar, pixel-audit and browser-engine items.

## Sixth iteration: optical and semantic polish

Source basis: Open webOS [SystemUI](https://github.com/openwebos/luna-systemui), [Just Type](https://github.com/openwebos/luna-applauncher), [Lunacy architecture](https://github.com/webOSArchive/Lunacy/blob/main/Docs/architecture.md), stock Heritage/Onyx IconButton styles. The original sprite paths and rendering modes are unchanged. New original SVG paths are application-command symbols, not imported proprietary artwork. Smartisan/early ColorOS are stylistic references rather than licensed asset sources.

- Surface-scoped icon and secondary foregrounds for graphite/glass, stronger optical stroke, decorative SVG accessibility, explicit command symbols and separate wrapping captions in menus and action bars.
- Prelude-if-installed / Segoe UI / Roboto / Arial fallback, natural heading wrapping, flexible cards and darker selected navigation. No bundled proprietary font.
- Browser catalogue adds semantic glyph coverage and checks the graphite foreground token. CI and real screenshots must still verify visual contrast across all actual states, gradients, densities, and engines. Full SDK coverage, pixel matching to reference applications, physical input and real server deployment remain open.

Additional source-level comparison: [SystemUI dashboard.css](https://github.com/openwebos/luna-systemui/blob/master/stylesheets/dashboard.css) uses independent icon/text containers and active states; [notifications.css](https://github.com/openwebos/luna-systemui/blob/master/stylesheets/notifications.css) uses white Prelude text and severity-specific imagery; [Just Type style.css](https://github.com/openwebos/luna-applauncher/blob/master/stylesheets/style.css) distinguishes 32px actions, 48px list symbols and 64px launch icons, dark raised surfaces and light inset search. Implemented the role hierarchy with new application emblems, semantic toast symbols, local foregrounds and a narrower mobile menu; deliberately adapted geometry to responsive layouts rather than copying fixed legacy widths or proprietary assets. Added computed token contrast checks for light/dark × default/graphite/glass; this is not a screenshot-based contrast audit.

## Seventh iteration: review remediation and source-led search

- Re-audited CodeRabbit and Cubic findings, with source/build fixes, transactional lists, pointer activation, focus scoping, layout style ownership, motion-off and accessibility corrections. Green pre-review CI is not evidence that these new patches pass.
- Browser tests now report console errors and HTTP failures; the resulting locale/config 404s were traced to optional language probes and missing application metadata. A checked vendor resource index preserves the original language/region fallback without requesting nonexistent files. Two source-only locale JSON resources were restored to build.
- Search result hierarchy now uses separate semantic glyph and text regions, severity-specific history symbols, surface-aware focus/pressed colors and scaled TV dimensions. This is derived from the [webOS Just Type styles](https://github.com/openwebos/luna-applauncher/blob/master/stylesheets/style.css) and [SystemUI notification styles](https://github.com/openwebos/luna-systemui/blob/master/stylesheets/notifications.css), not imported raster art.
- Additional Smartisan reference inspection: [SmartisanMusic scrollbar](https://github.com/Mangi-11/SmartisanMusic-Revived/blob/main/app/src/main/java/com/smartisan/music/ui/components/SmartisanScrollbar.kt) measures the proportional thumb without intercepting list gestures; [drawable painter](https://github.com/Mangi-11/SmartisanMusic-Revived/blob/main/app/src/main/java/com/smartisan/music/ui/components/SmartisanDrawablePainter.kt) preserves independent enabled, pressed, selected, focused, checked and activated states; [Weather search elastic scroll](https://github.com/Mangi-11/SmartisanWeather-Revived/blob/main/app/src/main/kotlin/com/smartisan/weather/ui/search/SearchElasticScroll.kt) uses cancellable 250ms rebound, asymmetric bounds and the inverse curve when re-grabbed. These are revived implementations, not verified original firmware. Native scrolling and independent state flags remain intentional. Early ColorOS remains a visual reference; no original ColorOS code import has been verified.
