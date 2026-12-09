import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFeedbackOwner } from '~/shared/hooks/useFeedbackOwner';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { selectSwapSource } from './mintSelection';
import { usePreventRemove } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { YStack } from 'tamagui';
import { useWalletStore } from '~/state/walletStore';
import { PaymentStageLayout } from '~/shared/ui/PaymentStageLayout';
import { PaymentFlowHeader } from '~/shared/ui/PaymentFlowHeader';
import { HeaderIconButton } from '~/shared/ui/HeaderIconButton';
import type { BUISheetRef } from '~/shared/ui/BUI/BUISheet';
import { SwapInfoSheet } from '~/shared/components/info-sheets/SwapInfoSheet';
import { CircleHelp } from '~/shared/icons';
import { PaymentMintRow } from '~/shared/ui/PaymentMintRow';
import { ListTable, ListTableRow } from '~/shared/ui/ListTable';
import { PaymentAmount } from '~/shared/ui/PaymentAmount';
import { AppButton } from '~/shared/ui/AppButton';
import { currencyService } from '~/services/wallet/currencyService';
import { getMintSwapService, type MintSwapRecord } from '~/services/wallet/mintSwapService';
import { AmountStage } from './AmountStage';
import { ResultStage } from './ResultStage';

export default function SwapScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ sourceMintUrl?: string }>();
  const queryClient = useQueryClient();
  const mints = useWalletStore((s) => s.mints);
  const balances = useWalletStore((s) => s.balances);
  const activeMintUrl = useWalletStore((s) => s.activeMintUrl);
  const service = useMemo(() => getMintSwapService(), []);
  const [step, setStep] = useState<'amount' | 'confirm' | 'result'>('amount');
  const [amount, setAmount] = useState('0');
  const [sourceMintUrl, setSourceMintUrl] = useState(() =>
    selectSwapSource(mints, balances, activeMintUrl, params.sourceMintUrl),
  );
  const [targetMintUrl, setTargetMintUrl] = useState(
    () => mints.find((m) => m.trusted && m.mintUrl !== sourceMintUrl)?.mintUrl || '',
  );
  const [record, setRecord] = useState<MintSwapRecord>();
  useFeedbackOwner(record?.id);
  const [error, setError] = useState<string | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const submitting = useRef(false);
  const infoSheet = useRef<BUISheetRef>(null);
  usePreventRemove(isProcessing, () => {});

  useEffect(() => {
    if (step !== 'confirm') return;
    let active = true;
    let prepared: MintSwapRecord | undefined;
    setRecord(undefined);
    setError(null);
    setQuoting(true);
    void service.prepare(sourceMintUrl, targetMintUrl, Number(amount)).then(
      (value) => {
        prepared = value;
        if (active) {
          setRecord(value);
          setQuoting(false);
        } else void service.discard(value.id).catch(() => {});
      },
      (failure) => {
        if (active) {
          setError(failure instanceof Error ? failure.message : 'Could not prepare swap.');
          setQuoting(false);
        }
      },
    );
    return () => {
      active = false;
      if (prepared) void service.discard(prepared.id).catch(() => {});
    };
  }, [step, sourceMintUrl, targetMintUrl, amount, service]);

  const result = useQuery({
    queryKey: ['mintSwap', record?.id],
    queryFn: () => service.refresh(record!.id),
    enabled: step === 'result' && !!record && !['completed', 'discarded'].includes(record.state),
    refetchInterval: (query) =>
      query.state.data && !['failed', 'completed', 'discarded'].includes(query.state.data.state)
        ? 10_000
        : false,
    initialData: record,
  });
  const displayed = result.data?.id === record?.id ? result.data : record;
  const pending = !!displayed && !['failed', 'completed', 'discarded'].includes(displayed.state);
  useEffect(() => {
    if (step !== 'result') return;
    void queryClient.invalidateQueries({ queryKey: ['history'] });
    void useWalletStore.getState().refreshBalance();
  }, [step, displayed?.state, queryClient]);

  const submit = async () => {
    if (!record || submitting.current) return;
    submitting.current = true;
    setIsProcessing(true);
    setError(null);
    try {
      const value = await service.execute(record.id);
      setRecord(value);
      queryClient.setQueryData(['mintSwap', value.id], value);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not complete swap.');
      setRecord(undefined);
    } finally {
      setStep('result');
      setIsProcessing(false);
      submitting.current = false;
    }
  };

  const close = () => router.back();
  const infoAction = () => (
    <HeaderIconButton
      icon={CircleHelp}
      accessibilityLabel="About mint-to-mint swaps"
      disabled={isProcessing}
      onPress={() => infoSheet.current?.present()}
    />
  );
  if (step === 'result') {
    const completed = displayed?.state === 'completed';
    return (
      <ResultStage
        status={completed ? 'success' : pending ? 'pending' : 'error'}
        amount={amount}
        sourceMintUrl={sourceMintUrl}
        targetMintUrl={targetMintUrl}
        record={displayed}
        error={
          displayed?.state === 'failed' ? 'The source mint did not complete the payment.' : error
        }
        statusCheckFailed={result.isError}
        onCheckStatus={() => result.refetch({ throwOnError: true }).then(() => {})}
        checking={result.isFetching}
        onRetry={
          displayed?.state === 'failed' && !result.isFetching && !result.isError
            ? () => {
                setError(null);
                setStep('amount');
              }
            : undefined
        }
        onClose={close}
      />
    );
  }
  return (
    <YStack flex={1} bg="$background">
      {step === 'amount' ? (
        <YStack flex={1} px="$4">
          <PaymentFlowHeader
            title="Swap"
            navigationAction="close"
            onBack={close}
            headerRight={infoAction}
          />
          <AmountStage
            amount={amount}
            setAmount={setAmount}
            sourceMintUrl={sourceMintUrl}
            setSourceMintUrl={setSourceMintUrl}
            targetMintUrl={targetMintUrl}
            setTargetMintUrl={setTargetMintUrl}
            onContinue={() => setStep('confirm')}
            error={error}
          />
        </YStack>
      ) : (
        <>
          <PaymentFlowHeader
            title={isProcessing ? 'Processing swap' : quoting ? 'Preparing swap' : 'Confirm swap'}
            onBack={() => setStep('amount')}
            disabled={isProcessing}
            headerRight={infoAction}
          />
          <PaymentStageLayout
            disabled={isProcessing}
            hero={
              <>
                <PaymentAmount amount={Number(amount)} size="prominent" compact />
              </>
            }
            footer={
              <AppButton
                haptic
                size="large"
                fullWidth
                loading={quoting || isProcessing}
                loadingText={quoting ? 'Preparing swap' : 'Swapping ecash'}
                disabled={quoting || isProcessing || !record}
                onPress={submit}
              >
                Swap
              </AppButton>
            }
          >
            <ListTable compact>
              <PaymentMintRow
                label="From mint"
                mintUrl={sourceMintUrl}
                onSelect={setSourceMintUrl}
                disabled={isProcessing}
                method="melt-lightning"
              />
              <PaymentMintRow
                label="To mint"
                mintUrl={targetMintUrl}
                onSelect={setTargetMintUrl}
                disabled={isProcessing}
                method="mint-lightning"
              />
              <ListTableRow
                label="Maximum fee"
                value={record ? currencyService.formatSats(record.feeReserve) : 'Unavailable'}
              />
              <ListTableRow
                label="Maximum total"
                value={
                  record
                    ? currencyService.formatSats(record.amount + record.feeReserve)
                    : 'Unavailable'
                }
              />
              {!!error && <ListTableRow label="Details" value={error} multiline />}
            </ListTable>
            {!quoting && error && (
              <AppButton
                size="small"
                fullWidth={false}
                self="center"
                emphasis="secondary"
                onPress={() => setStep('amount')}
              >
                Edit swap
              </AppButton>
            )}
          </PaymentStageLayout>
        </>
      )}
      <SwapInfoSheet ref={infoSheet} busy={isProcessing} />
    </YStack>
  );
}
