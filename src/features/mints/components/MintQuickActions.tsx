import React from 'react';
import { ArrowRightLeft, RefreshCw } from '~/shared/icons';
import { XStack } from 'tamagui';
import { appSpacing } from '~/shared/theme/appearance';
import { ActionTile } from '~/shared/ui/ActionTile';

export function MintQuickActions({
  onTransfer,
  transferDisabled = false,
  onRestore,
  restoreDisabled = false,
  restoring = false,
}: {
  onTransfer?: () => void;
  transferDisabled?: boolean;
  onRestore?: () => void;
  restoreDisabled?: boolean;
  restoring?: boolean;
}) {
  if (!onTransfer && !onRestore) return null;
  return (
    <XStack gap={appSpacing.compact}>
      {onTransfer && (
        <ActionTile
          label="Transfer"
          accessibilityLabel="Transfer funds"
          icon={ArrowRightLeft}
          onPress={onTransfer}
          disabled={transferDisabled}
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
