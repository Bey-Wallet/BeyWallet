import { AppButton } from '~/shared/ui/AppButton';
import React, { useEffect } from 'react';
import { ScrollView, YStack } from 'tamagui';
import { Image } from 'expo-image';
import { Alert, AppState, StyleSheet, useWindowDimensions } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { AppText } from '~/shared/ui/AppText';
import { AppPressable } from '~/shared/ui/AppPressable';
import { useAppToast } from '~/shared/hooks/useAppToast';
import { useReducedMotion } from '~/shared/hooks/useReducedMotion';
import BeyIcon from '~/shared/icons/BeyIcon';
import { appDimensions, appSpacing } from '~/shared/theme/appearance';

interface WelcomeStepProps {
  busy?: boolean;
  isSettingUp?: boolean;
  isDeleting?: boolean;
  onCreateWallet: () => void;
  onImportWallet: () => void;
  hasSavedWallet?: boolean;
  onOpenSavedWallet?: () => void;
  onDeleteSavedWallet?: () => void;
}

export function WelcomeStep({
  busy = false,
  isSettingUp = false,
  isDeleting = false,
  onCreateWallet,
  onImportWallet,
  hasSavedWallet = false,
  onOpenSavedWallet,
  onDeleteSavedWallet,
}: WelcomeStepProps) {
  const reducedMotion = useReducedMotion();
  const toast = useAppToast();
  const { height } = useWindowDimensions();
  const artworkHeight = Math.min(400, Math.max(180, height * 0.46));
  const focused = useIsFocused();
  const float = useSharedValue(0);
  const logoStyle = useAnimatedStyle(() => ({ transform: [{ translateY: float.value }] }));

  useEffect(() => {
    const updateMotion = (state: string) => {
      cancelAnimation(float);
      float.value = 0;
      if (state === 'active' && focused && !busy && !reducedMotion) {
        float.value = withRepeat(
          withTiming(-4, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
          -1,
          true,
        );
      }
    };
    updateMotion(AppState.currentState);
    const subscription = AppState.addEventListener('change', updateMotion);
    return () => {
      subscription.remove();
      cancelAnimation(float);
    };
  }, [busy, float, focused, reducedMotion]);

  const handleCreate = () => {
    onCreateWallet();
  };

  const handleImport = () => {
    onImportWallet();
  };

  return (
    <ScrollView
      flex={1}
      bg="$background"
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: 'space-between',
        paddingHorizontal: appSpacing.page,
      }}
    >
      {/* Center - Logo and Title */}

      <YStack
        height={artworkHeight}
        width="100%"
        bg="$gray2"
        rounded="$6"
        items="center"
        justify="center"
        position="relative"
        overflow="hidden"
      >
        <Animated.View
          entering={FadeIn.duration(350).reduceMotion(ReduceMotion.System)}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Image
            source={require('~/assets/images/Moving-clouds.gif')}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
        </Animated.View>
        <Animated.View style={logoStyle} accessible={false}>
          <BeyIcon color="black" size={50} />
        </Animated.View>
      </YStack>

      {/* Bottom - CTAs */}
      <YStack gap="$3" justify="center" items="center" pt="$4" pb="$4">
        <YStack items="center" gap="$2">
          <AppText variant="title1" accessibilityRole="header" text="center">
            {hasSavedWallet
              ? 'Finish Setup'
              : 'Bitcoin, made to move.\nPay privately with ecash.\nSend over Lightning.'}
          </AppText>
          {hasSavedWallet && (
            <AppText variant="body1" tone="secondary" pb="$4" text="center" px="$4">
              We found a wallet setup in progress. Let's finish initializing it.
            </AppText>
          )}
        </YStack>

        {hasSavedWallet ? (
          <>
            <AppButton
              haptic
              disabled={busy}
              variant="critical"
              loading={isDeleting}
              loadingText="Deleting wallet…"
              emphasis="secondary"
              size="large"
              width="100%"
              onPress={() => {
                Alert.alert(
                  'Delete Wallet',
                  'Are you sure you want to delete the saved wallet and start over? This cannot be undone.',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: onDeleteSavedWallet },
                  ],
                );
              }}
            >
              Delete & Start Over
            </AppButton>
            <AppButton
              disabled={busy}
              variant="default"
              emphasis="primary"
              size="large"
              width="100%"
              onPress={onOpenSavedWallet}
              loading={isSettingUp}
              loadingText="Setting up wallet…"
            >
              Open saved wallet
            </AppButton>
          </>
        ) : (
          <>
            <AppPressable
              accessibilityRole="link"
              accessibilityLabel="Read Terms and Privacy Policy"
              minHeight={appDimensions.touchTarget}
              justify="center"
              self="center"
              onPress={() => void toast.openExternal('https://bey.cash/privacy-policy')}
            >
              <AppText variant="body1" tone="secondary" fontWeight="600" textAlign="center">
                By continuing, you accept Bey Wallet’s{' '}
                <AppText variant="body1" fontWeight="600" color="$accentText">
                  Terms &amp; Privacy Policy
                </AppText>
              </AppText>
            </AppPressable>
            <AppButton
              haptic
              disabled={busy}
              variant="accent"
              emphasis="primary"
              size="large"
              width="100%"
              onPress={handleCreate}
            >
              Create a wallet
            </AppButton>
            <AppButton
              disabled={busy}
              variant="default"
              emphasis="secondary"
              size="large"
              width="100%"
              onPress={handleImport}
            >
              I already have a wallet
            </AppButton>
          </>
        )}
      </YStack>
    </ScrollView>
  );
}
