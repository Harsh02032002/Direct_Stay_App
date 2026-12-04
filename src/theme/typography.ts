import { Platform } from 'react-native';

export const TYPOGRAPHY = {
  fontSans: Platform.select({ ios: 'System', android: 'Roboto', default: 'Inter, system-ui, sans-serif' }),
  fontSerif: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Playfair Display, Georgia, serif' }),
  fontMono: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'JetBrains Mono, monospace' }),

  h1: { fontSize: 22, fontWeight: '800' as const, lineHeight: 28 },
  h2: { fontSize: 17, fontWeight: '800' as const, lineHeight: 23 },
  h3: { fontSize: 14.5, fontWeight: '800' as const, lineHeight: 20 },
  body: { fontSize: 13, fontWeight: '500' as const, lineHeight: 19 },
  bodyBold: { fontSize: 13, fontWeight: '700' as const, lineHeight: 19 },
  caption: { fontSize: 11.5, fontWeight: '600' as const, lineHeight: 16 },
  overline: { fontSize: 10, fontWeight: '800' as const, letterSpacing: 0.8, textTransform: 'uppercase' as const },
} as const;
