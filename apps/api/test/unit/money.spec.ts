import { Prisma } from '@prisma/client';
import { bpsOf, slugify, toCents } from '../../src/common/util';
import { fundingSummary } from '../../src/projects/projects.service';

describe('toCents', () => {
  it('converts without floating-point drift', () => {
    expect(toCents('19.99')).toBe(1999);
    expect(toCents(0.1 + 0.2 > 0.3 ? '0.30' : '0')).toBe(30);
    expect(toCents('25')).toBe(2500);
    expect(toCents('25.5')).toBe(2550);
    expect(toCents('1234567.89')).toBe(123456789);
    expect(toCents('-3.07')).toBe(-307);
  });
  it('truncates beyond two decimals rather than rounding through floats', () => {
    expect(toCents('10.999')).toBe(1099);
  });
});

describe('bpsOf', () => {
  it('computes integer basis points with half-up rounding', () => {
    expect(bpsOf(10000, 500)).toBe(500); // 5% of $100
    expect(bpsOf(1999, 290)).toBe(58); // 57.971 → 58
    expect(bpsOf(50, 100)).toBe(1); // 0.5 → 1 (half-up)
    expect(bpsOf(49, 100)).toBe(0);
    expect(bpsOf(12345, 0)).toBe(0);
  });
  it('always returns an integer', () => {
    for (let c = 1; c < 5000; c += 37) expect(Number.isInteger(bpsOf(c, 333))).toBe(true);
  });
});

describe('slugify', () => {
  it('produces URL-safe slugs', () => {
    expect(slugify("Open Mama Rosa's bakery!")).toBe('open-mama-rosa-s-bakery');
    expect(slugify('Tomás Herrera')).toBe('tomas-herrera');
    expect(slugify('!!!')).toBe('item');
  });
});

describe('fundingSummary', () => {
  const src = (amount: string, status: string, verified = false) => ({ amount: new Prisma.Decimal(amount), status, verified });
  it('reports BUDGET_NOT_SET without a budget', () => {
    expect(fundingSummary({ totalBudget: new Prisma.Decimal(0), currency: 'usd', fundingSources: [] }).fundingStatus).toBe('BUDGET_NOT_SET');
  });
  it('counts only RECEIVED funds, not pledges', () => {
    const s = fundingSummary({ totalBudget: new Prisma.Decimal('1000.00'), currency: 'usd', fundingSources: [src('300.10', 'RECEIVED', true), src('500', 'PLEDGED')] });
    expect(s).toMatchObject({ received: '300.10', pledged: '500.00', gap: '699.90', verifiedReceived: '300.10', fundingStatus: 'PARTIALLY_FUNDED', pct: 30 });
  });
  it('adds a linked campaign only when currencies match', () => {
    const base = { totalBudget: new Prisma.Decimal('100.00'), fundingSources: [src('40', 'RECEIVED')] };
    expect(fundingSummary({ ...base, currency: 'usd', campaign: { raisedCents: 6000, currency: 'USD' } }).fundingStatus).toBe('FULLY_FUNDED');
    expect(fundingSummary({ ...base, currency: 'usd', campaign: { raisedCents: 6000, currency: 'eur' } }).received).toBe('40.00');
  });
  it('is exact with decimal amounts that break floats', () => {
    const s = fundingSummary({ totalBudget: new Prisma.Decimal('0.30'), currency: 'usd', fundingSources: [src('0.10', 'RECEIVED'), src('0.20', 'RECEIVED')] });
    expect(s.fundingStatus).toBe('FULLY_FUNDED');
    expect(s.gap).toBe('0.00');
  });
  it('reports SEEKING_FUNDING when nothing is received', () => {
    expect(fundingSummary({ totalBudget: new Prisma.Decimal('10'), currency: 'usd', fundingSources: [src('10', 'PLEDGED')] }).fundingStatus).toBe('SEEKING_FUNDING');
  });
});
