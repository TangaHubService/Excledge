import { describe, expect, it } from 'vitest';
import {
  createCustomerSchema,
  isValidCustomerPhone,
  normalizeCustomerPhone,
} from '../src/validations/customers.validation';

describe('normalizeCustomerPhone', () => {
  it('strips formatting characters', () => {
    expect(normalizeCustomerPhone(' +250 788-123-456 ')).toBe('+250788123456');
    expect(normalizeCustomerPhone('0788 123 456')).toBe('0788123456');
  });

  it('converts the 00 international prefix', () => {
    expect(normalizeCustomerPhone('00250788123456')).toBe('+250788123456');
  });

  it('collapses a doubled zero after the Rwandan country code', () => {
    expect(normalizeCustomerPhone('+2500788123456')).toBe('+250788123456');
    expect(normalizeCustomerPhone('+2500789302180')).toBe('+250789302180');
  });

  it('adds the + to a bare country code', () => {
    expect(normalizeCustomerPhone('250788123456')).toBe('+250788123456');
  });

  it('leaves blank input blank', () => {
    expect(normalizeCustomerPhone('')).toBe('');
    expect(normalizeCustomerPhone(null)).toBe('');
    expect(normalizeCustomerPhone(undefined)).toBe('');
  });
});

describe('isValidCustomerPhone', () => {
  it('accepts Rwandan mobiles in international and local form', () => {
    expect(isValidCustomerPhone('+250788123456')).toBe(true);
    expect(isValidCustomerPhone('0788123456')).toBe(true);
    // Double-zero entry is normalised, then accepted.
    expect(isValidCustomerPhone('+2500788123456')).toBe(true);
  });

  it('accepts non-Rwandan international numbers', () => {
    expect(isValidCustomerPhone('+254712345678')).toBe(true);
  });

  it('rejects malformed Rwandan numbers', () => {
    // The real-world bad record that motivated this: double prefix plus an extra digit.
    expect(isValidCustomerPhone('+25007893021800')).toBe(false);
    expect(isValidCustomerPhone('+25078812345')).toBe(false); // 8 digits after +250
    expect(isValidCustomerPhone('+250123456789')).toBe(false); // not a mobile (no 7)
    expect(isValidCustomerPhone('+2507881234567')).toBe(false); // 10 digits after +250
    expect(isValidCustomerPhone('078812345')).toBe(false); // 8 local digits
    expect(isValidCustomerPhone('12345')).toBe(false);
  });
});

describe('createCustomerSchema phone validation', () => {
  const parse = (phone: string) =>
    createCustomerSchema.safeParse({
      body: { name: 'Buyer', phone },
      params: { organizationId: '1' },
    });

  it('accepts a valid phone', () => {
    expect(parse('+250788123456').success).toBe(true);
  });

  it('rejects the double-prefixed, extra-digit phone', () => {
    expect(parse('+25007893021800').success).toBe(false);
  });

  it('allows a blank phone for walk-ins', () => {
    expect(parse('').success).toBe(true);
  });
});
