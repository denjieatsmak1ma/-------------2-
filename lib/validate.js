const BUYER_TYPES = ['regular', 'student', 'senior'];

function checkNumber(text, name, min, max, mustBeInteger) {
  if (text === undefined || text.trim() === '') {
    return { error: name + ' is required' };
  }
  const number = Number(text);
  if (Number.isNaN(number)) {
    return { error: name + ' must be a number' };
  }
  if (mustBeInteger && !Number.isInteger(number)) {
    return { error: name + ' must be a whole number' };
  }
  if (number < min || number > max) {
    return { error: name + ' must be between ' + min + ' and ' + max };
  }
  return { value: number };
}

function validate(raw) {
  const errors = {};
  const values = {};

  const price = checkNumber(raw.basePrice, 'Base price', 0, 1000000, false);
  if (price.error) errors.basePrice = price.error;
  else values.basePrice = price.value;

  const quantity = checkNumber(raw.quantity, 'Quantity', 1, 1000, true);
  if (quantity.error) errors.quantity = quantity.error;
  else values.quantity = quantity.value;

  if (BUYER_TYPES.includes(raw.buyerType)) {
    values.buyerType = raw.buyerType;
  } else {
    errors.buyerType = 'Buyer type must be regular, student or senior';
  }

  const days = checkNumber(raw.daysBefore, 'Days before the event', 0, 3650, true);
  if (days.error) errors.daysBefore = days.error;
  else values.daysBefore = days.value;

  return { ok: Object.keys(errors).length === 0, values: values, errors: errors };
}

function validateLimit(text) {
  if (text === undefined) {
    return { ok: true, limit: 20 };
  }
  const result = checkNumber(text, 'Limit', 1, 100, true);
  if (result.error) {
    return { ok: false, errors: { limit: result.error } };
  }
  return { ok: true, limit: result.value };
}

module.exports = { validate, validateLimit };
