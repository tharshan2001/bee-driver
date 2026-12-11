/* Apple-inspired minimalist tokens for eBee Go */

export const colors = {
  /* Surfaces */
  background: '#FFFFFF',
  surface: '#F5F5F7',
  elevated: '#FFFFFF',

  /* Brand */
  primary: '#FFC107',
  primaryDeep: '#D4A000',
  primaryText: '#8A6100', // the brand yellow, dark enough for text on white
  primaryTint: '#FFF3CD',

  /* Status */
  success: '#2F6F4E',
  successTint: '#E1ECE3',
  warning: '#C97F1E',
  warningTint: '#F2E5CC',
  danger: '#B23A2E',
  dangerTint: '#F3E2DE',

  /* Text */
  textPrimary: '#1D1D1F',
  textSecondary: '#6E6E73',
  textTertiary: '#6E6E73',
  textOnPrimary: '#1D1D1F', // white on the yellow is unreadable outdoors

  /* Separator (hairline, rarely used) */
  separator: '#E5E5EA',

  /* Tab bar */
  tabActive: '#FFC107',
  tabInactive: '#6E6E73',
  tabBarBg: '#FFFFFF',

  /* Misc */
  overlay: 'rgba(0,0,0,0.35)',
  shadow: '#000000',

  /* Legacy aliases (keep for backward compat, will remove after screens update) */
  kraft: '#FFFFFF',
  paper: '#F5F5F7',
  border: '#E5E5EA',
  textMuted: '#6E6E73',
};

/** One corner radius for cards, buttons and fields. */
export const radius = 20;
/** Side padding of every screen. */
export const gutter = 24;

export const fonts = {
  title: 'SpaceGrotesk_700Bold',
  body: 'IBMPlexSans_400Regular',
  medium: 'IBMPlexSans_500Medium',
};

/** The text sizes under a tab's large heading. Pick one of these rather than a new number. */
export const type = {
  caption: { fontSize: 13, lineHeight: 18 },
  body: { fontSize: 15, lineHeight: 22 },
  price: { fontSize: 16, lineHeight: 22 },
  heading: { fontSize: 18, lineHeight: 24 },
  title: { fontSize: 22, lineHeight: 28 },
  amount: { fontSize: 22, lineHeight: 28 },
};

/** Digits of one width, so that prices and counts line up and do not shift as they change. */
export const figures = { fontVariant: ['tabular-nums' as const] };
