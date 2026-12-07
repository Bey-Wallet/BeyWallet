import { AppPressable } from '~/shared/ui/AppPressable';
import React, { useRef, useCallback } from 'react';
import { Text, XStack, YStack } from 'tamagui';
import { ArrowDown, Scan, Send, type AppIconProps } from '~/shared/icons';
import { useRouter } from 'expo-router';
import ActionSelectorSheet, { ActionSelectorSheetRef } from '~/shared/ui/ActionSelectorSheet';
import { appDimensions, appIconSizes, appSpacing, appTypography } from '~/shared/theme/appearance';
import { hapticService } from '~/services/platform/hapticService';

function HomeAction({
  label,
  accessibilityLabel = label,
  icon: Icon,
  iconWeight = 'bold',
  onPress,
}: {
  label: string;
  accessibilityLabel?: string;
  icon: React.ComponentType<AppIconProps>;
  iconWeight?: AppIconProps['weight'];
  onPress: () => void;
}) {
  return (
    <AppPressable
      flex={1}
      minWidth={appDimensions.touchTarget}
      minHeight={appDimensions.bar}
      paddingHorizontal={appSpacing.small}
      paddingVertical={appSpacing.compact}
      rounded="$6"
      backgroundColor="$gray2"
      hoverStyle={{ backgroundColor: '$gray3' }}
      pressStyle={{ backgroundColor: '$gray3' }}
      items="center"
      justify="center"
      gap={appSpacing.small}
      accessibilityLabel={accessibilityLabel}
      onPress={() => {
        hapticService.selection();
        onPress();
      }}
    >
      <YStack height={appIconSizes.navigation} justify="center" aria-hidden>
        <Icon size={appIconSizes.navigation} color="$color" strokeWidth={3} weight={iconWeight} />
      </YStack>
      <Text {...appTypography.label1} color="$color" textAlign="center">
        {label}
      </Text>
    </AppPressable>
  );
}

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
        <HomeAction
          label="Scan"
          accessibilityLabel="Scan QR code"
          icon={Scan}
          onPress={handleScan}
        />
        {/* <HomeAction label="Transfer" icon={ArrowRightLeft} onPress={handleTransfer} /> */}
        <HomeAction label="Receive" icon={ArrowDown} onPress={handleReceive} />
        <HomeAction label="Send" icon={Send} iconWeight="fill" onPress={handleSend} />
      </XStack>

      <ActionSelectorSheet ref={actionSheetRef} />
    </>
  );
});
