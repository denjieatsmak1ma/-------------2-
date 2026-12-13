function round2(number) {
  return Math.round(number * 100) / 100;
}

function calculate(input) {
  const basePrice = input.basePrice;
  const quantity = input.quantity;
  const buyerType = input.buyerType;
  const daysBefore = input.daysBefore;

  const discounts = [];

  if (buyerType === 'student') {
    discounts.push({ name: 'Student', percent: 20 });
  }
  if (buyerType === 'senior') {
    discounts.push({ name: 'Senior', percent: 30 });
  }
  if (daysBefore >= 30) {
    discounts.push({ name: 'Early bird', percent: 15 });
  }
  if (quantity >= 10) {
    discounts.push({ name: 'Group of 10+', percent: 10 });
  }

  let pricePerTicket = basePrice;
  let multiplier = 1;
  for (const d of discounts) {
    pricePerTicket = pricePerTicket * (1 - d.percent / 100);
    multiplier = multiplier * (1 - d.percent / 100);
  }

  const subtotal = pricePerTicket * quantity;
  const serviceFee = subtotal * 0.05;
  const total = subtotal + serviceFee;

  const totalDiscountPercent = round2((1 - multiplier) * 100);
  let category = 'small';
  if (totalDiscountPercent === 0) {
    category = 'none';
  } else if (totalDiscountPercent >= 30) {
    category = 'big';
  }

  return {
    discounts: discounts,
    totalDiscountPercent: totalDiscountPercent,
    category: category,
    pricePerTicket: round2(pricePerTicket),
    subtotal: round2(subtotal),
    serviceFee: round2(serviceFee),
    total: round2(total),
  };
}

module.exports = { calculate };
