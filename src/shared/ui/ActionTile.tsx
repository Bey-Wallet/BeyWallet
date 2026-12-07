import React from 'react';
import { Text, YStack } from 'tamagui';
import type { AppIconProps } from '~/shared/icons';
import { appDimensions, appIconSizes, appSpacing, appTypography } from '~/shared/theme/appearance';
import { hapticService } from '~/services/platform/hapticService';
import { AppPressable } from './AppPressable';

/** Compact icon-and-label action shared by Home and mint surfaces. */
export function ActionTile({
  label,
  accessibilityLabel = label,
  icon: Icon,
  iconWeight = 'bold',
  disabled = false,
  onPress,
}: {
  label: string;
  accessibilityLabel?: string;
  icon: React.ComponentType<AppIconProps>;
  iconWeight?: AppIconProps['weight'];
  disabled?: boolean;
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
      accessibilityState={{ disabled }}
      disabled={disabled}
      opacity={disabled ? 0.48 : 1}
      onPress={() => {
        if (disabled) return;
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
