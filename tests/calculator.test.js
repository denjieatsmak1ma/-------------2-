const test = require('node:test');
const assert = require('node:assert');
const { calculate } = require('../lib/calculator');

test('regular buyer, 1 ticket, no discount: 10000 + 5% = 10500', function () {
  const r = calculate({ basePrice: 10000, quantity: 1, buyerType: 'regular', daysBefore: 5 });
  assert.deepStrictEqual(r.discounts, []);
  assert.strictEqual(r.pricePerTicket, 10000);
  assert.strictEqual(r.subtotal, 10000);
  assert.strictEqual(r.serviceFee, 500);
  assert.strictEqual(r.total, 10500);
});

test('student, 2 tickets: 8000 each, subtotal 16000, fee 800, total 16800', function () {
  const r = calculate({ basePrice: 10000, quantity: 2, buyerType: 'student', daysBefore: 10 });
  assert.strictEqual(r.pricePerTicket, 8000);
  assert.strictEqual(r.subtotal, 16000);
  assert.strictEqual(r.serviceFee, 800);
  assert.strictEqual(r.total, 16800);
});

test('senior, 3 tickets: 3500 each, total 11025', function () {
  const r = calculate({ basePrice: 5000, quantity: 3, buyerType: 'senior', daysBefore: 0 });
  assert.strictEqual(r.pricePerTicket, 3500);
  assert.strictEqual(r.total, 11025);
});

test('student + early bird + group together: 1000 * 0.8 * 0.85 * 0.9 = 612', function () {
  const r = calculate({ basePrice: 1000, quantity: 10, buyerType: 'student', daysBefore: 30 });
  assert.strictEqual(r.discounts.length, 3);
  assert.strictEqual(r.pricePerTicket, 612);
  assert.strictEqual(r.subtotal, 6120);
  assert.strictEqual(r.serviceFee, 306);
  assert.strictEqual(r.total, 6426);
  assert.strictEqual(r.totalDiscountPercent, 38.8);
});

test('early bird: 30 days gets the discount, 29 days does not', function () {
  const at30 = calculate({ basePrice: 10000, quantity: 1, buyerType: 'regular', daysBefore: 30 });
  const at29 = calculate({ basePrice: 10000, quantity: 1, buyerType: 'regular', daysBefore: 29 });
  assert.strictEqual(at30.total, 8925);
  assert.strictEqual(at29.total, 10500);
});

test('group discount: 10 tickets get it, 9 tickets do not', function () {
  const at10 = calculate({ basePrice: 1000, quantity: 10, buyerType: 'regular', daysBefore: 0 });
  const at9 = calculate({ basePrice: 1000, quantity: 9, buyerType: 'regular', daysBefore: 0 });
  assert.strictEqual(at10.pricePerTicket, 900);
  assert.strictEqual(at9.pricePerTicket, 1000);
});

test('free ticket (price 0): total is 0', function () {
  const r = calculate({ basePrice: 0, quantity: 5, buyerType: 'regular', daysBefore: 0 });
  assert.strictEqual(r.total, 0);
});

test('category none: no discount', function () {
  const r = calculate({ basePrice: 1000, quantity: 1, buyerType: 'regular', daysBefore: 0 });
  assert.strictEqual(r.category, 'none');
});

test('category small: student + group = 28% (below 30%)', function () {
  const r = calculate({ basePrice: 1000, quantity: 10, buyerType: 'student', daysBefore: 0 });
  assert.strictEqual(r.totalDiscountPercent, 28);
  assert.strictEqual(r.category, 'small');
});

test('category big: senior = exactly 30%', function () {
  const r = calculate({ basePrice: 1000, quantity: 1, buyerType: 'senior', daysBefore: 0 });
  assert.strictEqual(r.totalDiscountPercent, 30);
  assert.strictEqual(r.category, 'big');
});
