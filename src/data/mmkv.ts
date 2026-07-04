import { MMKV } from 'react-native-mmkv';
import { SCHEMA_VERSION } from './db/schema';

/**
 * Preferences / feature flags store. Small, synchronous, on-device only. Never holds
 * scan content — that lives in SQLite + the filesystem.
 */
const storage = new MMKV({ id: 'paperkit-prefs' });

export type FilterId = 'original' | 'bw' | 'grayscale' | 'contrast';
export type PdfQuality = 'high' | 'balanced' | 'compact';

interface Prefs {
  schema_version: number;
  is_pro: boolean;
  default_filter: FilterId;
  pdf_quality: PdfQuality;
  crash_reporting: boolean;
}

const DEFAULTS: Prefs = {
  schema_version: SCHEMA_VERSION,
  is_pro: false,
  default_filter: 'bw',
  pdf_quality: 'balanced',
  crash_reporting: false,
};

export const prefs = {
  getIsPro(): boolean {
    return storage.getBoolean('is_pro') ?? DEFAULTS.is_pro;
  },
  setIsPro(value: boolean): void {
    storage.set('is_pro', value);
  },
  getDefaultFilter(): FilterId {
    return (storage.getString('default_filter') as FilterId) ?? DEFAULTS.default_filter;
  },
  setDefaultFilter(value: FilterId): void {
    storage.set('default_filter', value);
  },
  getPdfQuality(): PdfQuality {
    return (storage.getString('pdf_quality') as PdfQuality) ?? DEFAULTS.pdf_quality;
  },
  setPdfQuality(value: PdfQuality): void {
    storage.set('pdf_quality', value);
  },
  getCrashReporting(): boolean {
    return storage.getBoolean('crash_reporting') ?? DEFAULTS.crash_reporting;
  },
  setCrashReporting(value: boolean): void {
    storage.set('crash_reporting', value);
  },
  /** Called once on boot to stamp the schema version for future migration checks. */
  ensureSchemaVersion(): void {
    if (storage.getNumber('schema_version') === undefined) {
      storage.set('schema_version', SCHEMA_VERSION);
    }
  },
};

export { storage };
