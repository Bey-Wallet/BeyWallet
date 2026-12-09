jest.mock('~/shared/hooks/useReducedMotion', () => ({ useReducedMotion: () => true }));
import { LegendList } from '@legendapp/list/react-native';
jest.mock('@legendapp/list/react-native', () => ({
  LegendList: require('react').forwardRef((props: any, ref: any) => {
    const React = require('react');
    if (props.testID !== 'conversation-timeline')
      return React.createElement(require('react-native').FlatList, { ...props, ref });
    const { data, renderItem, ListHeaderComponent, ListEmptyComponent, ...scrollProps } = props;
    return React.createElement(
      'ScrollView',
      { ...scrollProps, ref },
      ListHeaderComponent,
      data.length
        ? data.map((item: any, index: number) =>
            React.createElement(React.Fragment, { key: item.id }, renderItem({ item, index })),
          )
        : ListEmptyComponent,
    );
  }),
}));
jest.mock('~/shared/ui/RemoteImage', () => ({ RemoteImage: 'RemoteImage' }));
import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { nip19 } from 'nostr-tools';
import { getEncodedTokenV3 } from '@cashu/cashu-ts';
import PeopleScreen from '~/features/people';
import ConversationScreen from '~/features/people/ConversationScreen';
import { usePeopleStore } from '~/state/peopleStore';
import { useNostrInboxStore } from '~/state/nostrInboxStore';
import { useMessageStore } from '~/state/messageStore';
import { useNostrReceiveSettingsStore } from '~/state/nostrReceiveSettingsStore';
import { nostrService } from '~/services/wallet/nostrService';
import type { ChatMessage } from '~/storage/sqlite/repositories/MessageRepository';
import { useSettingsStore } from '~/state/settingsStore';
import { Alert, DeviceEventEmitter, ScrollView } from 'react-native';
import { applyIncomingContactPolicy } from '~/services/wallet/contactPolicy';
import { useWalletStore } from '~/state/walletStore';
import * as Clipboard from 'expo-clipboard';
import { ListTableRow } from '~/shared/ui/ListTable';
import { loadPeopleHistory } from '~/features/people/hooks/usePeopleList';
import { historyService } from '~/services/wallet/historyService';

const alice = nip19.npubEncode('01'.repeat(32));
const bob = nip19.npubEncode('02'.repeat(32));
const eve = nip19.npubEncode('03'.repeat(32));
const mockPush = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();
const mockSetParams = jest.fn();
let mockCanGoBack = true;
const mockParams: { npub: string; scannedPerson?: string } = { npub: bob };
let mockSavedMessages: ChatMessage[] = [];
let mockHistory: any[] = [];
let mockRemoteResults: any[] = [];
let mockSearchError: string | null = null;
let mockSearching = false;
const mockRetrySearch = jest.fn();
const mockRefetch = jest.fn(async () => ({ data: [] }));

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    back: mockBack,
    replace: mockReplace,
    setParams: mockSetParams,
    canGoBack: () => mockCanGoBack,
  }),
  useLocalSearchParams: () => mockParams,
  useFocusEffect: (callback: () => void) => require('react').useEffect(callback, [callback]),
  Stack: { Screen: () => null },
}));
jest.mock('tamagui', () => ({
  useThemeName: () => 'dark',
  useTheme: () => ({ color: { val: '#111111' } }),
  ...Object.fromEntries(
    ['Input', 'Image', 'ScrollView', 'Text', 'View', 'XStack', 'YStack', 'Spinner', 'Theme'].map(
      (name) => [name, name],
    ),
  ),
}));
jest.mock('~/shared/ui/AppButton', () => ({ AppButton: 'AppButton' }));
jest.mock('react-native-keyboard-controller', () => ({
  KeyboardAvoidingView: 'ControlledKeyboardAvoidingView',
}));
jest.mock('react-native-gesture-handler', () => ({ TextInput: 'SelectionInput' }));
jest.mock('~/shared/ui/Spinner', () => ({ Spinner: 'Spinner' }));
jest.mock('~/shared/ui/AppPressable', () => ({ AppPressable: 'AppPressable' }));
jest.mock('@tamagui/toast', () => ({ useToastController: () => ({ show: jest.fn() }) }));
jest.mock('~/shared/ui/ListTable', () => ({
  ...jest.requireActual('~/shared/ui/ListTable'),
  ListTable: ({ children }: any) => require('react').createElement('ListTable', {}, children),
}));
jest.mock('~/shared/ui/AppIconButton', () => ({
  AppIconButton: ({ icon: _icon, ...props }: any) =>
    require('react').createElement('AppIconButton', props),
}));
jest.mock('~/shared/icons', () =>
  Object.fromEntries(
    [
      'Search',
      'Scan',
      'ClipboardPaste',
      'Users',
      'X',
      'AlertTriangle',
      'ArrowLeft',
      'ArrowUp',
      'ArrowDown',
      'ArrowUpRight',
      'ArrowDownLeft',
      'Copy',
      'RefreshCw',
      'Share2',
      'Trash2',
      'UserX',
      'AlertCircle',
      'Check',
      'Clock3',
      'Zap',
      'WalletCards',
      'Info',
      'UserCheck',
      'UserPlus',
      'Banknote',
      'HandCoins',
      'ChevronRight',
      'TextSelect',
    ].map((name) => [name, (props: any) => require('react').createElement(`Icon${name}`, props)]),
  ),
);
jest.mock('~/shared/ui/Blockies', () => 'Blockies');
jest.mock('~/features/people/components/PeopleListRow', () => ({ PeopleListRow: 'PeopleRow' }));
jest.mock('~/shared/icons/Nip05VerifiedBadge', () => 'VerifiedBadge');
jest.mock('@gorhom/bottom-sheet', () => ({ BottomSheetScrollView: 'SheetScrollView' }));
jest.mock('~/shared/ui/AppBottomSheet', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: React.forwardRef(({ children, ...props }: any, ref: any) => {
      const [open, setOpen] = React.useState(false);
      React.useImperativeHandle(ref, () => ({
        present: () => setOpen(true),
        dismiss: () => setOpen(false),
      }));
      return React.createElement(
        'AppBottomSheet',
        { open },
        open ? (
          <>
            {props.title &&
              React.createElement(require('~/shared/ui/BUI/BUIHeader').BUIHeader, {
                title: props.title,
                navigation: props.navigation ?? 'close',
                navigationLabel: props.navigationLabel,
                onNavigate: props.onNavigate,
              })}
            {children}
          </>
        ) : null,
      );
    }),
  };
});
jest.mock('~/state/settingsStore', () => ({
  useSettingsStore: require('zustand').create(() => ({
    primaryCurrency: 'SATS',
    secondaryCurrency: 'USD',
    showBitcoinSymbol: false,
  })),
}));
jest.mock('~/state/walletStore', () => ({
  useWalletStore: require('zustand').create(() => ({ setScannerResult: jest.fn() })),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 24, bottom: 0 }),
}));
jest.mock('@tanstack/react-query', () => ({
  useQuery: ({ queryKey }: any) => ({
    data: queryKey[0] === 'bitcoinPrice' ? { price: 60000 } : mockHistory,
    refetch: mockRefetch,
  }),
}));
jest.mock('~/features/people/hooks/useConversationMessages', () => ({
  useConversationMessages: () => ({
    messages: mockSavedMessages,
    isFetching: false,
    isPending: false,
    isError: false,
    hasNextPage: false,
    fetchNextPage: jest.fn(),
    refetch: jest.fn(),
  }),
}));
jest.mock('~/features/people/hooks/useConversationPaymentStatus', () => ({
  useConversationPaymentStatus: () => ({}),
}));
jest.mock('~/features/people/hooks/useNostrProfileSearch', () => ({
  useNostrProfileSearch: () => ({
    results: mockRemoteResults,
    isSearching: mockSearching,
    error: mockSearchError,
    retry: mockRetrySearch,
  }),
}));
jest.mock('~/features/people/peopleProfileCache', () => ({
  hydrateSavedPeople: jest.fn(async () => undefined),
  hydrateSavedPerson: jest.fn(async () => undefined),
  needsNostrProfileRefresh: () => false,
}));
jest.mock('~/features/people/components/NostrProfileItem', () => ({
  NostrProfileItem: 'ProfileRow',
  getNostrProfileLabel: (profile: any) => profile.displayName,
}));
jest.mock('~/services/wallet/historyService', () => ({
  historyService: { getHistory: jest.fn() },
}));
jest.mock('~/services/wallet/nostrService', () => ({
  nostrService: { sendChat: jest.fn(), retryChat: jest.fn() },
}));
jest.mock('~/services/wallet/nostrClaimService', () => ({
  nostrClaimService: { processPending: jest.fn(async () => undefined) },
}));
jest.mock('~/services/wallet/initService', () => ({
  initService: {
    getRepo: () => ({
      messageRepository: {
        page: jest.fn(async (_npub, offset = 0) => mockSavedMessages.slice(offset, offset + 50)),
        markRead: jest.fn(async () => undefined),
        recent: jest.fn(async () => mockSavedMessages),
        unread: jest.fn(async () => ({})),
      },
    }),
  },
}));
jest.mock('~/storage/sqlite/sqliteStorage', () => ({
  sqliteStorage: { getItem: jest.fn(() => null), setItem: jest.fn(), removeItem: jest.fn() },
}));

describe('People conversations and invitations', () => {
  let tree: ReactTestRenderer;
  const activeList = () => {
    const lists = tree.root.findAllByType(LegendList);
    if (lists.length === 1) return lists[0];
    const requestsSelected = tree.root
      .findAllByType('AppPressable' as any)
      .some(
        (node) =>
          node.props.accessibilityLabel?.startsWith('Requests,') &&
          node.props.accessibilityState?.selected,
      );
    return lists[requestsSelected ? 1 : 0];
  };
  beforeEach(() => {
    mockParams.npub = bob;
    delete mockParams.scannedPerson;
    mockSetParams.mockClear();
    jest.mocked(nostrService.sendChat).mockReset();
    jest.mocked(nostrService.retryChat).mockReset();
    useSettingsStore.setState({ primaryCurrency: 'SATS', secondaryCurrency: 'USD' });
    mockSavedMessages = [];
    mockHistory = [];
    mockRemoteResults = [];
    mockSearchError = null;
    mockSearching = false;
    mockRetrySearch.mockClear();
    mockRefetch.mockClear();
    mockPush.mockClear();
    mockBack.mockClear();
    mockReplace.mockClear();
    mockCanGoBack = true;
    jest.spyOn(global, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 0;
    });
    usePeopleStore.setState({ people: {} });
    useNostrInboxStore.setState({ items: [] });
    useMessageStore.setState({ recent: [], unread: {}, revision: 0, drafts: {} });
    useNostrReceiveSettingsStore.setState({ policy: 'ask' });
    usePeopleStore
      .getState()
      .savePerson({ npub: alice, displayName: 'Alice', contactStatus: 'accepted' });
    usePeopleStore
      .getState()
      .savePerson({ npub: bob, displayName: 'Bob', contactStatus: 'unaccepted' });
    usePeopleStore
      .getState()
      .savePerson({ npub: eve, displayName: 'Eve', contactStatus: 'blocked' });
    for (const id of ['offer-1', 'offer-2'])
      useNostrInboxStore.getState().addIncoming({
        id,
        tokenString: 'cashuBsynthetic-secret',
        amount: 5,
        mintUrl: 'https://mint.example',
        senderPubkey: '02'.repeat(32),
      });
  });
  afterEach(async () => {
    if (tree) await act(async () => tree.unmount());
    jest.restoreAllMocks();
  });

  it('opens the contact scanner and consumes its result in People search', async () => {
    await act(async () => {
      tree = create(<PeopleScreen />);
    });
    const scan = tree.root
      .findAllByType('AppIconButton' as any)
      .find((node) => node.props.accessibilityLabel === 'Scan npub or username')!;
    await act(async () => scan.props.onPress());
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/(modals)/scanner',
      params: { peopleScan: '1' },
    });
    mockParams.scannedPerson = `nostr:${alice}`;
    await act(async () => tree.update(<PeopleScreen />));
    expect(tree.root.findByType('Input' as any).props.value).toBe(alice);
    expect(mockSetParams).toHaveBeenCalledWith({ scannedPerson: undefined });
  });

  it('has two tabs and counts one invitation for multiple offers without including blocked people', async () => {
    await act(async () => {
      tree = create(<PeopleScreen />);
    });
    const text = tree!.root
      .findAllByType('Text' as any)
      .map((node) => node.children.filter((child) => typeof child === 'string').join(''));
    expect(text).toContain('Added');
    expect(text).toContain('Requests');
    expect(text).not.toContain('Favorites');
    expect(
      activeList()
        .findAllByType('PeopleRow' as any)
        .map((row) => row.props.item.npub),
    ).toEqual([alice]);
    const requests = tree!.root
      .findAllByType('AppPressable' as any)
      .find((node) => node.props.accessibilityLabel === 'Requests, 1 unread conversations')!;
    await act(async () => requests.props.onPress());
    expect(
      activeList()
        .findAllByType('PeopleRow' as any)
        .map((row) => row.props.item.npub),
    ).toEqual([bob]);
  });

  it('removes paste, swipes between tabs, and updates unread badges when a conversation is read', async () => {
    useMessageStore.setState({ unread: { [alice]: 4, [eve]: 2 } });
    await act(async () => {
      tree = create(<PeopleScreen />);
    });
    const tab = (name: string) =>
      tree.root
        .findAllByType('AppPressable' as any)
        .find(
          (node) =>
            node.props.accessibilityRole === 'tab' &&
            node.props.accessibilityLabel.startsWith(name),
        )!;
    expect(tab('Added').props.accessibilityLabel).toBe('Added, 1 unread conversations');
    expect(tab('Requests').props.accessibilityLabel).toBe('Requests, 1 unread conversations');
    expect(
      tree.root
        .findAllByType('AppIconButton' as any)
        .some((node) => node.props.accessibilityLabel === 'Paste identifier'),
    ).toBe(false);
    const pager = tree.root.findAllByType(ScrollView).find((node) => node.props.horizontal)!;
    const swipe = async (x: number) =>
      act(async () => {
        pager.props.onMomentumScrollEnd!({ nativeEvent: { contentOffset: { x } } } as any);
      });
    await swipe(10000);
    expect(tab('Requests').props.accessibilityState.selected).toBe(true);
    expect(activeList().findAllByType('PeopleRow' as any)[0].props.item.npub).toBe(bob);
    await swipe(0);
    expect(tab('Added').props.accessibilityState.selected).toBe(true);
    await act(async () => useMessageStore.setState({ unread: {} }));
    expect(tab('Added').props.accessibilityLabel).toBe('Added, 0 unread conversations');
    await act(async () => useNostrInboxStore.getState().markAllSeen());
    expect(tab('Requests').props.accessibilityLabel).toBe('Requests, 0 unread conversations');
  });

  it('shows saved matches immediately while online search is pending and keeps them above online results', async () => {
    mockSearching = true;
    await act(async () => {
      tree = create(<PeopleScreen />);
    });
    await act(async () => tree.root.findByType('Input' as any).props.onChangeText('Ali'));
    const rows = () => tree.root.findAllByType('PeopleRow' as any);
    expect(rows().map((row) => row.props.item.npub)).toEqual([alice]);
    expect(rows()[0].props.item.name).toBe('Alice');
    const online = nip19.npubEncode('04'.repeat(32));
    mockRemoteResults = [
      { npub: alice, pubkeyHex: '01'.repeat(32), displayName: 'Alice', source: 'identifier' },
      { npub: online, pubkeyHex: '04'.repeat(32), displayName: 'Alina', source: 'identifier' },
    ];
    mockSearching = false;
    await act(async () => tree.update(<PeopleScreen />));
    expect(rows().map((row) => row.props.item.npub)).toEqual([alice, online]);
  });

  it('keeps local search results during remote failure, retries, and restores tab/scroll after clearing search', async () => {
    mockSearchError = 'Unavailable';
    await act(async () => {
      tree = create(<PeopleScreen />);
    });
    const requests = () =>
      tree!.root
        .findAllByType('AppPressable' as any)
        .find((node) => node.props.accessibilityLabel === 'Requests, 1 unread conversations')!;
    await act(async () => requests().props.onPress());
    const list = activeList;
    await act(async () => list().props.onContentSizeChange!(320, 2000));
    await act(async () =>
      list().props.onScroll!({ nativeEvent: { contentOffset: { y: 320 } } } as any),
    );
    await act(async () => tree!.root.findByType('Input' as any).props.onChangeText('Alice'));
    expect(tree!.root.findAllByType('PeopleRow' as any).map((row) => row.props.item.npub)).toEqual([
      alice,
    ]);
    expect(
      tree!.root
        .findAllByType('Text' as any)
        .some(
          (node) =>
            typeof node.props.children === 'string' &&
            node.props.children.includes('Your saved people are still available'),
        ),
    ).toBe(true);
    await act(async () =>
      tree!.root
        .findAllByType('AppButton' as any)
        .find((node) => node.props.children === 'Retry search')!
        .props.onPress(),
    );
    expect(mockRetrySearch).toHaveBeenCalledTimes(1);
    await act(async () =>
      tree!.root
        .findAllByType('AppIconButton' as any)
        .find((node) => node.props.accessibilityLabel === 'Clear search')!
        .props.onPress(),
    );
    expect(requests().props.accessibilityState.selected).toBe(true);
    expect(list().props.initialScrollOffset).toBe(320);
  });

  it('opens conversations from people rows and claim review from payment issue rows', async () => {
    useNostrInboxStore.getState().addIncoming({
      id: 'issue',
      tokenString: 'cashuBsecret',
      amount: 4,
      mintUrl: 'https://mint.example',
      senderPubkey: '01'.repeat(32),
    });
    useNostrInboxStore.getState().markApprovalRequired('issue');
    const emit = jest.spyOn(DeviceEventEmitter, 'emit');
    await act(async () => {
      tree = create(<PeopleScreen />);
    });
    await act(async () => tree!.root.findAllByType('PeopleRow' as any)[0].props.onPress());
    expect(mockPush).toHaveBeenCalledWith(
      expect.objectContaining({
        pathname: '/(modals)/conversation',
        params: expect.objectContaining({ npub: alice }),
      }),
    );
    await act(async () =>
      tree!.root
        .findAllByType('AppPressable' as any)
        .find(
          (node) =>
            node.props.accessibilityRole === 'tab' &&
            node.props.accessibilityLabel.startsWith('Requests'),
        )!
        .props.onPress(),
    );
    const issue = tree!.root
      .findAllByType('PeopleRow' as any)
      .find((node) => node.props.item.kind === 'issue')!;
    await act(async () => issue.props.onPress());
    expect(emit).toHaveBeenCalledWith('nostr:openClaim', expect.objectContaining({ id: 'issue' }));
    expect(useNostrInboxStore.getState().items.find((item) => item.id === 'issue')?.status).toBe(
      'approval_required',
    );
  });

  it('paginates the active list in batches of 50 and refreshes its data sources', async () => {
    const people = Object.fromEntries(
      Array.from({ length: 120 }, (_, index) => {
        const npub = nip19.npubEncode((index + 10).toString(16).padStart(64, '0'));
        return [npub, { npub, displayName: `Person ${index}`, contactStatus: 'accepted' as const }];
      }),
    );
    usePeopleStore.setState({ people });
    await act(async () => {
      tree = create(<PeopleScreen />);
    });
    const list = activeList;
    expect(list().props.data).toHaveLength(50);
    await act(async () => list().props.onEndReached!({ distanceFromEnd: 0 }));
    expect(list().props.data).toHaveLength(100);
    await act(async () => {
      list().props.onRefresh!();
    });
    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });

  it('loads tagged history beyond the first wallet page and deduplicates overlapping pages', async () => {
    const tagged = {
      id: 'tagged',
      type: 'receive',
      amount: 5,
      createdAt: Date.now(),
      metadata: { nostrPubkey: alice },
    };
    const older = { ...tagged, id: 'older', createdAt: tagged.createdAt - 5000 };
    jest
      .mocked(historyService.getHistory)
      .mockResolvedValueOnce([
        tagged,
        ...Array.from({ length: 499 }, (_, index) => ({
          id: `unrelated-${index}`,
          type: 'send',
          metadata: {},
        })),
      ] as any)
      .mockResolvedValueOnce([tagged, older] as any);
    const entries = await loadPeopleHistory();
    expect(entries.map((entry) => entry.id)).toEqual(['tagged', 'older']);
    expect(historyService.getHistory).toHaveBeenCalledWith(500, 500);
  });

  it('shows unknown payments as pending acceptance and enables payments only after accepting', async () => {
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    expect(tree!.root.findAllByType('Input' as any)).toHaveLength(0);
    expect(JSON.stringify(tree!.toJSON())).toContain('Pending contact acceptance');
    expect(JSON.stringify(tree!.toJSON())).not.toContain('cashuBsynthetic-secret');
    const accept = tree!.root
      .findAllByType('AppButton' as any)
      .find((node) => node.props.children === 'Accept')!;
    await act(async () => {
      await accept.props.onPress();
    });
    expect(usePeopleStore.getState().people[bob].contactStatus).toBe('accepted');
    expect(tree!.root.findAllByType('Input' as any)).toHaveLength(1);
  });

  it('queues text once, clears the draft only after persistence, and shows publication status', async () => {
    usePeopleStore.getState().setContactStatus(bob, 'accepted');
    let onQueued!: (message: ChatMessage) => void;
    let finish!: () => void;
    jest.mocked(nostrService.sendChat).mockImplementation((_npub, _text, callback) => {
      onQueued = callback!;
      return new Promise((resolve) => {
        finish = resolve;
      });
    });
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    const input = () => tree.root.findByType('Input' as any);
    const send = () =>
      tree.root
        .findAllByType('AppIconButton' as any)
        .find((node) => node.props.accessibilityLabel === 'Send message')!;
    expect(send().props.disabled).toBe(true);
    await act(async () => input().props.onChangeText('  Hello Bob  '));
    const press = send().props.onPress;
    await act(async () => {
      press();
      press();
    });
    expect(nostrService.sendChat).toHaveBeenCalledTimes(1);
    expect(nostrService.sendChat).toHaveBeenCalledWith(bob, 'Hello Bob', expect.any(Function));
    expect(input().props.value).toBe('  Hello Bob  ');
    expect(input().props.editable).toBe(false);
    const message: ChatMessage = {
      id: 'queued',
      conversation: bob,
      direction: 'outgoing',
      createdAt: Date.now(),
      receivedAt: Date.now(),
      text: 'Hello Bob',
      read: true,
      publication: 'sending',
      transport: 'nip17',
    };
    await act(async () => onQueued(message));
    expect(input().props.value).toBe('');
    expect(input().props.editable).toBe(true);
    expect(JSON.stringify(tree.toJSON())).toContain('Hello Bob');
    expect(
      tree.root.findAllByType('Text' as any).some((node) => node.props.children === 'Sending'),
    ).toBe(false);
    expect(
      tree.root
        .findAllByType('AppPressable' as any)
        .some((node) => node.props.accessibilityLabel?.startsWith('Hello Bob. Sending')),
    ).toBe(true);
    await act(async () => {
      mockSavedMessages = [{ ...message, publication: 'sent' }];
      useMessageStore.setState({ revision: 1, recent: mockSavedMessages });
      finish();
    });
    expect(
      tree.root
        .findAllByType('Text' as any)
        .some((node) => node.props.children === 'Sent to relay'),
    ).toBe(false);
    expect(
      tree.root
        .findAllByType('AppPressable' as any)
        .some((node) => node.props.accessibilityLabel?.startsWith('Hello Bob. Sent to relay')),
    ).toBe(true);
  });

  it('preserves a draft after preparation failure and across navigation, without exposing raw errors', async () => {
    usePeopleStore.getState().setContactStatus(bob, 'accepted');
    jest.mocked(nostrService.sendChat).mockRejectedValue(new Error('sensitive-internal-error'));
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    await act(async () => tree.root.findByType('Input' as any).props.onChangeText('Keep my draft'));
    await act(async () =>
      tree.root
        .findAllByType('AppIconButton' as any)
        .find((node) => node.props.accessibilityLabel === 'Send message')!
        .props.onPress(),
    );
    expect(useMessageStore.getState().drafts[bob]).toBe('Keep my draft');
    expect(JSON.stringify(tree.toJSON())).not.toContain('sensitive-internal-error');
    await act(async () => tree.unmount());
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    expect(tree.root.findByType('Input' as any).props.value).toBe('Keep my draft');
  });

  it('keeps a late send from clearing another conversation draft or unlocking its send', async () => {
    usePeopleStore.getState().setContactStatus(bob, 'accepted');
    let queued!: (message: ChatMessage) => void;
    let finish!: () => void;
    jest
      .mocked(nostrService.sendChat)
      .mockImplementationOnce((_npub, _text, callback) => {
        queued = callback!;
        return new Promise((resolve) => {
          finish = resolve;
        });
      })
      .mockImplementationOnce(() => new Promise(() => {}));
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    const input = () => tree.root.findByType('Input' as any);
    const send = () =>
      tree.root
        .findAllByType('AppIconButton' as any)
        .find((node) => node.props.accessibilityLabel === 'Send message')!;
    await act(async () => input().props.onChangeText('For Bob'));
    await act(async () => send().props.onPress());
    await act(async () => {
      mockParams.npub = alice;
      tree.update(<ConversationScreen />);
    });
    await act(async () => input().props.onChangeText('For Alice'));
    await act(async () => send().props.onPress());
    await act(async () => {
      queued({
        id: 'late',
        conversation: bob,
        text: 'For Bob',
        direction: 'outgoing',
        publication: 'sending',
        transport: 'nip17',
        read: true,
        createdAt: Date.now(),
        receivedAt: Date.now(),
      });
      finish();
    });
    expect(useMessageStore.getState().drafts[bob]).toBeUndefined();
    expect(input().props.value).toBe('For Alice');
    expect(send().props.loading).toBe(true);
    expect(JSON.stringify(tree.toJSON())).not.toContain('For Bob');
  });

  it('clears drafts on session shutdown and ignores stale blocked-contact send handlers', async () => {
    usePeopleStore.getState().setContactStatus(bob, 'accepted');
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    await act(async () => tree.root.findByType('Input' as any).props.onChangeText('Unsent text'));
    const press = tree.root
      .findAllByType('AppIconButton' as any)
      .find((node) => node.props.accessibilityLabel === 'Send message')!.props.onPress;
    await act(async () => useMessageStore.getState().clear());
    expect(tree.root.findByType('Input' as any).props.value).toBe('');
    await act(async () => usePeopleStore.getState().setContactStatus(bob, 'blocked'));
    await act(async () => press());
    expect(nostrService.sendChat).not.toHaveBeenCalled();
    expect(tree.root.findAllByType('Input' as any)).toHaveLength(0);
  });

  it('retries a persisted failed text message from message actions without creating another send', async () => {
    usePeopleStore.getState().setContactStatus(bob, 'accepted');
    const message: ChatMessage = {
      id: 'failed-text',
      conversation: bob,
      text: 'Try again',
      direction: 'outgoing',
      publication: 'failed',
      transport: 'nip17',
      read: true,
      createdAt: 1000,
      receivedAt: 1000,
    };
    mockSavedMessages = [message];
    jest.mocked(nostrService.retryChat).mockResolvedValue(undefined);
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    const bubble = tree.root
      .findAllByType('AppPressable' as any)
      .find((node) => node.props.accessibilityLabel?.startsWith('Try again.'))!;
    await act(async () => bubble.props.onLongPress());
    const retry = tree.root
      .findAllByType(ListTableRow)
      .find((row) => row.props.label === 'Retry message')!;
    await act(async () => retry.props.onPress());
    expect(nostrService.retryChat).toHaveBeenCalledWith(message);
    expect(nostrService.sendChat).not.toHaveBeenCalled();
  });

  it('centers small auto-width secondary Request and Send buttons and opens ecash flows directly', async () => {
    usePeopleStore.getState().savePerson({
      npub: bob,
      contactStatus: 'accepted',
      lightningAddress: 'bob@pay.example.com',
    });
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    const actions = tree.root
      .findAllByType('AppButton' as any)
      .filter((node) => ['Send', 'Request'].includes(node.props.accessibilityLabel));
    expect(actions.map((node) => node.props.children)).toEqual(['Request', 'Send']);
    for (const action of actions) {
      expect(action.props).toMatchObject({
        variant: 'default',
        emphasis: 'secondary',
        size: 'small',
        fullWidth: false,
      });
      expect(action.props.flex).toBeUndefined();
    }
    expect(actions[0].parent!.props.justify).toBe('center');
    await act(async () => actions[1].props.onPress());
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: '/(modals)/send',
      params: { to: bob, username: 'Bob', mode: 'nostr', returnToConversation: '1' },
    });
    await act(async () => actions[0].props.onPress());
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: '/(modals)/mint',
      params: { requestTo: bob, requestName: 'Bob' },
    });
    expect(tree.root.findAllByType('Input' as any)).toHaveLength(1);
    expect(nostrService.sendChat).not.toHaveBeenCalled();
  });

  it('sends Ecash directly when only a NIP-05 identity is available', async () => {
    usePeopleStore
      .getState()
      .savePerson({ npub: bob, contactStatus: 'accepted', nip05: 'bob@example.com' });
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    await act(async () =>
      tree!.root
        .findAllByType('AppButton' as any)
        .find((node) => node.props.accessibilityLabel === 'Send')!
        .props.onPress(),
    );
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/(modals)/send',
      params: { to: bob, username: 'Bob', mode: 'nostr', returnToConversation: '1' },
    });
  });

  it('keeps blocked conversations without a composer or enabled payment actions', async () => {
    usePeopleStore.getState().setContactStatus(bob, 'blocked');
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    expect(tree!.root.findAllByType('Input' as any)).toHaveLength(0);
    const sendMoney = tree!.root
      .findAllByType('AppButton' as any)
      .find((node) => node.props.accessibilityLabel === 'Send')!;
    expect(sendMoney.props.disabled).toBe(true);
  });

  it('opens contact actions in a sheet with the full address and no QR action', async () => {
    usePeopleStore.getState().savePerson({
      npub: bob,
      nip05: 'bob@example.com',
      picture: 'https://example.com/bob.png',
      nip05Verified: true,
    });
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    expect(tree!.root.findAllByType('VerifiedBadge' as any)).toHaveLength(1);
    const header = tree!.root
      .findAllByType('AppPressable' as any)
      .find((node) => node.props.accessibilityLabel === 'Contact details for Bob')!;
    const name = tree!.root
      .findAllByType('AppPressable' as any)
      .find((node) => node.props.accessibilityLabel === 'Open profile for Bob')!;
    expect(name.props.onPress).toBe(header.props.onPress);
    expect(name.props).toMatchObject({ minHeight: 48, minWidth: 0, accessibilityRole: 'button' });
    const headerTexts = name.findAllByType('Text' as any);
    expect(headerTexts.find((node) => node.props.children === 'Bob')!.props).toMatchObject({
      fontSize: 14,
      numberOfLines: 1,
    });
    expect(
      headerTexts.find((node) => node.props.children === `${bob.slice(0, 10)}…${bob.slice(-4)}`)!
        .props,
    ).toMatchObject({
      fontSize: 11,
      numberOfLines: 1,
      textAlign: 'center',
      ellipsizeMode: 'middle',
    });
    expect(header.props).toMatchObject({ width: 48, height: 48 });
    expect(header.findByType('RemoteImage' as any).props).toMatchObject({ width: 32, height: 32 });
    await act(async () => name.props.onPress());
    expect(JSON.stringify(tree!.toJSON())).toContain('bob@example.com');
    expect(tree!.root.findAllByType('ListTable' as any)).toHaveLength(1);
    const labels = tree!.root.findAllByType(ListTableRow).map((node) => node.props.label);
    expect(labels).toEqual(
      expect.arrayContaining([
        bob,
        'Share contact',
        'Check and sync',
        'Delete contact',
        'Block contact',
      ]),
    );
    expect(labels.join(' ')).not.toMatch(/QR/i);
    const copy = jest.spyOn(Clipboard, 'setStringAsync').mockResolvedValue(true);
    await act(async () =>
      tree!.root
        .findAllByType('AppIconButton' as any)
        .find((node) => node.props.accessibilityLabel === 'Copy')!
        .props.onPress(),
    );
    expect(copy).toHaveBeenCalledWith(bob);
    expect(
      tree!.root
        .findAllByType('AppButton' as any)
        .some((node) => node.props.children === 'Share contact'),
    ).toBe(false);
  });

  it('changes messaging format only after an explicit choice and displays legacy privacy information', async () => {
    usePeopleStore.getState().setContactStatus(bob, 'accepted');
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    await act(async () =>
      tree!.root
        .findAllByType('AppPressable' as any)
        .find((node) => node.props.accessibilityLabel === 'Contact details for Bob')!
        .props.onPress(),
    );
    const row = () =>
      tree!.root.findAllByType(ListTableRow).find((node) => node.props.label === 'Messaging')!;
    expect(row().props.value).toBe('NIP-17');
    await act(async () => row().props.onPress());
    expect(alert.mock.calls[0][1]).toContain('sender, recipient and timestamp are public');
    expect(usePeopleStore.getState().people[bob].chatTransport).toBe('nip17');
    await act(async () =>
      alert.mock.calls[0][2]!.find((button) => button.text === 'Use legacy NIP-04')!.onPress!(),
    );
    expect(row().props.value).toBe('Legacy (NIP-04)');
    expect(tree.root.findAllByType('Input' as any)).toHaveLength(1);
    expect(nostrService.sendChat).not.toHaveBeenCalled();
    await act(async () => row().props.onPress());
    await act(async () =>
      alert.mock.calls[1][2]!.find((button) => button.text === 'Use NIP-17')!.onPress!(),
    );
    expect(row().props.value).toBe('NIP-17');
    expect(JSON.stringify(tree!.toJSON())).not.toContain('Sender, recipient and time are public');
    alert.mockRestore();
  });

  it('keeps payment status and timestamps in the details sheet and preserves actionable card styling', async () => {
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    const payment = tree!.root
      .findAllByType('AppPressable' as any)
      .find((node) => node.props.accessibilityLabel?.includes('Show payment details'))!;
    expect(payment.props.bg).toBe('$gray2');
    expect(payment.findAllByType('Text' as any).map((node) => node.props.children)).not.toContain(
      'Pending contact acceptance',
    );
    expect(JSON.stringify(tree!.toJSON())).not.toContain('Payment details');
    await act(async () => payment.props.onPress());
    expect(JSON.stringify(tree!.toJSON())).toContain('Payment details');
    expect(JSON.stringify(tree!.toJSON())).toContain('Time');
    const rows = tree!.root.findAllByType(ListTableRow);
    expect(rows[0].props.label).toBe('Status');
    expect(rows[0].props.value.props.children).toBe('Pending contact acceptance');
    expect(JSON.stringify(tree!.toJSON())).not.toContain('cashuBsynthetic-secret');
  });

  it('keeps received messages readable and copyable alongside the restored composer', async () => {
    const copy = jest.spyOn(Clipboard, 'setStringAsync').mockResolvedValue(true);
    usePeopleStore.getState().setContactStatus(bob, 'accepted');
    const message: ChatMessage = {
      id: 'incoming-message',
      conversation: bob,
      direction: 'incoming',
      createdAt: 1000,
      receivedAt: 1000,
      text: 'Keep this text',
      read: true,
      publication: 'sent',
      transport: 'nip17',
    };
    mockSavedMessages = [message];
    jest.mocked(nostrService.retryChat).mockResolvedValue(undefined);
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    const bubble = () =>
      tree.root
        .findAllByType('AppPressable' as any)
        .find((node) => node.props.accessibilityLabel?.startsWith('Keep this text.'))!;
    expect(tree.root.findAllByType('Input' as any)).toHaveLength(1);
    const row = (label: string) =>
      tree.root.findAllByType(ListTableRow).find((node) => node.props.label === label)!;
    await act(async () => bubble().props.onLongPress());
    expect(row('Retry message')).toBeUndefined();
    await act(async () => row('Select text').props.onPress());
    const selectionInput = tree.root.findByType('SelectionInput' as any);
    expect(selectionInput.props).toMatchObject({
      selectTextOnFocus: true,
      showSoftInputOnFocus: false,
      disallowInterruption: true,
      value: 'Keep this text',
    });
    await act(async () =>
      selectionInput.props.onSelectionChange({ nativeEvent: { selection: { start: 5, end: 9 } } }),
    );
    await act(async () =>
      tree.root
        .findAllByType('AppButton' as any)
        .find((node) => node.props.children === 'Copy selected text')!
        .props.onPress(),
    );
    expect(copy).toHaveBeenCalledWith('this');
    await act(async () =>
      tree.root
        .findAllByProps({ accessibilityLabel: 'Back to message actions' })[0]
        .props.onPress(),
    );
    await act(async () => row('Copy message').props.onPress());
    expect(copy).toHaveBeenCalledWith('Keep this text');
    await act(async () =>
      bubble().props.onAccessibilityAction({ nativeEvent: { actionName: 'longpress' } }),
    );
    await act(async () => row('Message details').props.onPress());
    expect(row('Message ID')).toBeDefined();
    await act(async () => bubble().props.onLongPress());
    expect(nostrService.retryChat).not.toHaveBeenCalled();
  });

  it('previews a retained ecash history token and replaces it with the message when present', async () => {
    usePeopleStore.getState().setContactStatus(bob, 'accepted');
    useNostrInboxStore.setState({ items: [] });
    const token = getEncodedTokenV3({
      mint: 'https://mint.example',
      unit: 'sat',
      proofs: [
        {
          id: '00' + 'ab'.repeat(7),
          amount: 8,
          secret: 'synthetic-preview-fixture',
          C: '02' + '11'.repeat(32),
        },
      ],
    });
    mockHistory = [
      {
        id: 'sent-token',
        type: 'send',
        mintUrl: 'https://mint.example',
        token,
        amount: 8,
        createdAt: Date.now(),
        metadata: { nostrPubkey: bob },
      },
    ];
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    const preview = tree.root
      .findAllByType('Text' as any)
      .find((node) => node.props.children === token)!;
    expect(preview.props).toMatchObject({ numberOfLines: 4, fontSize: 9 });
    mockHistory = [{ ...mockHistory[0], metadata: { nostrPubkey: bob, note: 'For dinner' } }];
    await act(async () => tree.update(<ConversationScreen />));
    expect(JSON.stringify(tree.toJSON())).toContain('For dinner');
    expect(JSON.stringify(tree.toJSON())).not.toContain(token);
  });

  it('formats payment cards in the selected primary and secondary currencies', async () => {
    useSettingsStore.setState({ primaryCurrency: 'FIAT' });
    useNostrInboxStore.setState((state) => ({
      items: state.items.map((item) => ({ ...item, amount: 100000 })),
    }));
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    expect(JSON.stringify(tree!.toJSON())).toMatch(/\$\s*60\.00/);
    expect(JSON.stringify(tree!.toJSON())).toContain('100,000 sat');
  });

  it('hides conversion amounts for None and restores the saved fiat preference', async () => {
    useSettingsStore.setState({ primaryCurrency: 'FIAT', secondaryCurrency: 'NONE' });
    useNostrInboxStore.setState((state) => ({
      items: state.items.map((item) => ({ ...item, amount: 100000 })),
    }));
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    expect(JSON.stringify(tree!.toJSON())).toContain('100,000 sat');
    expect(JSON.stringify(tree!.toJSON())).not.toMatch(/\$60\.00|rate unavailable/);
    await act(async () => useSettingsStore.setState({ secondaryCurrency: 'USD' }));
    expect(JSON.stringify(tree!.toJSON())).toMatch(/\$\s*60\.00/);
    expect(useSettingsStore.getState().primaryCurrency).toBe('FIAT');
  });

  it('uses neutral sent and received bubbles and cards with equal corners', async () => {
    usePeopleStore.getState().setContactStatus(bob, 'accepted');
    mockSavedMessages = [
      {
        id: 'outgoing-text',
        conversation: bob,
        direction: 'outgoing',
        createdAt: 1000,
        receivedAt: 1000,
        text: 'Text bubble',
        read: true,
        publication: 'sent',
        transport: 'nip17',
      },
      {
        id: 'outgoing-payment',
        conversation: bob,
        direction: 'outgoing',
        createdAt: 2000,
        receivedAt: 2000,
        text: '',
        read: true,
        publication: 'sent',
        transport: 'nip17',
        paymentId: 'payment',
        paymentAmount: 50,
        paymentType: 'token',
      },
    ];
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    const cards = tree!.root.findAllByType('AppPressable' as any);
    const text = cards.find((node) => node.props.accessibilityLabel?.startsWith('Text bubble.'))!;
    expect(text.props.bg).toBe('$gray2');
    expect(text.props.rounded).toBe(16);
    expect(text.props.borderBottomRightRadius).toBeUndefined();
    expect(text.props.borderBottomLeftRadius).toBeUndefined();
    expect(
      cards.find((node) => node.props.accessibilityLabel?.startsWith('Ecash,'))?.props.bg,
    ).toBe('$gray2');
    expect(
      cards.some(
        (node) =>
          node.props.accessibilityLabel?.includes('Show payment details') &&
          node.props.bg === '$gray2',
      ),
    ).toBe(true);
  });

  it('offers Add contact instead of Accept/Block when initiating a new conversation', async () => {
    useNostrInboxStore.setState({ items: [] });
    usePeopleStore.getState().savePerson({ npub: bob, hasIncomingActivity: false });
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    const buttons = () => tree!.root.findAllByType('AppButton' as any);
    expect(buttons().some((node) => node.props.children === 'Accept')).toBe(false);
    expect(buttons().some((node) => node.props.children === 'Reject and block')).toBe(false);
    expect(
      tree!.root
        .findAllByType('AppIconButton' as any)
        .some((node) => node.props.accessibilityLabel === 'Conversation state preview'),
    ).toBe(false);
    const close = tree!.root
      .findAllByType('AppIconButton' as any)
      .find((node) => node.props.accessibilityLabel === 'Back')!;
    expect(close.props).toMatchObject({
      size: 'xxsmall',
      shape: 'circular',
      emphasis: 'secondary',
      iconSize: 22,
    });
    close.props.onPress();
    expect(mockBack).toHaveBeenCalledTimes(1);
    mockCanGoBack = false;
    close.props.onPress();
    expect(mockReplace).toHaveBeenCalledWith('/(tabs)/people');
    await act(async () =>
      buttons()
        .find((node) => node.props.children === 'Add contact')!
        .props.onPress(),
    );
    expect(usePeopleStore.getState().people[bob].contactStatus).toBe('accepted');
    expect(tree!.root.findAllByType('Input' as any)).toHaveLength(1);
    const send = tree!.root
      .findAllByType('AppButton' as any)
      .find((node) => node.props.accessibilityLabel === 'Send')!;
    expect(send.props.disabled).toBe(false);
    expect(send.props).toMatchObject({ size: 'small', variant: 'default', emphasis: 'secondary' });
  });

  it('anchors the latest activity on keyboard resize without pulling readers away from older messages', async () => {
    const scrollToEnd = jest.fn();
    await act(async () => {
      tree = create(<ConversationScreen />, {
        createNodeMock: (element) => (element.type === 'ScrollView' ? { scrollToEnd } : null),
      });
    });
    expect(tree.root.findAllByType('ControlledKeyboardAvoidingView' as any)).toHaveLength(1);
    const scroll = tree!.root.findByType('ScrollView' as any);
    expect(scroll.props.initialScrollAtEnd).toBe(true);
    await act(async () => scroll.props.onLayout());
    expect(scrollToEnd).toHaveBeenCalledWith({ animated: false });
    scrollToEnd.mockClear();
    await act(async () =>
      scroll.props.onScroll({
        nativeEvent: {
          contentOffset: { y: 200 },
          contentSize: { height: 3000 },
          layoutMeasurement: { height: 600 },
        },
      }),
    );
    await act(async () => scroll.props.onLayout());
    expect(scrollToEnd).not.toHaveBeenCalled();
    await act(async () =>
      scroll.props.onScroll({
        nativeEvent: {
          contentOffset: { y: 2400 },
          contentSize: { height: 3000 },
          layoutMeasurement: { height: 600 },
        },
      }),
    );
    await act(async () => scroll.props.onLayout());
    expect(scrollToEnd).toHaveBeenCalledWith({ animated: false });
  });

  it('offers new messages without moving a reader, and jumps only on request', async () => {
    useNostrInboxStore.setState({ items: [] });
    mockSavedMessages = [
      {
        id: 'first',
        conversation: bob,
        direction: 'incoming',
        createdAt: 1000,
        receivedAt: 1000,
        text: 'First',
        read: true,
        publication: 'sent',
        transport: 'nip17',
      },
    ];
    const scrollToEnd = jest.fn();
    await act(async () => {
      tree = create(<ConversationScreen />, {
        createNodeMock: (element) => (element.type === 'ScrollView' ? { scrollToEnd } : null),
      });
    });
    const scroll = tree.root.findByType('ScrollView' as any);
    await act(async () =>
      scroll.props.onScroll({
        nativeEvent: {
          contentOffset: { y: 200 },
          contentSize: { height: 3000 },
          layoutMeasurement: { height: 600 },
        },
      }),
    );
    scrollToEnd.mockClear();
    await act(async () => {
      mockSavedMessages = [
        ...mockSavedMessages,
        { ...mockSavedMessages[0], id: 'second', createdAt: 2000, text: 'Second' },
      ];
      useMessageStore.setState({ revision: 1 });
    });
    const jump = tree.root
      .findAllByType('AppIconButton' as any)
      .find((node) => node.props.accessibilityLabel === 'Jump to latest activity')!;
    expect(jump.props.accessibilityHint).toBe('New activity available');
    expect(jump.parent?.parent?.props).toMatchObject({
      position: 'absolute',
      bottom: 16,
      right: 16,
    });
    expect(jump.props.shape).toBe('circular');
    expect(jump.props.children).toBeUndefined();
    expect(scrollToEnd).not.toHaveBeenCalled();
    await act(async () => jump.props.onPress());
    expect(scrollToEnd).toHaveBeenCalledWith({ animated: true });
    expect(
      tree.root.findAllByProps({ accessibilityLabel: 'Jump to latest activity' }),
    ).toHaveLength(0);
  });

  it('loads the latest 50 mixed activities first and loads older items on upward scroll', async () => {
    usePeopleStore.getState().setContactStatus(bob, 'accepted');
    const scrollTo = jest.fn();
    const frames: FrameRequestCallback[] = [];
    jest.mocked(requestAnimationFrame).mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });
    const noon = new Date().setHours(12, 0, 0, 0);
    useNostrInboxStore.setState((state) => ({
      items: state.items.map((item) => ({ ...item, receivedAt: noon - 80000 })),
    }));
    mockHistory = Array.from({ length: 60 }, (_, index) => ({
      id: `history-${index}`,
      type: 'send',
      amount: index,
      createdAt: noon - (60 - index) * 1000,
      metadata: { nostrPubkey: bob },
    }));
    await act(async () => {
      tree = create(<ConversationScreen />, {
        createNodeMock: (element) =>
          element.type === 'ScrollView' ? { scrollTo, scrollToEnd: jest.fn() } : null,
      });
    });
    const cards = () =>
      tree!.root
        .findAllByType('AppPressable' as any)
        .filter((node) => node.props.accessibilityLabel?.includes('Show payment details'));
    expect(cards()).toHaveLength(50);
    expect(cards()[0].props.accessibilityLabel).toContain('10 sat');
    expect(cards()[49].props.accessibilityLabel).toContain('59 sat');
    expect(cards()[0].props.width).toBeUndefined();
    expect(cards()[0].props.minWidth).toBeUndefined();
    const scroll = tree!.root.findByType('ScrollView' as any);
    await act(async () =>
      scroll.props.onScroll({
        nativeEvent: {
          contentOffset: { y: 0 },
          contentSize: { height: 3000 },
          layoutMeasurement: { height: 600 },
        },
      }),
    );
    expect(cards()).toHaveLength(50);
    await act(async () => scroll.props.onScrollBeginDrag());
    await act(async () =>
      scroll.props.onScroll({
        nativeEvent: {
          contentOffset: { y: 20 },
          contentSize: { height: 3000 },
          layoutMeasurement: { height: 600 },
        },
      }),
    );
    expect(cards()).toHaveLength(62);
    await act(async () =>
      tree!.root.findByType('ScrollView' as any).props.onContentSizeChange(320, 3500),
    );
    await act(async () => {
      for (const frame of frames) frame(0);
    });
    expect(scroll.props.maintainVisibleContentPosition).toBe(true);
    expect(scrollTo).not.toHaveBeenCalled();
    const labels = tree!.root
      .findAllByType('Text' as any)
      .filter((node) => node.props.children === 'Today');
    expect(labels).toHaveLength(1);
  });

  it('recognizes a Lightning invoice as an auto-width payment card and opens review only on explicit action', async () => {
    usePeopleStore.getState().setContactStatus(bob, 'accepted');
    mockSavedMessages = [
      {
        id: 'invoice',
        conversation: bob,
        direction: 'incoming',
        text: 'lightning:lnbc210n1ptestinvoice',
        createdAt: Date.now(),
        receivedAt: Date.now(),
        read: true,
        publication: 'sent',
        transport: 'nip17',
      },
    ];
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    const card = tree!.root
      .findAllByType('AppPressable' as any)
      .find((node) => node.props.accessibilityLabel?.startsWith('Lightning'))!;
    expect(card.props.width).toBeUndefined();
    expect(JSON.stringify(tree!.toJSON())).toContain('lnbc210n1ptestinvoice');
    expect(card.props.bg).toBe('$gray2');
    await act(async () => card.props.onPress());
    await act(async () =>
      tree!.root
        .findAllByType(ListTableRow)
        .find((node) => node.props.label === 'Review payment')!
        .props.onPress(),
    );
    expect(useWalletStore.getState().setScannerResult).toHaveBeenCalledWith(
      'lnbc210n1ptestinvoice',
    );
    expect(mockPush).toHaveBeenCalledWith('/(modals)/melt');
  });

  it('deleting a contact preserves activity and requires acceptance again, even in Everyone mode', async () => {
    usePeopleStore.getState().setContactStatus(bob, 'accepted');
    useNostrReceiveSettingsStore.getState().setPolicy('everyone');
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    const header = tree!.root
      .findAllByType('AppPressable' as any)
      .find((node) => node.props.accessibilityLabel === 'Contact details for Bob')!;
    await act(async () => header.props.onPress());
    const remove = tree!.root
      .findAllByType(ListTableRow)
      .find((node) => node.props.label === 'Delete contact')!;
    await act(async () => remove.props.onPress());
    const confirm = alert.mock.calls[0][2]!.find((button) => button.text === 'Delete contact')!;
    await act(async () => confirm.onPress!());
    applyIncomingContactPolicy(bob);
    expect(usePeopleStore.getState().people[bob]).toMatchObject({
      contactStatus: 'unaccepted',
      requiresAcceptance: true,
    });
    expect(useNostrInboxStore.getState().items).toHaveLength(2);
    expect(tree!.root.findAllByType('Input' as any)).toHaveLength(0);
  });

  it('uses distinct payment icons and an adjacent secondary Pay action for incoming requests', async () => {
    usePeopleStore.getState().setContactStatus(bob, 'accepted');
    useNostrInboxStore.setState((state) => ({
      items: state.items.map((item) =>
        item.id === 'offer-1' ? { ...item, type: 'request', tokenString: 'creq-synthetic' } : item,
      ),
    }));
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    const paymentLabels = tree.root.findAllByType('Text' as any).map((node) => node.props.children);
    expect(paymentLabels).toEqual(expect.arrayContaining(['Ecash token', 'Ecash request']));
    const pay = tree!.root
      .findAllByType('AppButton' as any)
      .find((node) => node.props.accessibilityLabel === 'Pay Ecash request')!;
    expect(pay.props).toMatchObject({ variant: 'default', emphasis: 'primary', disabled: false });
    expect(mockPush).not.toHaveBeenCalled();
    await act(async () => pay.props.onPress());
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/(modals)/send',
      params: { paymentRequest: 'creq-synthetic', inboxItemId: 'offer-1' },
    });
    expect(useNostrInboxStore.getState().items[0].status).not.toBe('claimed');
  });

  it('does not enable adjacent Pay before acceptance or show it on completed requests', async () => {
    useNostrInboxStore.setState((state) => ({
      items: state.items.map((item) => ({ ...item, type: 'request' })),
    }));
    await act(async () => {
      tree = create(<ConversationScreen />);
    });
    const pay = tree!.root
      .findAllByType('AppButton' as any)
      .find((node) => node.props.accessibilityLabel === 'Pay Ecash request')!;
    expect(pay.props.disabled).toBe(true);
    await act(async () => pay.props.onPress());
    expect(mockPush).not.toHaveBeenCalled();
    await act(async () => {
      useNostrInboxStore.setState((state) => ({
        items: state.items.map((item) => ({ ...item, status: 'claimed' })),
      }));
    });
    expect(
      tree!.root
        .findAllByType('AppButton' as any)
        .some((node) => node.props.accessibilityLabel === 'Pay Ecash request'),
    ).toBe(false);
  });
});
