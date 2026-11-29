import { AppTheme } from '../../types';

export type ResolvedAppTheme = Exclude<AppTheme, 'auto'>;

export interface AppThemeOption {
  id: ResolvedAppTheme;
  label: string;
  subtitle: string;
  swatchClass: string;
}

/**
 * Curated visual order for theme cards inside Settings ("المظهر والألوان"):
 * Light -> Sky -> Dark -> Black & Gold
 */
export const APP_THEME_OPTIONS: ReadonlyArray<AppThemeOption> = [
  {
    id: 'light',
    label: 'الوضع الأبيض',
    subtitle: 'نهاري ناصع وهادئ',
    swatchClass: 'swatch-light',
  },
  {
    id: 'sky',
    label: 'الوضع السمائي',
    subtitle: 'أزرق سماوي مشرق',
    swatchClass: 'swatch-sky',
  },
  {
    id: 'dark',
    label: 'الوضع الداكن',
    subtitle: 'ليلي مريح للعين',
    swatchClass: 'swatch-dark',
  },
  {
    id: 'black-gold',
    label: 'الأسود والذهبي',
    subtitle: 'فاحم بلمسة ذهبية',
    swatchClass: 'swatch-black-gold',
  },
] as const;

export const APP_THEME_CACHE_KEY = 'naqs_app_theme_v1';

const ALL_THEME_CLASSES: ReadonlyArray<`theme-${ResolvedAppTheme}`> = [
  'theme-light',
  'theme-sky',
  'theme-dark',
  'theme-black-gold',
];

export function sanitizeAppThemeSetting(raw: unknown): AppTheme {
  if (
    raw === 'light' ||
    raw === 'sky' ||
    raw === 'dark' ||
    raw === 'black-gold' ||
    raw === 'auto'
  ) {
    return raw;
  }
  return 'auto';
}

export function resolveAppTheme(
  setting: AppTheme | unknown,
  prefersDark: boolean
): ResolvedAppTheme {
  const sanitized = sanitizeAppThemeSetting(setting);
  if (sanitized === 'auto') {
    return prefersDark ? 'dark' : 'light';
  }
  return sanitized;
}

export function isDarkAppTheme(resolved: ResolvedAppTheme): boolean {
  return resolved === 'dark' || resolved === 'black-gold';
}

export function getThemeMetaColor(
  resolved: ResolvedAppTheme,
  isCaptureTab = false
): string {
  if (isCaptureTab) {
    return resolved === 'black-gold' ? '#050505' : '#020617';
  }
  switch (resolved) {
    case 'black-gold':
      return '#050505';
    case 'dark':
      return '#020617';
    case 'sky':
      return '#EAF5FF';
    case 'light':
    default:
      return '#F7F8FA';
  }
}

export interface ThemeDocumentLike {
  documentElement: {
    classList: {
      toggle: (token: string, force?: boolean) => void;
      remove: (...tokens: string[]) => void;
      add: (...tokens: string[]) => void;
    };
    dataset?: Record<string, string | undefined>;
  };
  querySelector?: (selector: string) => {
    setAttribute: (name: string, value: string) => void;
  } | null;
}

export function applyAppThemeToDocument(
  resolved: ResolvedAppTheme,
  isCaptureTab = false,
  doc: ThemeDocumentLike | undefined = typeof document !== 'undefined'
    ? document
    : undefined
): void {
  if (!doc) return;
  const dark = isDarkAppTheme(resolved);
  doc.documentElement.classList.toggle('dark', dark);
  doc.documentElement.classList.remove(...ALL_THEME_CLASSES);
  doc.documentElement.classList.add(`theme-${resolved}`);
  if (doc.documentElement.dataset) {
    doc.documentElement.dataset.appTheme = resolved;
  }
  const meta = doc.querySelector?.('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', getThemeMetaColor(resolved, isCaptureTab));
  }
}

export function readCachedAppTheme(): AppTheme {
  if (typeof window === 'undefined') return 'auto';
  try {
    return sanitizeAppThemeSetting(
      window.localStorage.getItem(APP_THEME_CACHE_KEY)
    );
  } catch {
    return 'auto';
  }
}

export function writeCachedAppTheme(theme: AppTheme): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      APP_THEME_CACHE_KEY,
      sanitizeAppThemeSetting(theme)
    );
  } catch {
    // Ignore storage errors
  }
}
