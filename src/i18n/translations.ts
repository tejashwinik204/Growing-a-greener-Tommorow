import { Language } from '../types';
import { Translations } from './types';
import { en } from './locales/en';
import { kn } from './locales/kn';
import { hi } from './locales/hi';
import { ta } from './locales/ta';
import { te } from './locales/te';

export type { Translations };

export const translations: Record<Language, Translations> = {
  en,
  kn,
  hi,
  ta,
  te,
};

export const formatTranslation = (
  template: string,
  params: Record<string, string | number>
): string => {
  return Object.entries(params).reduce(
    (acc, [key, value]) => acc.replace(new RegExp(`\\{${key}\\}`, 'g'), String(value)),
    template
  );
};
