# Enyo 1: original framework review and first modernization pass

Based on the vendored main commit aea89f0 and Luna Motion PR #1. The source loader had local diagnostics; keep opt-in diagnostics through trusted launch flag `traceDependencies=true`. No Java routes or database settings changed.

## Findings and changes

| Area | Finding | Change |
| --- | --- | --- |
| Bootstrap | Query parameters select boot scripts, iframe parent access can throw, script-name matching misses cache-busting URLs. | Restrict executable boot settings to trusted script launch attributes; tolerate cross-origin embedding; safely escape resource attributes. |
| Dependency loader | Inline error attributes interpolate paths; HTTPS relative package detection and query suffix handling are incomplete; alias cycles can hang; parent package metadata is not restored. | Safe URL/attribute handling, capture resource errors, bounded alias expansion, HTTPS and suffix support, restored package metadata. |
| Animation | Old RAF handle doubles as a running flag; stopping inside onAnimate can reschedule; final value and zero duration can be inconsistent. | Separate frame handle and run generation, prefer standard RAF, stop/restart guards, explicit final frame. |
| Control | Native animations/observers have no lifecycle; unconditional id unregister can delete a newer registration. | animateNode, cancelNodeMotion, observeSize, unobserveSize, cleanup and identity guard. |
| CustomButton | Disabling or finishing a drag can leave depressed visual state. | Clear transient state; add native keyboard-friendly enyo.MotionButton with busy/disabled semantics. |
| Popup | Repeated render can attach duplicate transition listeners; child events can hide popup; no transition fallback; deferred opens can complete after closing. | Single listener pair, close timer based on computed duration, cancel deferred callbacks; guard afterOpen and popup counters. |
| Dispatcher | Popup closing out of order releases another popup's capture. | Optional target-specific release, preserving legacy stack behavior. |
| SlidingPane | Uses viewport width even when nested; empty view can throw. | Use actual control width with fallback and null guard. |
| App | TV focus skipped submit buttons; busy status could remain; header/dialog used generic controls. | Native MotionButton, focus filtering, idle reset, core dialog animation. |

## Source / bundle policy

The eight touched source modules are copied as readable sections into their matching existing markers in `framework/build/enyo-build.js`, not a whole-bundle re-minification. This preserves untouched vendor code and makes the diff inspectable. `tests/ui/vendor-contract.cjs` checks exact section parity and syntax. Future changes to these source sections must update the bundle too. The stock vendor build process and every other source module have not been comprehensively audited.

## Verification

Run the browser fixture twice: `ENYO_MODE=source node tests/ui/browser-motion.cjs` and `ENYO_MODE=build node tests/ui/browser-motion.cjs` (PowerShell: set `$env:ENYO_MODE` first). CI tests both real boot paths and the patched primitives in Chromium; mock HTTP fixtures are not real GlassFish/SQL Server. No full original Enyo test suite, legacy Palm hardware, other browsers or real JSF lifecycle validation is implied.

## Further work

Native scroll strategy and legacy gesture arbitration, full keyboard/pointer accessibility of original non-native controls, all Popup edge cases, adaptive nested SlidingPane gestures, and systematic theme assets are follow-up audit areas. Avoid replacing custom scrollers with CSS overflow in existing virtual lists without measuring their event and offset contracts.


## Second pass: scrolling, disclosure and keyboard controls

- Standard request/cancelAnimationFrame pair in dom/util; ScrollStrategy defaults to elapsed-time integration (legacy fixedTime remains opt-in), caps long stalls, and does not reschedule after an event handler stops it.
- NativeScroller is an opt-in Enyo Control with real DOM overflow, smooth programmatic scrolling, passive scroll events and automatic listener cleanup. It is now the main content control of BruShell. Existing JSF markup still uses native DOM scrolling; virtual list scrollers are not silently replaced.
- BasicDrawer transitions begin at their current visual height and cancel prior animations; a rapid reversal does not jump to the previous target. The original Drawer caption uses MotionButton with expanded/controls semantics.
- ToggleButton exposes switch semantics, keyboard activation, disabled state and emits changes only for real state changes.
- Footer scroll position and accessible return-to-top control are common to JSP and JSF.
- Additional browser fixtures exercise native scrolling, interrupted drawer motion, switch state and stopping legacy scroll simulation from its callback.

## Review follow-up
Fixed modal exit decision/legacy WAAPI fallback, independent pointer presses, slow navigation recovery, panel-based mobile Auto rules, explicit overflow, reduced-motion pulse, dependency ordering, and staged vendor restoration with WAR metadata exclusions. Popup transition completion remains scoped to transition mode and ignores early/descendant events; it must not unconditionally change visibility in manual mode.

## Third pass: original progress and selection controls

Range math, endpoint snapping, empty ranges, progress re-targeting and accessible progress/slider states; keyboard input for sliders, cancel button semantics, and lockBar reset for ProgressSlider. ListSelector and popup selection state: handle empty/replaced lists, zero/empty-string options, avoid mutating caller data and guard empty selected rows. Browser regression covers range math, slider input and replaced/empty selectors. This is a targeted pass, not an exhaustive audit.

## Fourth pass: original button controls, themes and containers

Checkbox and radio keyboard semantics, checked/disabled attributes, explicit zero radio values and roving radio focus; spinner start/stop persistence, toolbar deferred callback cleanup, Carousel visibility/zero-origin handling, VirtualList hidden resize guard, SlidingView transform and form gesture guards. Shared vendor CSS for interaction and reduced motion without replacing Heritage/Onyx assets. Browser regression covers checkbox/radio input and spinner state. Broader gesture and virtual-list performance benchmarking remain outside the scope of these focused fixes.

## Review follow-up II
The vendor recovery command now exports the patched HEAD tree, not the unmodified upstream revision. CI checks the recovery in a disposable worktree. Drawer keeps the destination state in domStyles during motion so rerendering is safe. Re-entrant Animator.play explicitly gives the newest call precedence and returns the active animation; destroying an animator cannot start a new one via onStop. Dialog exit does not retain a transparent fill state.

## Fifth pass: keyboard popup selection and legacy gestures
Exact typed selection wins over legacy coercion; empty strings and numeric zero remain distinct. Keyboard-opened selectors focus their popup, support arrows/Home/End/Enter/Space, skip disabled entries, and return focus on close. MenuItem ignores disabled activation and missing icons. Gesture guards unmatched mouseup and non-primary clicks, cancels stale tracking on pointer cancellation or window loss, preserves keyboard clicks and does not synthesize a legacy Back event over a native dialog. MotionButton preserves native mousedown/click semantics. TV spatial navigation respects consumed keyboard events. Tests cover typed selection, keyboard popup selection and unmatched mouseup.

## Lifecycle regression from popup keyboard tests
The new rapid open/select/destroy fixture exposed deferred legacy BasicScroller startup after its ScrollStrategy had been destroyed. Track and cancel the deferred timer during teardown/destruction, guard direct start calls on destroyed components, and preserve the standard transform alongside the vendor-prefixed transform. Added a rapid scroller destruction regression and full browser error stacks.
