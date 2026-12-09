import React from 'react';
import { ArrowRightLeft, RefreshCw } from '~/shared/icons';
import { XStack } from 'tamagui';
import { appSpacing } from '~/shared/theme/appearance';
import { ActionTile } from '~/shared/ui/ActionTile';

export function MintQuickActions({
  onSwap,
  swapDisabled = false,
  onRestore,
  restoreDisabled = false,
  restoring = false,
}: {
  onSwap?: () => void;
  swapDisabled?: boolean;
  onRestore?: () => void;
  restoreDisabled?: boolean;
  restoring?: boolean;
}) {
  if (!onSwap && !onRestore) return null;
  return (
    <XStack gap={appSpacing.compact}>
      {onSwap && (
        <ActionTile
          label="Swap"
          accessibilityLabel="Swap funds"
          icon={ArrowRightLeft}
          onPress={onSwap}
          disabled={swapDisabled}
        />
      )}
      {onRestore && (
        <ActionTile
          label={restoring ? 'Restoring…' : 'Restore'}
          accessibilityLabel="Restore funds"
          icon={RefreshCw}
          onPress={onRestore}
          disabled={restoreDisabled || restoring}
        />
      )}
    </XStack>
  );
}
