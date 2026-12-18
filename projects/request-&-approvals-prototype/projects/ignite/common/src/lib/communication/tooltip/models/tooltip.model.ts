/** Tooltip placement relative to the trigger. Points straight from the given side. */
export type IgntTooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

/**
 * How the tooltip is triggered.
 *
 * - `hover`: default. Opens on `mouseenter`/`focusin`, closes on `mouseleave`/`focusout`/`Escape`/outside-click.
 * - `manual`: no host listeners. The consumer fully controls visibility through the directive's public
 *   `open()` / `close()` / `toggle()` methods (use a template reference with `#ref="igntTooltip"`).
 * - `hover-focus-click`: same as `hover` plus a host `click` listener. A pointer click goes by the state its
 *   press found (closed opens, open closes), so a tap whose `mouseenter` opens the tooltip leaves it open; a keyboard
 *   click toggles. Useful on touch devices where hover is not available; preserves outside-click and Escape auto-close.
 */
export type IgntTooltipTrigger = 'hover' | 'manual' | 'hover-focus-click';

/**
 * What the tooltip text is to its trigger.
 *
 * - `description`: default. Extra information about the trigger, exposed as its `aria-describedby`.
 * - `label`: the trigger's own accessible name shown visually, such as the name of an icon-only button. The trigger
 *   already carries that name, so the tooltip is not exposed again, and it opens for a mouse hover or keyboard focus
 *   only: on touch it would repeat what the user just tapped.
 */
export type IgntTooltipType = 'description' | 'label';
