import { ConnectedMintRemovalRepository } from '~/storage/sqlite/repositories/ConnectedMintRemovalRepository';
import type { MintRemovalBlock } from '~/storage/sqlite/repositories/ConnectedMintRemovalRepository';
import { recoveryCoordinator } from './recoveryCoordinator';
import { appLogger } from '~/shared/utils/appLogger';

export const mintRemovalMessages: Record<MintRemovalBlock, string> = {
  funds: 'Transfer funds before removing',
  pending: 'Pending payments or requests',
  unclaimed: 'Unclaimed or unfinished ecash',
  recovery: 'Recovery or review needed',
  missing: 'Mint is no longer connected',
  unknown: 'Could not verify wallet state',
};

function repository() {
  const { initService } = require('./initService') as typeof import('./initService');
  return new ConnectedMintRemovalRepository(initService.getRepo().db);
}

export async function inspectConnectedMints(urls: string[], { allowFunds = false } = {}) {
  const repo = await repository();
  const result: Record<string, MintRemovalBlock | null> = {};
  for (const url of new Set(urls)) {
    try {
      result[url] = recoveryCoordinator.has(url) ? 'recovery' : await repo.inspect(url, allowFunds);
    } catch {
      result[url] = 'unknown';
    }
  }
  return result;
}

/** allowFunds is reserved for removal after an explicit funds-loss confirmation. */
export async function removeConnectedMints(urls: string[], { allowFunds = false } = {}) {
  const release = recoveryCoordinator.beginLifecycle();
  const removed: string[] = [];
  const blocked: Record<string, MintRemovalBlock> = {};
  try {
    await recoveryCoordinator.drainBackground();
    const repo = await repository();
    const { getChangeServices } =
      require('./plugins/ChangePreparationPlugin') as typeof import('./plugins/ChangePreparationPlugin');
    const { eventBus } = getChangeServices();
    for (const url of new Set(urls)) {
      try {
        let reason = await repo.removeIfEmpty(url);
        if (reason === 'funds' && allowFunds) {
          reason = recoveryCoordinator.has(url) ? 'recovery' : await repo.inspect(url, true);
          if (!reason) {
            // Match the existing confirmed funded-removal path in Mint Details and its sheet.
            const { mintManager } = require('./mintManager') as typeof import('./mintManager');
            await mintManager.removeMint(url);
          }
        }
        if (reason) {
          blocked[url] = reason;
          continue;
        }
      } catch {
        blocked[url] = 'unknown';
        continue;
      }
      removed.push(url);
      try {
        await eventBus.emit('mint:untrusted', { mintUrl: url });
      } catch {
        appLogger.warn(
          '[MintRemoval] Connection removed; subscription cleanup needs refresh.',
          undefined,
          'wallet_sdk',
        );
      }
    }
    return { removed, blocked };
  } finally {
    release();
  }
}
