import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { AppButton } from '~/shared/ui/AppButton';
import { AppIconButton } from '~/shared/ui/AppIconButton';
import { HeaderIconButton } from '~/shared/ui/HeaderIconButton';
import { buttonThemes } from '~/tamagui.config';
import { defaultConfig } from '@tamagui/config/v5';
import { getBUITheme } from '~/shared/ui/BUI/theme';
import { processColor } from 'react-native';
import { hapticService } from '~/services/platform/hapticService';

jest.mock('~/services/platform/hapticService', () => ({
  hapticService: { selection: jest.fn() },
}));

let mockTheme: Record<string, { val: string }>;
let mockReducedMotion = false;
jest.mock('~/shared/hooks/useReducedMotion', () => ({
  useReducedMotion: () => mockReducedMotion,
}));
jest.mock('tamagui', () => ({
  Button: 'Button',
  Text: 'Text',
  XStack: 'XStack',
  createFont: (value: unknown) => value,
  createTamagui: (value: unknown) => value,
  useTheme: () => mockTheme,
  getVariableValue: (value: unknown) => value,
}));
jest.mock('@tamagui/animations-react-native', () => ({ createAnimations: jest.fn() }));
jest.mock('~/shared/ui/Spinner', () => ({ Spinner: 'Spinner' }));

beforeEach(() => {
  jest.clearAllMocks();
  mockReducedMotion = false;
  mockTheme = Object.fromEntries(
    Object.entries({ ...buttonThemes.light, blue10: defaultConfig.themes.light.blue10 }).map(
      ([key, val]) => [key, { val }],
    ),
  );
});

async function render(
  props: Partial<Extract<React.ComponentProps<typeof AppButton>, { iconOnly?: false }>> = {},
) {
  let tree!: ReactTestRenderer;
  await act(async () => {
    tree = create(
      <AppButton size="medium" {...props}>
        Submit example
      </AppButton>,
    );
  });
  return tree;
}

it.each([{ disabled: true }, { loading: true }, { loading: true, disabled: true }])(
  'blocks presses and exposes state: %j',
  async (state) => {
    const onPress = jest.fn();
    const tree = await render({ ...state, onPress, haptic: true });
    const button = tree.root.findByType('Button' as any);
    button.props.onPress({});
    expect(onPress).not.toHaveBeenCalled();
    expect(hapticService.selection).not.toHaveBeenCalled();
    expect(button.props.accessibilityState).toEqual({ disabled: true, busy: !!state.loading });
    await act(async () => tree.unmount());
  },
);

it('ticks once for an explicit action before its handler, leaving other buttons quiet', async () => {
  const onPress = jest.fn(() => expect(hapticService.selection).toHaveBeenCalledTimes(1));
  const tree = await render({ haptic: true, onPress });
  tree.root.findByType('Button' as any).props.onPress({});
  expect(onPress).toHaveBeenCalledTimes(1);
  await act(async () => tree.unmount());
  jest.clearAllMocks();
  const quiet = await render({ onPress: jest.fn() });
  quiet.root.findByType('Button' as any).props.onPress({});
  expect(hapticService.selection).not.toHaveBeenCalled();
  await act(async () => quiet.unmount());
  const inert = await render({ haptic: true });
  inert.root.findByType('Button' as any).props.onPress({});
  expect(hapticService.selection).not.toHaveBeenCalled();
  await act(async () => inert.unmount());
});

it('centers only the loader, preserves label geometry, and restores icons after loading', async () => {
  const Icon = () => null;
  const onPress = jest.fn();
  const tree = await render({ icon: Icon, iconAfter: Icon, loading: true, onPress });
  expect(tree.root.findByType('Text' as any).props.children).toBe('Submit example');
  expect(tree.root.findByType('Text' as any).parent!.props).toMatchObject({
    opacity: 0,
    'aria-hidden': true,
    accessibilityElementsHidden: true,
  });
  expect(tree.root.findAllByType(Icon)).toHaveLength(0);
  expect(tree.root.findByType('Spinner' as any).props).toMatchObject({
    width: 20,
    height: 20,
  });
  expect(tree.root.findAllByType('Spinner' as any)).toHaveLength(1);
  expect(tree.root.findByType('Spinner' as any).parent!.props).toMatchObject({
    position: 'absolute',
    inset: 0,
    items: 'center',
    justify: 'center',
  });
  await act(async () =>
    tree.update(
      <AppButton loading loadingText="Preparing…">
        Submit example
      </AppButton>,
    ),
  );
  expect(tree.root.findByType('Text' as any).props.children).toBe('Submit example');
  expect(tree.root.findByType('Button' as any).props.accessibilityLabel).toBe('Preparing…');
  await act(async () =>
    tree.update(
      <AppButton size="medium" icon={Icon} iconAfter={Icon} onPress={onPress}>
        Submit example
      </AppButton>,
    ),
  );
  expect(tree.root.findAllByType('Spinner' as any)).toHaveLength(0);
  expect(tree.root.findByType('Text' as any).parent!.props.opacity).toBe(1);
  expect(tree.root.findAllByType(Icon)).toHaveLength(2);
  for (const icon of tree.root.findAllByType(Icon)) {
    expect(icon.parent!.props).toMatchObject({
      width: 20,
      height: 20,
      flexShrink: 0,
      items: 'center',
      justify: 'center',
    });
  }
  tree.root.findByType('Button' as any).props.onPress({});
  expect(onPress).toHaveBeenCalledTimes(1);
  await act(async () => tree.unmount());
});

it.each([
  ['xxsmall', 18],
  ['xsmall', 18],
  ['small', 18],
  ['medium', 24],
  ['large', 16],
] as const)('keeps the control radius consistent for %s buttons', async (size, radius) => {
  const tree = await render({ size });
  expect(tree.root.findByType('Button' as any).props.rounded).toBe(radius);
  await act(async () => tree.unmount());
});

it('centers an icon-only loading spinner and keeps its accessible name', async () => {
  const Icon = () => null;
  let tree!: ReactTestRenderer;
  await act(async () => {
    tree = create(
      <AppButton
        iconOnly
        icon={Icon}
        shape="circular"
        size="small"
        accessibilityLabel="Scan QR code"
        loading
      />,
    );
  });
  const button = tree.root.findByType('Button' as any);
  expect(button.props).toMatchObject({
    width: 40,
    minHeight: 40,
    rounded: 20,
    accessibilityLabel: 'Scan QR code',
  });
  expect(tree.root.findAllByType('Text' as any)).toHaveLength(0);
  expect(tree.root.findAllByType(Icon)).toHaveLength(0);
  expect(tree.root.findAllByType('Spinner' as any)).toHaveLength(1);
  await act(async () => tree.unmount());
});

it.each([
  ['xxsmall', 32, 14],
  ['xsmall', 36, 16],
  ['small', 40, 18],
  ['medium', 48, 20],
  ['large', 56, 24],
] as const)(
  'uses compact geometry and a 48 point touch target for %s icon actions',
  async (size, dimension, iconSize) => {
    const Icon = (_props: { size?: number }) => null;
    const ref = React.createRef<React.ComponentRef<typeof AppIconButton>>();
    const onPress = jest.fn();
    let tree!: ReactTestRenderer;
    mockReducedMotion = true;
    await act(async () => {
      tree = create(
        <AppIconButton
          ref={ref}
          icon={Icon}
          size={size}
          accessibilityLabel="Scan"
          onPress={onPress}
        />,
        {
          createNodeMock: (element) => (element.type === 'Button' ? { marker: 'button' } : null),
        },
      );
    });
    const button = tree.root.findByType('Button' as any);
    expect(ref.current).toEqual({ marker: 'button' });
    expect(button.props).toMatchObject({ width: dimension, minHeight: dimension, px: 4, py: 4 });
    expect(button.props.hitSlop.top * 2 + dimension).toBeGreaterThanOrEqual(48);
    expect(tree.root.findByType(Icon).props.size).toBe(iconSize);
    expect(tree.root.findAllByType('Text' as any)).toHaveLength(0);
    await act(async () =>
      tree.update(
        <AppIconButton
          icon={Icon}
          size={size}
          accessibilityLabel="Scan"
          onPress={onPress}
          loading
        />,
      ),
    );
    tree.root.findByType('Button' as any).props.onPress({});
    expect(onPress).not.toHaveBeenCalled();
    expect(tree.root.findByType('Spinner' as any).props).toMatchObject({
      size: iconSize,
      reduceMotion: true,
    });
    await act(async () => tree.unmount());
  },
);

it('normalizes element icon geometry without losing stroke details and honors layout width', async () => {
  const Icon = (_props: { size?: number; color?: string; strokeWidth?: number }) => null;
  const tree = await render({ width: 220, icon: <Icon size={32} color="red" strokeWidth={3} /> });
  expect(tree.root.findByType(Icon).props).toMatchObject({
    size: 20,
    color: '#FFFFFF',
    strokeWidth: 3,
  });
  expect(tree.root.findByType('Button' as any).props.width).toBe(220);
  await act(async () =>
    tree.update(
      <AppButton fullWidth width={220}>
        Submit example
      </AppButton>,
    ),
  );
  expect(tree.root.findByType('Button' as any).props.width).toBe('100%');
  await act(async () => tree.unmount());
});

it('supports a smaller icon without shrinking the icon button touch target', async () => {
  const Icon = (_props: { size?: number }) => null;
  let tree!: ReactTestRenderer;
  await act(async () => {
    tree = create(
      <AppIconButton
        size="xsmall"
        iconSize={14}
        icon={<Icon size={30} />}
        accessibilityLabel="Edit mint name"
      />,
    );
  });
  expect(tree.root.findByType(Icon).props.size).toBe(14);
  const button = tree.root.findByType('Button' as any);
  expect(button.props.minHeight).toBe(36);
  expect(button.props.hitSlop.top * 2 + button.props.minHeight).toBe(48);
  await act(async () => tree.unmount());
});

it('uses 22-point header glyphs without shrinking the touch target or bypassing disabled state', async () => {
  const Icon = (_props: { size?: number }) => null;
  const onPress = jest.fn();
  let tree!: ReactTestRenderer;
  await act(async () => {
    tree = create(
      <HeaderIconButton
        icon={<Icon size={36} />}
        accessibilityLabel="Back"
        disabled
        onPress={onPress}
      />,
    );
  });
  expect(tree.root.findByType(Icon).props.size).toBe(22);
  const button = tree.root.findByType('Button' as any);
  expect(button.props.hitSlop.top * 2 + button.props.minHeight).toBeGreaterThanOrEqual(48);
  expect(button.props.hitSlop.left * 2 + button.props.minWidth).toBeGreaterThanOrEqual(48);
  button.props.onPress({});
  expect(onPress).not.toHaveBeenCalled();
  await act(async () => tree.unmount());
});

it.each([
  ['xxsmall', 14],
  ['xsmall', 16],
  ['small', 18],
  ['medium', 20],
  ['large', 24],
] as const)('uses proportional glyphs for %s ghost icon buttons', async (size, iconSize) => {
  const Icon = (_props: { size?: number }) => null;
  let tree!: ReactTestRenderer;
  await act(async () => {
    tree = create(
      <AppIconButton size={size} emphasis="ghost" icon={Icon} accessibilityLabel="Go back" />,
    );
  });
  expect(tree.root.findByType(Icon).props.size).toBe(iconSize);
  const button = tree.root.findByType('Button' as any);
  expect(button.props.hitSlop.top * 2 + button.props.minHeight).toBeGreaterThanOrEqual(48);
  await act(async () => tree.unmount());
});

it('resolves the current theme, preserves loading colors and removes reduced-motion scaling', async () => {
  mockTheme = Object.fromEntries(
    Object.entries(buttonThemes.dark).map(([key, val]) => [key, { val }]),
  );
  const tree = await render({ variant: 'default', loading: true, disabled: true });
  expect(tree.root.findByType('Button' as any).props.backgroundColor).toBe('#FFFFFF');
  expect(tree.root.findByType('Text' as any).props.color).toBe('#000000');
  mockReducedMotion = true;
  await act(async () => tree.update(<AppButton size="xxsmall">Submit example</AppButton>));
  const button = tree.root.findByType('Button' as any);
  expect(button.props.pressStyle.scale).toBe(1);
  expect(button.props.hitSlop.top * 2 + button.props.minHeight).toBe(48);
  await act(async () => tree.unmount());
});

it.each(['light', 'dark'] as const)(
  'keeps explicit accent buttons monochrome in the %s wallet theme',
  async (appearance) => {
    mockTheme = Object.fromEntries(
      Object.entries(buttonThemes[appearance]).map(([key, val]) => [key, { val }]),
    );
    const tree = await render();
    expect(tree.root.findByType('Button' as any).props.backgroundColor).toBe(
      appearance === 'light' ? '#000000' : '#FFFFFF',
    );
    for (const state of [{}, { disabled: true }, { loading: true, disabled: true }]) {
      await act(async () =>
        tree.update(
          <AppButton variant="accent" {...state}>
            Accent
          </AppButton>,
        ),
      );
      expect(tree.root.findByType('Button' as any).props.backgroundColor).toBe(
        state.disabled && !('loading' in state)
          ? getBUITheme(appearance).raised
          : getBUITheme(appearance).primary,
      );
      expect(tree.root.findByType('Text' as any).props.color).toBe(
        state.disabled && !('loading' in state)
          ? getBUITheme(appearance).disabledForeground
          : getBUITheme(appearance).primaryForeground,
      );
      if ('loading' in state) {
        expect(tree.root.findByType('Spinner' as any).props.color).toBe(
          getBUITheme(appearance).primaryForeground,
        );
      }
    }
    await act(async () => tree.unmount());
  },
);

it.each(['light', 'dark'] as const)(
  'mutes disabled labels and icons across button styles in %s',
  async (appearance) => {
    mockTheme = Object.fromEntries(
      Object.entries(buttonThemes[appearance]).map(([key, val]) => [key, { val }]),
    );
    const c = getBUITheme(appearance);
    const Icon = (_props: { size: number; color: string }) => null;
    const tree = await render();
    for (const variant of ['default', 'accent', 'critical', 'warning'] as const) {
      for (const emphasis of ['primary', 'secondary', 'ghost', 'text'] as const) {
        await act(async () =>
          tree.update(
            <AppButton
              variant={variant}
              emphasis={emphasis}
              disabled
              icon={Icon}
              iconAfter={Icon}
              textColor="#FF0000"
            >
              Disabled
            </AppButton>,
          ),
        );
        expect(tree.root.findByType('Text' as any).props.color).toBe(c.disabledForeground);
        expect(tree.root.findAllByType(Icon).map((icon) => icon.props.color)).toEqual([
          c.disabledForeground,
          c.disabledForeground,
        ]);
        const button = tree.root.findByType('Button' as any);
        expect(button.props.backgroundColor).toBe(
          emphasis === 'primary' ? c.raised : emphasis === 'secondary' ? c.surface : 'transparent',
        );
        expect(button.props.hoverStyle).toEqual({});
        expect(button.props.pressStyle).toEqual({});
      }
    }
    await act(async () => tree.unmount());
  },
);

it('keeps Ghost touch feedback distinct from background-free Text actions', async () => {
  const tree = await render({ emphasis: 'ghost' });
  let button = tree.root.findByType('Button' as any);
  expect(button.props.backgroundColor).toBe('transparent');
  expect(button.props.pressStyle.backgroundColor).not.toBe('transparent');
  await act(async () =>
    tree.update(
      <AppButton emphasis="text" textColor="#7654CC">
        View
      </AppButton>,
    ),
  );
  button = tree.root.findByType('Button' as any);
  expect(button.props.backgroundColor).toBe('transparent');
  expect(button.props.hoverStyle.backgroundColor).toBe('transparent');
  expect(button.props.pressStyle.backgroundColor).toBe('transparent');
  expect(tree.root.findByType('Text' as any).props).toMatchObject({
    color: '#7654CC',
    textDecorationLine: 'none',
  });
  await act(async () => tree.unmount());
});

const luminance = (color: string) => {
  const parsed = processColor(color);
  if (typeof parsed !== 'number') throw new Error(`Invalid palette color: ${color}`);
  const values = [16, 8, 0].map((shift) => {
    const value = ((parsed >>> shift) & 255) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return values[0] * 0.2126 + values[1] * 0.7152 + values[2] * 0.0722;
};
it.each(['light', 'dark'] as const)('uses the BUI reference palettes in %s', (appearance) => {
  const palette: Record<string, string> = buttonThemes[appearance];
  const bui = getBUITheme(appearance);
  expect(palette.buttonDefaultPrimary).toBe(bui.buttons.Primary[0]);
  expect(palette.buttonDefaultPrimaryPress).toBe(bui.buttons.Primary[2]);
  expect(palette.buttonDefaultPrimaryText).toBe(bui.buttons.Primary[3]);
  expect(palette.buttonDisabled).toBe(bui.buttons.Primary[1]);
  expect(palette.buttonDefaultSecondary).toBe(bui.secondaryButton[0]);
  expect(palette.buttonSecondaryDisabled).toBe(bui.secondaryButton[1]);
  expect(palette.buttonCriticalPrimary).toBe(bui.buttons.Red[0]);
  expect(palette.buttonWarningPrimary).toBe(bui.buttons.Orange[0]);
});

it('maintains readable contrast for semantic supporting actions', () => {
  for (const palette of Object.values(buttonThemes)) {
    for (const variant of ['Critical', 'Warning']) {
      for (const state of ['', 'Hover', 'Press']) {
        const prefix = `button${variant}Secondary`;
        const background = luminance(palette[`${prefix}${state}`]);
        const foreground = luminance(palette[`${prefix}Text`]);
        expect(
          (Math.max(background, foreground) + 0.05) / (Math.min(background, foreground) + 0.05),
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  }
});

it('defaults standalone actions to large full width and honors paired and inline layouts', async () => {
  let tree!: ReactTestRenderer;
  await act(async () => {
    tree = create(<AppButton>Continue</AppButton>);
  });
  expect(tree.root.findByType('Button' as any).props).toMatchObject({
    width: '100%',
    minHeight: 56,
    rounded: 16,
  });
  await act(async () => {
    tree.update(<AppButton flex={1}>Confirm</AppButton>);
  });
  expect(tree.root.findByType('Button' as any).props.width).toBeUndefined();
  await act(async () => {
    tree.update(<AppButton fullWidth={false}>Add</AppButton>);
  });
  expect(tree.root.findByType('Button' as any).props.width).toBeUndefined();
  await act(async () => {
    tree.update(<AppButton emphasis="text">Skip</AppButton>);
  });
  expect(tree.root.findByType('Button' as any).props.width).toBeUndefined();
  await act(async () => tree.unmount());
});
