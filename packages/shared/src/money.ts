import { z } from 'zod';

/**
 * Money utilities — ALL monetary values are stored and computed in integer minor units (paise),
 * currency INR. Floating-point arithmetic is NEVER used for money.
 */

export const CURRENCY_CODE = 'INR' as const;
export const PAISE_PER_RUPEE = 100 as const;

export const PaiseSchema = z
  .number()
  .int('Money must be an integer number of paise')
  .safe()
  .nonnegative('Money cannot be negative');

export type Paise = z.infer<typeof PaiseSchema>;

export const MoneySchema = z.object({
  amountPaise: PaiseSchema,
  currency: z.literal(CURRENCY_CODE),
});

export type Money = z.infer<typeof MoneySchema>;

export function createMoney(amountPaise: number): Money {
  const parsed = PaiseSchema.parse(amountPaise);
  return { amountPaise: parsed, currency: CURRENCY_CODE };
}

export function addMoney(a: Money, b: Money): Money {
  return createMoney(a.amountPaise + b.amountPaise);
}

export function subtractMoney(a: Money, b: Money): Money {
  const result = a.amountPaise - b.amountPaise;
  if (result < 0) {
    throw new RangeError('Subtraction would produce negative money');
  }
  return createMoney(result);
}

export function multiplyMoney(unitPrice: Money, quantity: number): Money {
  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new RangeError('Quantity must be a non-negative integer');
  }
  return createMoney(unitPrice.amountPaise * quantity);
}

/**
 * Parses a rupee string like "499", "499.5", "499.50" into integer paise without floating point.
 */
export function parseRupeesToPaise(input: string): Paise {
  const trimmed = input.trim();
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(trimmed);
  if (!match) {
    throw new Error(`Invalid INR amount string: "${input}"`);
  }
  const rupees = BigInt(match[1] ?? '0');
  const fractionRaw = match[2] ?? '';
  const fractionPadded = fractionRaw.padEnd(2, '0');
  const paise = rupees * BigInt(PAISE_PER_RUPEE) + BigInt(fractionPadded);
  if (paise > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new RangeError('Amount exceeds safe integer range');
  }
  return Number(paise);
}

/**
 * Formats integer paise as an Indian Rupee string using integer division and modulo.
 * Example: 123456 -> "₹1,234.56"
 */
export function formatMoneyINR(money: Money): string {
  const totalPaise = PaiseSchema.parse(money.amountPaise);
  const rupees = Math.floor(totalPaise / PAISE_PER_RUPEE);
  const paise = totalPaise % PAISE_PER_RUPEE;
  const rupeesFormatted = formatIndianInteger(rupees);
  const paiseFormatted = String(paise).padStart(2, '0');
  return `₹${rupeesFormatted}.${paiseFormatted}`;
}

function formatIndianInteger(value: number): string {
  const digits = String(value);
  if (digits.length <= 3) {
    return digits;
  }
  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const grouped = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${grouped},${lastThree}`;
}
