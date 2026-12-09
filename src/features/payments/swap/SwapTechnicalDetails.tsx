import React from 'react';
import { useQuery } from '@tanstack/react-query';
import type { MintSwapRecord } from '~/services/wallet/mintSwapService';
import { readLightningReceiptSnapshot } from '~/services/wallet/lightningReceiptContext';
import { useSettingsStore } from '~/state/settingsStore';
import { buildSwapReceiptDetails } from '~/features/history/receiptDetails';
import { ReceiptExtraDetails } from '~/features/history/components/ReceiptExtraDetails';

/** Read the two original local quotes; never create, submit or retry either leg. */
export function SwapTechnicalDetails({ record }: { record: MintSwapRecord }) {
  const wallet = useSettingsStore((state) => state.npub);
  const { data } = useQuery({
    queryKey: [
      'history',
      'swapTechnicalDetails',
      wallet,
      record.id,
      record.state,
      record.stage,
      record.feePaid,
    ],
    enabled: !!wallet && !!record.id,
    networkMode: 'always',
    retry: false,
    queryFn: async () => {
      const [source, destination] = await Promise.all([
        record.meltQuoteId
          ? readLightningReceiptSnapshot(wallet, record.sourceMintUrl, record.meltQuoteId, false)
          : Promise.resolve({}),
        readLightningReceiptSnapshot(wallet, record.targetMintUrl, record.mintQuoteId, true),
      ]);
      return { source, destination };
    },
  });
  return <ReceiptExtraDetails fields={buildSwapReceiptDetails(record, data).extra} />;
}
