import React, { forwardRef } from 'react';
import type { BUISheetRef } from '~/shared/ui/BUI/BUISheet';
import { InfoSheet } from './InfoSheet';

export const SwapInfoSheet = forwardRef<BUISheetRef, { busy?: boolean }>(function SwapInfoSheet(
  { busy = false },
  ref,
) {
  return <InfoSheet ref={ref} topic="swap" busy={busy} />;
});
