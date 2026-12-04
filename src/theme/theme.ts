import { COLORS } from './colors';
export { COLORS } from './colors';
export { TYPOGRAPHY } from './typography';
export { SPACING } from './spacing';

export const colors = {
  ...COLORS,
  background: COLORS.bg,
  surface: COLORS.card,
  surfaceElevated: '#FAFBFC',
  borderLight: COLORS.divider,
  success: COLORS.emerald,
  successBg: COLORS.emeraldSoft,
  danger: COLORS.rose,
  dangerBg: COLORS.roseSoft,
  warning: COLORS.amber,
  warningBg: COLORS.amberSoft,
  info: COLORS.blue,
  infoBg: COLORS.blueSoft,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
} as const;

export const shadows = {
  subtle: {
    shadowColor: '#17120F',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  card: {
    shadowColor: '#17120F',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  floating: {
    shadowColor: '#17120F',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 8,
  },
} as const;
