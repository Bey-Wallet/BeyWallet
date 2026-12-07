import { hapticService } from '~/services/platform/hapticService';
import { useConnectedMintSheet } from './hooks/useConnectedMintSheet';
import React, { useEffect, useRef, useState } from 'react';
import { RefreshControl } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import {
  AlertTriangle,
  ArrowRightLeft,
  Check,
  ChevronRight,
  ListChecks,
  Plus,
  Trash2,
} from '~/shared/icons';
import { ScrollView, Separator, XStack, YStack } from 'tamagui';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AppButton } from '~/shared/ui/AppButton';
import { HeaderIconButton } from '~/shared/ui/HeaderIconButton';
import { AppPressable } from '~/shared/ui/AppPressable';
import { AppText } from '~/shared/ui/AppText';
import { ActionTile } from '~/shared/ui/ActionTile';
import { MintImage } from '~/shared/ui/RemoteImage';
import { Spinner } from '~/shared/ui/Spinner';
import { paymentAmounts } from '~/shared/ui/PaymentAmount';
import { useMintInfo } from '~/shared/hooks/useMintInfo';
import { useOfflineStatus } from '~/shared/hooks/useOfflineStatus';
import { bitcoinService } from '~/services/api/bitcoinService';
import type { MintInfo } from '~/services/wallet';
import { useWalletStore } from '~/state/walletStore';
import { useSettingsStore } from '~/state/settingsStore';
import { appDimensions, appRadii, appSpacing } from '~/shared/theme/appearance';
import AppBottomSheet, { type AppBottomSheetRef } from '~/shared/ui/AppBottomSheet';
import { BUICheckboxVisual } from '~/shared/ui/BUI/BUISelectionControl';
import { useSettingsBusy } from '~/features/settings/hooks/useSettingsBusy';
import {
  inspectConnectedMints,
  mintRemovalMessages,
  removeConnectedMints,
} from '~/services/wallet/connectedMintRemoval';

const metadataText = (value: unknown) => (typeof value === 'string' ? value : undefined);

function MintRow({
  mint,
  amount,
  onPress,
  selecting = false,
  checked = false,
  blocked,
  disabled = false,
}: {
  mint: MintInfo;
  amount: string;
  onPress: () => void;
  selecting?: boolean;
  checked?: boolean;
  blocked?: string;
  disabled?: boolean;
}) {
  const offline = useOfflineStatus();
  const { data: info, isFetching, error } = useMintInfo(mint.mintUrl, { enabled: !offline });
  let hostname = mint.mintUrl;
  try {
    hostname = new URL(mint.mintUrl).hostname;
  } catch {
    /* Keep legacy URLs readable. */
  }
  const name = mint.nickname || mint.name || metadataText(info?.name) || hostname;
  const connectionFailed = !offline && !isFetching && !!error;
  return (
    <AppPressable
      minHeight={appDimensions.row}
      py={appSpacing.gap}
      flexDirection="row"
      items="flex-start"
      gap={appSpacing.compact}
      accessibilityRole={selecting ? 'checkbox' : 'button'}
      accessibilityState={{
        checked: selecting ? checked : undefined,
        disabled: disabled || (selecting && !!blocked),
      }}
      accessibilityLabel={
        selecting
          ? `${name}, ${blocked || (checked ? 'selected' : 'not selected')}`
          : `Manage ${name}, ${amount}${mint.trusted ? '' : ', not trusted'}`
      }
      disabled={disabled || (selecting && !!blocked)}
      accessibilityHint={
        connectionFailed
          ? 'Mint connection check failed. Open the mint for connection details.'
          : undefined
      }
      pressStyle={{ bg: '$gray3' }}
      onPress={onPress}
    >
      <MintImage
        mintUrl={mint.mintUrl}
        src={
          mint.icon ||
          metadataText(info?.icon_url) ||
          metadataText(info?.picture) ||
          metadataText(info?.icon)
        }
        width={40}
        height={40}
        borderRadius={appRadii.control}
        flexShrink={0}
      />
      <YStack flex={1} minWidth={0} gap="$1">
        <XStack items="center" gap={appSpacing.small}>
          <AppText variant="label1" numberOfLines={1} flexShrink={1}>
            {name}
          </AppText>
          {connectionFailed && <AlertTriangle size={14} color="$gray10" aria-hidden />}
        </XStack>
        <AppText variant="body3" tone="secondary" numberOfLines={1}>
          {hostname}
        </AppText>
        {(blocked || !mint.trusted) && (
          <AppText variant="body3" tone="secondary">
            {blocked || 'Not trusted'}
          </AppText>
        )}
      </YStack>
      <YStack items="flex-end" flexShrink={1} maxWidth="45%" gap="$1">
        <XStack items="center" justify="flex-end" gap={appSpacing.compact}>
          <AppText
            variant="label1"
            textAlign="right"
            flexShrink={1}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {amount}
          </AppText>
          {selecting ? (
            <BUICheckboxVisual checked={checked} disabled={disabled || !!blocked} />
          ) : (
            <ChevronRight size={20} color="$gray10" />
          )}
        </XStack>
      </YStack>
    </AppPressable>
  );
}

/** Home and Settings share this management destination; adding is a separate task. */
export default function MintsScreen() {
  const { openMint, mintSheet } = useConnectedMintSheet();
  const router = useRouter();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const {
    mints,
    balances,
    hasBalanceSnapshot,
    isInitializing,
    isRefreshing,
    isRestoring,
    refreshMintList,
    refreshBalance,
  } = useWalletStore();
  const { primaryCurrency, secondaryCurrency, showBitcoinSymbol, hideBalance } = useSettingsStore();
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const removing = useRef(false);
  const closeAfterRemoval = useRef(false);
  const sheet = useRef<AppBottomSheetRef>(null);
  useSettingsBusy(busy);
  const eligibility = useQuery({
    queryKey: ['mint-removal', mints.map((mint) => mint.mintUrl), balances],
    queryFn: () =>
      inspectConnectedMints(
        mints.map((mint) => mint.mintUrl),
        { allowFunds: true },
      ),
    enabled: selecting && mints.length > 0,
    staleTime: 0,
  });
  const removable = mints
    .filter((mint) => eligibility.data?.[mint.mintUrl] === null)
    .map((mint) => mint.mintUrl);
  const selectedUrls = selected.filter((url) => removable.includes(url));
  const selectedMints = mints.filter((mint) => selectedUrls.includes(mint.mintUrl));
  useEffect(() => {
    if (!busy && closeAfterRemoval.current) {
      closeAfterRemoval.current = false;
      sheet.current?.dismiss();
    }
  }, [busy]);
  const toggle = (url: string) => {
    if (busy || !removable.includes(url)) return;
    hapticService.selection();
    setSelected((current) =>
      current.includes(url) ? current.filter((item) => item !== url) : [...current, url],
    );
  };
  const removeSelected = async () => {
    if (removing.current || !selectedUrls.length) return;
    removing.current = true;
    setBusy(true);
    setMessage('');
    try {
      const result = await removeConnectedMints(selectedUrls, { allowFunds: true });
      await refreshMintList();
      await refreshBalance();
      await queryClient.invalidateQueries({ queryKey: ['mint-removal'] });
      void useWalletStore.getState().syncMintsToNostr();
      const kept = Object.keys(result.blocked).length;
      if (kept) hapticService.review();
      else if (result.removed.length) hapticService.completion();
      setMessage(
        kept
          ? `${result.removed.length} removed. ${kept} kept because wallet state changed.`
          : `${result.removed.length} ${result.removed.length === 1 ? 'mint' : 'mints'} removed.`,
      );
      setSelected([]);
      setSelecting(false);
      closeAfterRemoval.current = true;
    } catch {
      setMessage('Could not remove these mints. Check wallet activity and try again.');
    } finally {
      removing.current = false;
      setBusy(false);
    }
  };
  const { data: price } = useQuery({
    queryKey: ['bitcoinPrice', secondaryCurrency],
    queryFn: () => bitcoinService.fetchPrice(secondaryCurrency),
    staleTime: 30000,
    enabled: secondaryCurrency !== 'NONE',
  });
  const total = paymentAmounts(
    Object.values(balances).reduce((sum, amount) => sum + (amount || 0), 0),
    primaryCurrency,
    secondaryCurrency,
    showBitcoinSymbol,
    price?.price,
  );
  const hasTotal = hasBalanceSnapshot || Object.keys(balances).length > 0 || mints.length === 0;
  const totalPrimary = hideBalance
    ? '****'
    : hasTotal
      ? (total.primary ?? total.secondary ?? '—')
      : '—';
  const totalSecondary =
    secondaryCurrency !== 'NONE' && (hideBalance || (hasTotal && total.primary !== null))
      ? hideBalance
        ? '****'
        : total.secondary
      : null;
  return (
    <YStack flex={1} bg="$background">
      <Stack.Screen
        options={{
          title: 'Mints',
          headerRight: () =>
            mints.length ? (
              <HeaderIconButton
                icon={selecting ? Check : ListChecks}
                accessibilityLabel={selecting ? 'Finish selecting mints' : 'Select mints'}
                accessibilityState={{ selected: selecting }}
                disabled={busy}
                onPress={() => {
                  setSelecting(!selecting);
                  setSelected([]);
                  setMessage('');
                }}
              />
            ) : null,
        }}
      />
      <ScrollView
        flex={1}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: appSpacing.page,
          paddingBottom: insets.bottom + appSpacing.page,
        }}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            enabled={!busy}
            onRefresh={async () => {
              await refreshMintList();
              await Promise.all([
                refreshBalance(),
                queryClient.invalidateQueries({ queryKey: ['mint-metadata'] }),
                ...(selecting ? [eligibility.refetch()] : []),
              ]);
            }}
          />
        }
      >
        <YStack gap={appSpacing.page}>
          <YStack testID="mints-balance-actions" gap={appSpacing.page} mb={appSpacing.page}>
            <XStack
              testID="mints-total-card"
              bg="$gray2"
              rounded="$6"
              p={appSpacing.page}
              gap={appSpacing.page}
              items="center"
              justify="space-between"
            >
              <AppText variant="body2" tone="secondary">
                Total balance
              </AppText>
              <YStack flexShrink={1} minWidth={0} items="flex-end" gap={appSpacing.tiny}>
                <AppText
                  testID="mints-total-primary"
                  variant="title3"
                  fontWeight="500"
                  textAlign="right"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {totalPrimary}
                </AppText>
                {!!totalSecondary && (
                  <AppText
                    testID="mints-total-secondary"
                    variant="body2"
                    tone="secondary"
                    textAlign="right"
                  >
                    {totalSecondary}
                  </AppText>
                )}
              </YStack>
            </XStack>
            <XStack gap={appSpacing.compact} items="stretch" width="100%">
              <ActionTile
                label="Transfer"
                icon={ArrowRightLeft}
                disabled={selecting || busy || isRestoring}
                onPress={() => router.push('/(modals)/swap')}
              />
              <ActionTile
                label="Add mint"
                icon={Plus}
                disabled={selecting || busy}
                onPress={() => router.push('/(modals)/add-mint')}
              />
            </XStack>
          </YStack>
          <AppText
            variant={selecting ? 'body2' : 'label1'}
            tone={selecting ? 'secondary' : 'primary'}
          >
            {selecting
              ? 'Select mints to remove. Mints with pending activity cannot be removed.'
              : 'Connected mints'}
          </AppText>
          {selecting && (
            <XStack items="center" justify="space-between">
              <AppText tone="secondary">{selectedUrls.length} selected</AppText>
              <AppButton
                emphasis="text"
                size="small"
                disabled={busy || !removable.length}
                onPress={() => {
                  if (busy || !removable.length) return;
                  hapticService.selection();
                  setSelected(selectedUrls.length === removable.length ? [] : removable);
                }}
              >
                {removable.length > 0 && selectedUrls.length === removable.length
                  ? 'Clear selection'
                  : 'Select all'}
              </AppButton>
            </XStack>
          )}
          {!!message && (
            <AppText tone="secondary" accessibilityRole="alert">
              {message}
            </AppText>
          )}
          {isInitializing && !mints.length ? (
            <Spinner size="large" />
          ) : !mints.length ? (
            <YStack bg="$gray2" rounded="$6" p="$4" gap="$2">
              <AppText variant="label1">No mints yet</AppText>
              <AppText tone="secondary">Add a mint to start sending and receiving ecash.</AppText>
            </YStack>
          ) : (
            <YStack testID="connected-mints-list">
              {mints.map((mint, index) => {
                const values = paymentAmounts(
                  balances[mint.mintUrl] ?? 0,
                  primaryCurrency,
                  secondaryCurrency,
                  showBitcoinSymbol,
                  price?.price,
                );
                return (
                  <React.Fragment key={mint.mintUrl}>
                    {index > 0 && (
                      <Separator height={2} borderWidth={0} bg="$borderColor" opacity={0.3} />
                    )}
                    <MintRow
                      mint={mint}
                      amount={hideBalance ? '****' : (values.primary ?? values.secondary ?? '')}
                      selecting={selecting}
                      checked={selectedUrls.includes(mint.mintUrl)}
                      disabled={busy}
                      blocked={
                        selecting && !removable.includes(mint.mintUrl)
                          ? eligibility.data?.[mint.mintUrl]
                            ? mintRemovalMessages[eligibility.data[mint.mintUrl]!]
                            : eligibility.isError
                              ? 'Could not verify wallet state'
                              : 'Checking wallet state…'
                          : undefined
                      }
                      onPress={() => {
                        if (selecting) toggle(mint.mintUrl);
                        else openMint(mint.mintUrl);
                      }}
                    />
                  </React.Fragment>
                );
              })}
            </YStack>
          )}
        </YStack>
      </ScrollView>
      {selecting && (
        <YStack px={appSpacing.page} pt={appSpacing.gap} pb={insets.bottom + appSpacing.page}>
          <AppButton
            size="large"
            emphasis="primary"
            variant="critical"
            icon={Trash2}
            disabled={busy || selectedUrls.length === 0}
            onPress={() => sheet.current?.present()}
          >
            {`Remove selected (${selectedUrls.length})`}
          </AppButton>
        </YStack>
      )}
      {mintSheet}
      <AppBottomSheet ref={sheet} title="Remove selected mints?" canDismiss={!busy}>
        <YStack gap="$4">
          <AppText tone="secondary">Remove these mints? Your transaction history is kept.</AppText>
          <AppText tone="warning" accessibilityRole="alert">
            Any funds in these mints will be deleted from this wallet. Removal does not transfer
            your funds, and recovery is not guaranteed. Transfer or withdraw first to keep them.
          </AppText>
          <YStack bg="$gray2" rounded="$6" overflow="hidden">
            {selectedMints.map((mint, index) => (
              <React.Fragment key={mint.mintUrl}>
                {index > 0 && <Separator height={2} borderWidth={0} bg="$background" />}
                <YStack p="$3">
                  <AppText variant="label1">{mint.nickname || mint.name || mint.mintUrl}</AppText>
                </YStack>
              </React.Fragment>
            ))}
          </YStack>
          {!!message && (
            <AppText tone="secondary" accessibilityRole="alert">
              {message}
            </AppText>
          )}
          <AppButton
            haptic
            variant="critical"
            size="large"
            loading={busy}
            loadingText="Removing mints…"
            disabled={!selectedUrls.length}
            onPress={() => void removeSelected()}
          >
            Confirm removal
          </AppButton>
        </YStack>
      </AppBottomSheet>
    </YStack>
  );
}
