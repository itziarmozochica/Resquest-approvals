import { InjectionToken, type Signal } from '@angular/core';

import type { IgntIconName, IgntIconVariant } from '@ignite/icon';

/**
 * Identifies a segment: the `value` of the segment that is selected.
 */
export type IgntSegmentValue = number | string;

/**
 * Physical size of the control, the same scale as the Button `size`: `small` is as tall as a small Button.
 */
export type IgntSegmentedControlSize = 'large' | 'small';

/**
 * Configuration for the icon shown before the segment label.
 */
export interface IgntSegmentIcon {
  name: IgntIconName;
  variant: IgntIconVariant;
}

/**
 * What a segment reads from its segmented control.
 */
export interface IgntSegmentedControlContext {
  /** Whether segments with an icon show only the icon, keeping their label as the accessible name. */
  readonly areLabelsHidden: Signal<boolean>;
  readonly isCollapsible: Signal<boolean>;
  /** Whether the control paints the selected look with its gliding indicator, so the selected segment stays see-through. */
  readonly isIndicatorShown: Signal<boolean>;
  readonly overflowedValues: Signal<readonly IgntSegmentValue[]>;
  /** Value of the segment that is selected, if any. */
  readonly selectedValue: Signal<IgntSegmentValue | undefined>;
  /** Size of the control, which each segment takes. */
  readonly size: Signal<IgntSegmentedControlSize>;
  /** Value of the one segment that takes part in the Tab sequence. */
  readonly tabbableValue: Signal<IgntSegmentValue | undefined>;
  /** Selects the segment with this value. */
  readonly select: (value: IgntSegmentValue) => void;
}

export interface SegmentOverflowLayout {
  availableWidth: number;
  gap: number;
  moreWidth: number;
  selectedIndex: number;
  widths: readonly number[];
}

export interface SegmentMenuOption {
  icon: IgntSegmentIcon | undefined;
  isDisabled: boolean;
  key: string;
  label: string;
  value: IgntSegmentValue;
}

export const layoutTransparentDisplays: readonly string[] = ['contents', 'inline'];

export const IGNT_SEGMENTED_CONTROL_CONTEXT = new InjectionToken<IgntSegmentedControlContext>('IGNT_SEGMENTED_CONTROL_CONTEXT');
