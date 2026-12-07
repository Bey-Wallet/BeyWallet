import { defaultConfig } from '@tamagui/config/v5';

/** Blue accent for opt-in buttons and informational highlights. */
export const appAccent = {
  background: '#4EA8FF',
  pressed: '#3F91E0',
  disabled: '#355F85',
  foreground: '#FFFFFF',
  text: { light: '#1767AE', dark: '#4EA8FF' },
} as const;

/** Semantic colors shared by the native and Tamagui surfaces. */
export const appColors = {
  dark: {
    canvas: '#000000',
    sheet: '#0D0D0F',
    surface: '#17171A',
    raised: '#222224',
    pressed: '#2F2F33',
    text: '#D9D9D9',
    secondaryText: '#8D8D93',
    tertiaryText: '#4E4E52',
    icon: '#FFFFFF',
    accent: '#FFFFFF',
    onAccent: '#000000',
    accentHover: '#EBEBEB',
    accentPress: '#D9D9D9',
    accentDisabled: '#4E4E52',
    alternateCanvas: '#000000',
    alternateSurface: '#17171A',
    transparentCanvas: '#000000F5',
    highlighted: '#FFFFFF0A',
    overlayStrong: '#0F0F0FB8',
    overlayLight: '#0F0F0F7A',
    overlayExtraLight: '#0F0F0F3D',
    secondaryButtonDisabled: '#17171A',
    ghostButtonHighlighted: '#2A2A2E',
    buttonForeground: '#FFFFFF',
    inactiveTab: '#8D8D93',
    positive: '#39CC83',
    negative: '#FF4766',
    warning: '#F5A73B',
    separator: '#FFFFFF14',
    alternateSeparator: '#FFFFFF14',
    field: '#17171A',
    fieldError: '#FF476614',
    offlineAmountLower: '#A82B40',
    offlineAmountHigher: '#245BC5',
    offlineAmountForeground: '#FFFFFF',
  },
  light: {
    canvas: '#FFFFFF',
    sheet: '#FFFFFF',
    surface: defaultConfig.themes.light.gray2,
    raised: defaultConfig.themes.light.gray3,
    pressed: defaultConfig.themes.light.gray4,
    text: '#000000',
    secondaryText: '#6B6B73',
    tertiaryText: '#8D8D95',
    icon: '#000000',
    accent: '#000000',
    onAccent: '#FFFFFF',
    accentHover: '#17171A',
    accentPress: '#2F2F33',
    accentDisabled: '#B9B9BE',
    alternateCanvas: '#FFFFFF',
    alternateSurface: defaultConfig.themes.light.gray2,
    transparentCanvas: '#FFFFFFF5',
    highlighted: '#00000008',
    overlayStrong: '#141414B8',
    overlayLight: '#1414147A',
    overlayExtraLight: '#1414143D',
    secondaryButtonDisabled: defaultConfig.themes.light.gray2,
    ghostButtonHighlighted: defaultConfig.themes.light.gray4,
    buttonForeground: '#000000',
    inactiveTab: '#8D8D95',
    positive: '#25B86F',
    negative: '#FF3B30',
    warning: '#F5A73B',
    separator: '#00000014',
    alternateSeparator: '#0000000F',
    field: defaultConfig.themes.light.gray2,
    fieldError: '#FF3B3014',
    offlineAmountLower: '#B42335',
    offlineAmountHigher: '#2056BA',
    offlineAmountForeground: '#FFFFFF',
  },
} as const;

export const appRadii = {
  tiny: 4,
  small: 8,
  control: 12,
  card: 16,
  sheet: 20,
  pill: 1000,
} as const;
export const appSpacing = {
  tiny: 2,
  small: 4,
  compact: 8,
  gap: 12,
  page: 16,
  group: 24,
  section: 32,
  large: 32,
} as const;
export const appDimensions = { action: 32, row: 56, bar: 64, touchTarget: 48 } as const;
export const appBorders = { outline: 1, separator: 2, focus: 2, focusOffset: 2 } as const;
/** Solid action badges intentionally keep their contrast pairs in both themes. */
export const appActionIconColors = {
  ecash: { background: '#22C55E', foreground: '#000000' },
  bitcoin: { background: '#F7931A', foreground: '#000000' },
  lightning: { background: '#FACC15', foreground: '#000000' },
  invoice: { background: '#2563EB', foreground: '#FFFFFF' },
  lightningPay: { background: '#2563EB', foreground: '#FFFFFF' },
  onchainPay: { background: '#4338CA', foreground: '#FFFFFF' },
  nfc: { background: '#7C3AED', foreground: '#FFFFFF' },
  pos: { background: '#DB2777', foreground: '#FFFFFF' },
  addresses: { background: '#06B6D4', foreground: '#000000' },
  lightningAddress: { background: '#0F766E', foreground: '#FFFFFF' },
} as const;

export const appIconSizes = { header: 22, navigation: 24, list: 20, navigationCue: 18 } as const;

/** Existing control geometry, shared by components and the in-app catalog. */
export const appButtonSizes = {
  xxsmall: { height: 32, icon: 14, text: 'label3' },
  xsmall: { height: 36, icon: 16, text: 'label2' },
  small: { height: 40, icon: 18, text: 'label2' },
  medium: { height: 48, icon: 20, text: 'label1' },
  large: { height: 56, icon: 24, text: 'label1' },
} as const;

export const appButtonStates = {
  pressedScale: 0.98,
  hoverOpacity: 0.85,
  pressOpacity: 0.65,
  disabledTextOpacity: 0.4,
} as const;

/** Preserve existing motion; the spinner keeps its own established implementation. */
export const appMotion = {
  duration: { switch: 140, sheet: 250 },
  animations: {
    bouncy: { type: 'spring', damping: 10, mass: 0.9, stiffness: 100 },
    lazy: { type: 'timing', duration: 300 },
    quick: { type: 'spring', damping: 20, mass: 1, stiffness: 250 },
  },
} as const;

/** Match Home's -2.8 tracking at 44 points, proportionally across large amounts. */
export const getAmountLetterSpacing = (fontSize: number) => -2.8 * (fontSize / 44);

/** Committed typography reduced by 10%, rounded to whole points; control/icon geometry is unchanged. */
export const appTypography = {
  display: {
    fontFamily: '$display',
    fontSize: 44,
    lineHeight: 56,
    fontWeight: '500',
    letterSpacing: getAmountLetterSpacing(44),
  },
  amount: {
    fontFamily: '$display',
    fontSize: 44,
    lineHeight: 56,
    fontWeight: '500',
    letterSpacing: getAmountLetterSpacing(44),
  },
  amountSmall: {
    fontFamily: '$display',
    fontSize: 25,
    lineHeight: 32,
    fontWeight: '500',
    letterSpacing: getAmountLetterSpacing(25),
  },
  title1: {
    fontFamily: '$display',
    fontSize: 29,
    lineHeight: 36,
    fontWeight: '600',
    letterSpacing: -0.45,
  },
  title2: { fontSize: 22, lineHeight: 29, fontWeight: '600', letterSpacing: -0.3 },
  title3: { fontSize: 18, lineHeight: 25, fontWeight: '600', letterSpacing: -0.2 },
  label1: { fontSize: 14, lineHeight: 22, fontWeight: '500', letterSpacing: -0.1 },
  label2: { fontSize: 13, lineHeight: 18, fontWeight: '500', letterSpacing: -0.05 },
  label3: { fontSize: 11, lineHeight: 14, fontWeight: '500', letterSpacing: 0 },
  body1: { fontSize: 14, lineHeight: 22, fontWeight: '400', letterSpacing: -0.1 },
  body2: { fontSize: 13, lineHeight: 18, fontWeight: '400', letterSpacing: -0.05 },
  body3: { fontSize: 11, lineHeight: 14, fontWeight: '400', letterSpacing: 0 },
  caption: { fontSize: 9, lineHeight: 13, fontWeight: '500', letterSpacing: 0 },
  mono: { fontSize: 14, lineHeight: 22, fontWeight: '400', letterSpacing: 0.5 },
} as const;

export function createAppColorTheme(appearance: keyof typeof appColors) {
  const c = appColors[appearance];
  return {
    background: c.canvas,
    backgroundHover: c.raised,
    backgroundPress: c.pressed,
    backgroundFocus: c.raised,
    color: c.text,
    colorHover: c.text,
    colorPress: c.text,
    colorFocus: c.text,
    color1: c.text,
    color2: c.surface,
    color3: c.raised,
    color4: c.secondaryText,
    color5: c.raised,
    color8: c.tertiaryText,
    color10: c.secondaryText,
    color11: c.text,
    color12: c.text,
    gray1: c.canvas,
    gray2: c.surface,
    gray3: c.raised,
    gray4: c.pressed,
    gray5: c.pressed,
    gray8: c.tertiaryText,
    gray9: c.tertiaryText,
    gray10: c.secondaryText,
    gray11: c.text,
    gray12: c.text,
    borderColor: c.separator,
    borderColorHover: c.secondaryText,
    borderColorFocus: c.accent,
    placeholderColor: c.secondaryText,
    // Legacy accentColor/onAccent remain primary aliases for existing wallet controls.
    primaryColor: c.accent,
    onPrimary: c.onAccent,
    accentBackground: appAccent.background,
    accentForeground: appAccent.foreground,
    accentText: appAccent.text[appearance],
    accentColor: c.accent,
    onAccent: c.onAccent,
    offlineAmountLower: c.offlineAmountLower,
    offlineAmountHigher: c.offlineAmountHigher,
    offlineAmountForeground: c.offlineAmountForeground,
    iconPrimary: c.icon,
    iconSecondary: c.secondaryText,
    iconTertiary: c.tertiaryText,
    backgroundAlternate: c.alternateCanvas,
    surfaceAlternate: c.alternateSurface,
    sheetBackground: c.sheet,
    backgroundTransparent: c.transparentCanvas,
    backgroundHighlighted: c.highlighted,
    overlayStrong: c.overlayStrong,
    overlayLight: c.overlayLight,
    overlayExtraLight: c.overlayExtraLight,
    separatorAlternate: c.alternateSeparator,
    fieldBackground: c.field,
    fieldErrorBorder: c.negative,
    fieldErrorBackground: c.fieldError,
    tabActive: c.accent,
    tabInactive: c.inactiveTab,
    // Compatibility aliases keep older components within the monochrome palette.
    blue1: c.canvas,
    blue2: c.surface,
    blue3: c.raised,
    blue4: c.pressed,
    blue5: c.pressed,
    blue6: c.tertiaryText,
    blue7: c.secondaryText,
    blue8: c.secondaryText,
    blue9: c.accent,
    accent1: c.text,
    accent2: c.text,
    accent3: c.text,
    accent4: c.text,
    accent5: c.accent,
    accent6: c.text,
    accent7: c.secondaryText,
    accent9: c.accent,
    accent10: c.accent,
    accent11: c.text,
    blue10: c.accent,
    blue11: c.accent,
    blue12: c.accent,
    purple10: '#7665E5',
    toastStatusForeground: '#FFFFFF',
    toastSuccessForeground: appearance === 'dark' ? '#73E0A4' : '#146C3B',
    toastErrorForeground: appearance === 'dark' ? '#FF8FA0' : '#B42335',
    toastWarningForeground: appearance === 'dark' ? '#FFD088' : '#855000',
    toastInfoForeground: appearance === 'dark' ? '#F5D970' : '#705800',
    green10: c.positive,
    green11: c.positive,
    red3: c.fieldError,
    red10: c.negative,
    red11: c.negative,
    orange10: c.warning,
    yellow10: c.warning,
  };
}

/** Neutral component subthemes otherwise retain their bundled colors. */
export function createComponentColorThemes() {
  return Object.fromEntries(
    Object.entries(defaultConfig.themes)
      .filter(([name]) =>
        /^(dark|light)_(Input|TextArea|Card|ListItem|SelectTrigger|Tooltip|TooltipContent|TooltipArrow)$/.test(
          name,
        ),
      )
      .map(([name, original]) => {
        const appearance = name.startsWith('dark_') ? 'dark' : 'light';
        const c = appColors[appearance];
        return [
          name,
          {
            ...original,
            ...createAppColorTheme(appearance),
            background: /_(Input|TextArea)$/.test(name) ? c.field : c.surface,
          },
        ];
      }),
  );
}
