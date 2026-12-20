import { describe, expect, it } from 'vitest';
import {
  addMoney,
  createMoney,
  formatMoneyINR,
  multiplyMoney,
  parseRupeesToPaise,
  subtractMoney,
} from './money.js';

describe('money utils (INR integer paise)', () => {
  it('creates valid integer paise money', () => {
    expect(createMoney(0)).toEqual({ amountPaise: 0, currency: 'INR' });
    expect(createMoney(49950)).toEqual({ amountPaise: 49950, currency: 'INR' });
  });

  it('rejects floats and negative amounts', () => {
    expect(() => createMoney(12.34)).toThrow();
    expect(() => createMoney(-1)).toThrow();
  });

  it('performs exact integer arithmetic', () => {
    const a = createMoney(19999);
    const b = createMoney(10001);
    expect(addMoney(a, b)).toEqual({ amountPaise: 30000, currency: 'INR' });
    expect(subtractMoney(a, b)).toEqual({ amountPaise: 9998, currency: 'INR' });
    expect(multiplyMoney(createMoney(25050), 3)).toEqual({ amountPaise: 75150, currency: 'INR' });
    expect(() => subtractMoney(b, a)).toThrow(RangeError);
  });

  it('parses rupee strings without floating point', () => {
    expect(parseRupeesToPaise('0')).toBe(0);
    expect(parseRupeesToPaise('499')).toBe(49900);
    expect(parseRupeesToPaise('499.5')).toBe(49950);
    expect(parseRupeesToPaise('1234.56')).toBe(123456);
    expect(() => parseRupeesToPaise('12.345')).toThrow();
    expect(() => parseRupeesToPaise('-10')).toThrow();
  });

  it('formats paise using Indian digit grouping', () => {
    expect(formatMoneyINR(createMoney(0))).toBe('₹0.00');
    expect(formatMoneyINR(createMoney(9950))).toBe('₹99.50');
    expect(formatMoneyINR(createMoney(123456))).toBe('₹1,234.56');
    expect(formatMoneyINR(createMoney(12345678))).toBe('₹1,23,456.78');
  });
});
