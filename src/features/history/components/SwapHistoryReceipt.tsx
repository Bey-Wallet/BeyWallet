import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import { ResultStage } from '~/features/payments/swap/ResultStage';
import { getMintSwapService } from '~/services/wallet/mintSwapService';

export function SwapHistoryReceipt({
  id,
  amount,
  sourceMintUrl,
  targetMintUrl,
  onClose,
  headerRight,
  pendingHeaderRight,
  extraDetails,
}: {
  id: string;
  amount: number;
  sourceMintUrl: string;
  targetMintUrl: string;
  onClose: () => void;
  headerRight?: () => React.ReactNode;
  pendingHeaderRight?: () => React.ReactNode;
  extraDetails?: React.ReactNode;
}) {
  const result = useQuery({
    queryKey: ['mintSwap', id],
    queryFn: () => getMintSwapService().refresh(id),
    refetchInterval: (query) => (query.state.data?.state === 'committed' ? 10_000 : false),
  });
  const record = result.data;
  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1 }}>
      <Stack.Screen
        options={{
          headerRight:
            record && ['completed', 'failed'].includes(record.state)
              ? headerRight
              : pendingHeaderRight,
        }}
      />
      <ResultStage
        extraDetails={extraDetails}
        headerRight={
          record && ['completed', 'failed'].includes(record.state)
            ? headerRight
            : pendingHeaderRight
        }
        status={
          record?.state === 'completed'
            ? 'success'
            : record?.state === 'failed'
              ? 'error'
              : 'pending'
        }
        amount={String(amount)}
        sourceMintUrl={sourceMintUrl}
        targetMintUrl={targetMintUrl}
        record={record}
        error={record?.state === 'failed' ? 'The source mint did not complete the payment.' : null}
        onCheckStatus={() => result.refetch({ throwOnError: true }).then(() => {})}
        checking={result.isFetching}
        statusCheckFailed={result.isError}
        onClose={onClose}
      />
    </SafeAreaView>
  );
}
