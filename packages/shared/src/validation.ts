import { Region } from './types';

export interface IdentifierValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

/**
 * Validates and normalizes either a US 17-character VIN (ISO 3779) or a UK registration plate.
 */
export function validateIdentifier(region: Region, raw: string): IdentifierValidationResult {
  const cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');

  if (!cleaned) {
    return {
      valid: false,
      normalized: '',
      error: region === 'US' ? 'Please enter a 17-character VIN.' : 'Please enter a UK registration plate.',
    };
  }

  if (region === 'US') {
    if (cleaned.length !== 17) {
      return {
        valid: false,
        normalized: cleaned,
        error: `US VIN must be exactly 17 characters (currently ${cleaned.length}).`,
      };
    }
    // ISO 3779 forbids I, O, Q in standard VINs (allow DEMO prefix for built-in test samples)
    if (!cleaned.startsWith('DEMO') && /[IOQ]/.test(cleaned)) {
      return {
        valid: false,
        normalized: cleaned,
        error: 'Valid VINs cannot contain letters I, O, or Q.',
      };
    }
    return { valid: true, normalized: cleaned };
  }

  // UK registration plates: 2 to 8 alphanumeric characters (standard current/prefix/suffix/dateless formats)
  if (cleaned.length < 2 || cleaned.length > 8) {
    return {
      valid: false,
      normalized: cleaned,
      error: 'UK registration plates must be between 2 and 8 alphanumeric characters.',
    };
  }

  return { valid: true, normalized: cleaned };
}

export function formatUkPlate(normalized: string): string {
  const clean = normalized.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (/^[A-Z]{2}[0-9]{2}[A-Z]{3}$/.test(clean)) {
    return `${clean.slice(0, 4)} ${clean.slice(4)}`;
  }
  return clean;
}
