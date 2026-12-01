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
The UI CI uses Chromium and a local HTTP fixture. It does not validate live GlassFish, SQL Server, actual TV remotes, physical high-refresh panels, Safari/Firefox or pixel-level appearance on real devices. Original Android artwork is not copied. The early ColorOS code available in the research is incomplete; the project implements the researched mechanisms, not a purported exact OS clone.
