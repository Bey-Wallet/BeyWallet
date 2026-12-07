import { ActionTile } from '~/shared/ui/ActionTile';
import React, { useRef, useCallback } from 'react';
import { XStack } from 'tamagui';
import { ArrowDown, Scan, Send } from '~/shared/icons';
import { useRouter } from 'expo-router';
import ActionSelectorSheet, { ActionSelectorSheetRef } from '~/shared/ui/ActionSelectorSheet';
import { appSpacing } from '~/shared/theme/appearance';

export default React.memo(function ActionButtons() {
  const router = useRouter();
  const actionSheetRef = useRef<ActionSelectorSheetRef>(null);

  const handleScan = useCallback(() => {
    router.push({
      pathname: '/(modals)/scanner',
      params: { returnTo: '/receive' },
    });
  }, [router]);

  const handleReceive = useCallback(() => {
    actionSheetRef.current?.present('receive');
  }, []);

  const handleSend = useCallback(() => {
    actionSheetRef.current?.present('send');
  }, []);
  // const handleTransfer = useCallback(() => {
  //   router.push('/(modals)/swap');
  // }, [router]);

  return (
    <>
      <XStack gap={appSpacing.compact} items="stretch" width="100%">
        <ActionTile
          label="Scan"
          accessibilityLabel="Scan QR code"
          icon={Scan}
          onPress={handleScan}
        />
        {/* <ActionTile label="Transfer" icon={ArrowRightLeft} onPress={handleTransfer} /> */}
        <ActionTile label="Receive" icon={ArrowDown} onPress={handleReceive} />
        <ActionTile label="Send" icon={Send} iconWeight="fill" onPress={handleSend} />
      </XStack>

      <ActionSelectorSheet ref={actionSheetRef} />
    </>
  );
});
