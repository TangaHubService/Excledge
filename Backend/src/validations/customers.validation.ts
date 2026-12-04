import { z } from 'zod';

// A phone always comes out of the frontend's PhoneInputWithCountryCode as "+<countrycode><digits>";
// a bulk-imported/legacy number may be the plain local "07XXXXXXXX" form — but neither shape
// overlaps a bare 9-digit TIN, so a value that got put in the wrong field is rejected instead of
// silently stored (and later sent to the RRA VSDC as the wrong one of custTin/custMblNo).
//
// Rwandan mobiles are stricter than the old generic "+<digits>" rule: +250 must be followed by
// exactly 9 digits starting with 7 (or the local 07XXXXXXXX form). The loose rule accepted
// double-prefixed values such as +25007893021800, which the VSDC cannot use as custTin/custMblNo.
export const PHONE_PATTERN = /^(\+2507\d{8}|07\d{8}|\+(?!250)\d{9,15})$/;
// RRA TIN: exactly 9 digits — same shape the RRA-taxpayer-lookup endpoint requires.
export const TIN_PATTERN = /^\d{9}$/;

/**
 * Canonicalise a stored customer phone before validation/persistence.
 *
 * Handles the common data-entry mistakes we see from imports and manual entry:
 *  - whitespace / dashes / dots / parentheses
 *  - the `00<cc>` international prefix (`00250…` → `+250…`)
 *  - a doubled zero after the Rwandan country code (`+2500…` → `+250…`)
 *  - a bare country code without `+` (`250…` → `+250…`)
 *
 * It never invents or drops significant digits; if the result is still not a valid phone the
 * caller rejects it so bad data cannot silently reach the VSDC.
 */
export const normalizeCustomerPhone = (value: string | null | undefined): string => {
  let v = String(value ?? '').trim().replace(/[\s\-.()]/g, '');
  if (!v) return '';
  if (v.startsWith('00')) v = `+${v.slice(2)}`;
  v = v.replace(/^\+2500/, '+250');
  if (/^250\d{9,}$/.test(v)) v = `+${v}`;
  return v;
};

export const isValidCustomerPhone = (value: string): boolean => PHONE_PATTERN.test(normalizeCustomerPhone(value));
export const isValidCustomerTin = (value: string): boolean => TIN_PATTERN.test(value);

// Both fields are optional in the UI, and the form always submits '' rather than omitting the key —
// treat blank the same as "not provided" so walk-in customers without a phone/TIN aren't rejected,
// while any non-blank value still has to match the real shape.
const phoneField = z.string().optional().nullable().refine(
  (v) => !v || isValidCustomerPhone(v),
  { message: 'Invalid phone number — expected +2507XXXXXXXX, 07XXXXXXXX, or +<country code><digits>' },
);
const tinField = z.union([z.literal(''), z.string().regex(TIN_PATTERN, 'TIN must be exactly 9 digits')]).optional().nullable();

// The controller accepts the TIN under either casing (`TIN` from the public API contract, `tin` —
// what the customer form actually sends); validate whichever is present so neither path skips the
// format/swap check.
const tinNotPhone = (data: { phone?: string | null; TIN?: string | null; tin?: string | null }) => {
  const tinValue = data.TIN ?? data.tin;
  return !data.phone || !tinValue || data.phone !== tinValue;
};
const tinNotPhoneIssue = {
  message: 'Phone number and TIN cannot be the same value',
  path: ['TIN'],
};

// Structured RRA buyer-address parts (province / district / sector /
// street-or-cell). Free-text, optional, capped at sane lengths.
const addressPartField = z.string().max(120).optional().nullable();

export const createCustomerSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Customer name required').max(255, 'Customer name too long'),
    phone: phoneField,
    email: z.string().email('Invalid email address').optional(),
    address: z.string().max(500).optional(),
    custPrvncNm: addressPartField,
    custDstrtNm: addressPartField,
    custSctrNm: addressPartField,
    custLocDesc: z.string().max(255).optional().nullable(),
    customerType: z.enum(['INDIVIDUAL', 'CORPORATE', 'INSURANCE']).default('INDIVIDUAL'),
    TIN: tinField,
    tin: tinField,
    prcOrdCd: z.string().min(1, 'Purchase order code too short').optional(),
    isrccCd: z.string().max(10, 'Insurance code max 10 characters').optional().nullable(),
    isrcRt: z.coerce.number().min(0).max(100).optional().nullable(),
  })
    .refine(tinNotPhone, tinNotPhoneIssue)
    .superRefine((data, ctx) => {
      // Walk-in / individual customers do not need a TIN. Business buyers do.
      if (data.customerType === 'INDIVIDUAL') return;
      const tinValue = (data.TIN ?? data.tin ?? '').toString().trim();
      if (!TIN_PATTERN.test(tinValue)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'TIN is required for corporate and insurance customers',
          path: ['TIN'],
        });
      }
    }),
  params: z.object({
    organizationId: z.coerce.number().positive('Organization ID required'),
  }),
});

export const updateCustomerSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Customer name required').max(255, 'Customer name too long').optional(),
    phone: phoneField,
    email: z.string().email('Invalid email address').optional(),
    address: z.string().max(500).optional(),
    custPrvncNm: addressPartField,
    custDstrtNm: addressPartField,
    custSctrNm: addressPartField,
    custLocDesc: z.string().max(255).optional().nullable(),
    customerType: z.enum(['INDIVIDUAL', 'CORPORATE', 'INSURANCE']).optional(),
    TIN: tinField,
    tin: tinField,
    prcOrdCd: z.string().optional(),
    isrccCd: z.string().max(10, 'Insurance code max 10 characters').optional().nullable(),
    isrcRt: z.coerce.number().min(0).max(100).optional().nullable(),
  })
    .refine(tinNotPhone, tinNotPhoneIssue)
    .superRefine((data, ctx) => {
      if (data.customerType !== 'CORPORATE' && data.customerType !== 'INSURANCE') return;
      const tinValue = (data.TIN ?? data.tin ?? '').toString().trim();
      if (!TIN_PATTERN.test(tinValue)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'TIN is required for corporate and insurance customers',
          path: ['TIN'],
        });
      }
    }),
  params: z.object({
    organizationId: z.coerce.number().positive('Organization ID required'),
    id: z.coerce.number().positive('Customer ID required'),
  }),
});

export const recordDebtPaymentSchema = z.object({
  body: z.object({
    amount: z.coerce.number().positive('Amount must be positive'),
    paymentDate: z.string().datetime().optional(),
    paymentMethod: z.string().default('CASH'),
    reference: z.string().optional(),
    notes: z.string().optional(),
  }),
  params: z.object({
    organizationId: z.coerce.number().positive('Organization ID required'),
    saleId: z.coerce.number().positive('Sale ID required'),
  }),
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
export type RecordDebtPaymentInput = z.infer<typeof recordDebtPaymentSchema>;
