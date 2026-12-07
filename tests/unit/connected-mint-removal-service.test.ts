import { removeConnectedMints } from '~/services/wallet/connectedMintRemoval';

const mockRemove = jest.fn();
const mockInspect = jest.fn();
const mockDestructiveRemove = jest.fn();
const mockRelease = jest.fn();
const mockDrain = jest.fn();
const mockEmit = jest.fn();
jest.mock('~/storage/sqlite/repositories/ConnectedMintRemovalRepository', () => ({
  ConnectedMintRemovalRepository: jest.fn(() => ({
    removeIfEmpty: mockRemove,
    inspect: mockInspect,
  })),
}));
jest.mock('~/services/wallet/initService', () => ({
  initService: { getRepo: () => ({ db: {} }) },
}));
jest.mock('~/services/wallet/recoveryCoordinator', () => ({
  recoveryCoordinator: {
    beginLifecycle: () => mockRelease,
    drainBackground: () => mockDrain(),
    has: () => false,
  },
}));
jest.mock('~/services/wallet/mintManager', () => ({
  mintManager: { removeMint: (...args: unknown[]) => mockDestructiveRemove(...args) },
}));
jest.mock('~/services/wallet/plugins/ChangePreparationPlugin', () => ({
  getChangeServices: () => ({ eventBus: { emit: (...args: unknown[]) => mockEmit(...args) } }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockRemove.mockReset().mockResolvedValue(null);
  mockInspect.mockReset().mockResolvedValue(null);
  mockDestructiveRemove.mockReset().mockResolvedValue(undefined);
  mockDrain.mockReset().mockResolvedValue(undefined);
  mockEmit.mockReset().mockResolvedValue(undefined);
});

it('removes each selected connection once and releases the lifecycle guard', async () => {
  expect(await removeConnectedMints(['https://one.example', 'https://one.example'])).toEqual({
    removed: ['https://one.example'],
    blocked: {},
  });
  expect(mockDrain).toHaveBeenCalledTimes(1);
  expect(mockRemove).toHaveBeenCalledTimes(1);
  expect(mockEmit).toHaveBeenCalledWith('mint:untrusted', { mintUrl: 'https://one.example' });
  expect(mockRelease).toHaveBeenCalledTimes(1);
});

it('keeps newly funded mints while removing other eligible selections', async () => {
  mockRemove.mockResolvedValueOnce('funds').mockResolvedValueOnce(null);
  expect(await removeConnectedMints(['https://funded.example', 'https://empty.example'])).toEqual({
    removed: ['https://empty.example'],
    blocked: { 'https://funded.example': 'funds' },
  });
  expect(mockEmit).toHaveBeenCalledTimes(1);
  expect(mockEmit).toHaveBeenCalledWith('mint:untrusted', { mintUrl: 'https://empty.example' });
});

it('keeps connections whose state cannot be verified', async () => {
  mockRemove.mockRejectedValueOnce(new Error('Database unavailable'));
  expect(await removeConnectedMints(['https://unknown.example'])).toEqual({
    removed: [],
    blocked: { 'https://unknown.example': 'unknown' },
  });
  expect(mockEmit).not.toHaveBeenCalled();
  expect(mockRelease).toHaveBeenCalledTimes(1);
});

it('removes confirmed funded mints only after rechecking pending activity', async () => {
  mockRemove.mockResolvedValueOnce('funds').mockResolvedValueOnce(null);
  expect(
    await removeConnectedMints(['https://funded.example', 'https://empty.example'], {
      allowFunds: true,
    }),
  ).toEqual({ removed: ['https://funded.example', 'https://empty.example'], blocked: {} });
  expect(mockInspect).toHaveBeenCalledWith('https://funded.example', true);
  expect(mockDestructiveRemove).toHaveBeenCalledTimes(1);
  expect(mockDestructiveRemove).toHaveBeenCalledWith('https://funded.example');
  expect(mockRelease).toHaveBeenCalledTimes(1);
});

it.each(['pending', 'unclaimed', 'recovery', 'unknown'])(
  'keeps funded mints with %s activity even after funds-loss confirmation',
  async (reason) => {
    mockRemove.mockResolvedValue('funds');
    mockInspect.mockResolvedValue(reason);
    expect(await removeConnectedMints(['https://funded.example'], { allowFunds: true })).toEqual({
      removed: [],
      blocked: { 'https://funded.example': reason },
    });
    expect(mockDestructiveRemove).not.toHaveBeenCalled();
    expect(mockEmit).not.toHaveBeenCalled();
  },
);

it('keeps a funded mint if destructive removal fails', async () => {
  mockRemove.mockResolvedValue('funds');
  mockDestructiveRemove.mockRejectedValue(new Error('Failed to remove'));
  expect(await removeConnectedMints(['https://funded.example'], { allowFunds: true })).toEqual({
    removed: [],
    blocked: { 'https://funded.example': 'unknown' },
  });
  expect(mockEmit).not.toHaveBeenCalled();
  expect(mockRelease).toHaveBeenCalledTimes(1);
});

it('does not mutate connections if background work cannot be drained', async () => {
  mockDrain.mockRejectedValueOnce(new Error('Busy'));
  await expect(removeConnectedMints(['https://one.example'])).rejects.toThrow('Busy');
  expect(mockRemove).not.toHaveBeenCalled();
  expect(mockRelease).toHaveBeenCalledTimes(1);
});
