# Unified Enyo design and interaction layer

Second generation following merged Luna Motion PR #1. Heritage and Onyx stay the two base themes; graphite, glass, inset and raised surfaces are independent of them. Original CSS shapes only: no redistributed Android images, decompiled source or proprietary fonts.

## Implementation
- `enyo/extensions/luna` is an explicitly loaded Enyo 1 package (directory dependency with depends.js, not Enyo 2 package.js) shared by source and shipped-bundle boot. Existing vendor core names and public contracts are not replaced.
- LunaMotion: cancellation-safe time-based timeline, spring sampling, reversible bounded resistance, interpolation between raster frame indices, distance-based duration, stagger, gesture axis and WAAPI cancellation.
- LunaSurface, LunaSwitch (keyboard and pointer), LunaProgressText, LunaSpinner (classic/arc/orbit/cycle), LunaFloatingPanel, LunaCommandMenu, LunaWheelPicker, LunaSwipeItem, LunaQuickIndex, LunaPageStack and LunaFrameSequence. Reusable BoundControl tears down listeners on rerender; menu close sessions avoid stale close events; swipe overscroll uses reversible resistance. Native semantic nodes and explicit command activation; swiping does not delete data.
- Application adapter uses shared motion tokens, graphite phone dock, toast and navigation feedback, segmented dialog buttons and natural TV wrapping. JSP, Faces partial updates, SQL and Java logic unchanged.
- `showcase.html` is a live Enyo bench linked from the home page: theme, container width, keyboard, menu, wheel, progress, swipe, stack, quick index and frame playback. The real navigation loader uses LunaSpinner.
- `node tests/ui/luna-contract.cjs` and `ENYO_MODE=source node tests/ui/browser-luna.cjs` / `ENYO_MODE=build node tests/ui/browser-luna.cjs` run in CI with existing regressions.

## Research and implementation decisions
- [Lunacy](https://github.com/webOSArchive/Lunacy): high refresh and layout compatibility. Patch 0006 intentionally collapses percent-height children to reproduce historical TouchPad behavior; not copied globally. Patch 0010 motivates batched SlidingPane relayout; view cache is keyed by identity, width/flex styles are flushed together before descendant resize, and generated zero flex extents are cleared when returning to natural sizing. This is a targeted Enyo 1 repair, not a global modern-flex migration.
- [HP SDK Redux](https://github.com/webOSArchive/webOS-SDK-Redux): Photos panel headers and Browser/Maps contextual surfaces; independent surface types rather than OS-specific themes.
- [Mochi](https://github.com/enyojs/mochi): ContextualPopupDecorator activator tracking and ProgressText double-label clipping. Independent Enyo 1 implementation; not an Enyo 2 dependency.
- [Smartisan UI Kit](https://github.com/lemonteaau/smartisan-ui-skill): press/release timing, tactile states, segmented controls.
- [Smartisan Weather Revived](https://github.com/Mangi-11/SmartisanWeather-Revived): continuous resistance and interruptible rebound concept. [Clock](https://github.com/Mangi-11/SmartisanClock-Revived) and [Music](https://github.com/Mangi-11/SmartisanMusic-Revived) motivate elapsed-time frame sampling and pointer handling. No Kotlin code copied.
- [OppoFramework](https://github.com/dstmath/OppoFramework): Android 8.1 ColorBottomMenuAnimator (200 ms, 60 ms staggering), slide/delete easing and loading variations. Early [ColorOS PatchROM](https://github.com/wangtongli/ColorOS_PATCHROM_NIbiru_H1) resource naming informs position-aware segmented surfaces; not a verified complete early framework implementation.

## Limits and remaining work
This is an incremental implementation, not a finished replacement of all Enyo controls. Native scroll snap supplies wheel inertia; custom velocity physics, drag cancellation across nested legacy scrollers, virtual-list integration, contextual menus on actual CRUD rows, richer original raster assets, dedicated date/time pickers and full HiDPI artwork are still follow-ups. FlexLayout and SlidingPane source sections are synchronized with the existing shipped bundle and included in parity checks. A full core rewrite is not implied. Validate actual GlassFish/JSF/SQL and other browsers separately.
