import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ROLES,
  isValidUuid,
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
  validateRatingValue,
  validateRole,
} from '../src/utils/validators.js';

test('validateName enforces 20 to 60 characters after trimming', () => {
  assert.ok(validateName('Too Short Name'));
  assert.equal(validateName('A'.repeat(20)), null);
  assert.equal(validateName('A'.repeat(60)), null);
  assert.ok(validateName('A'.repeat(61)));
  assert.ok(validateName('   ' + 'A'.repeat(19) + '   '));
});

test('validateAddress enforces non-empty and max 400 characters', () => {
  assert.ok(validateAddress(''));
  assert.ok(validateAddress('   '));
  assert.equal(validateAddress('123 Main Street, Suite 100'), null);
  assert.equal(validateAddress('A'.repeat(400)), null);
  assert.ok(validateAddress('A'.repeat(401)));
});

test('validatePassword enforces 8-16 chars, uppercase, and special character', () => {
  assert.ok(validatePassword('Short@1')); // 7 chars
  assert.ok(validatePassword('A'.repeat(15) + '@1')); // 17 chars
  assert.ok(validatePassword('lowercase@123')); // no uppercase
  assert.ok(validatePassword('Uppercase123')); // no special char
  assert.equal(validatePassword('Valid@123'), null);
  assert.equal(validatePassword('Admin@1234'), null);
});

test('validateEmail validates standard email syntax', () => {
  assert.ok(validateEmail(''));
  assert.ok(validateEmail('not-an-email'));
  assert.ok(validateEmail('user@domain'));
  assert.equal(validateEmail('user@example.com'), null);
});

test('validateRole and validateRatingValue enforce domain constraints', () => {
  assert.equal(validateRole(ROLES.SYSTEM_ADMIN), null);
  assert.equal(validateRole(ROLES.NORMAL_USER), null);
  assert.equal(validateRole(ROLES.STORE_OWNER), null);
  assert.ok(validateRole('GUEST'));

  assert.equal(validateRatingValue(1), null);
  assert.equal(validateRatingValue(5), null);
  assert.ok(validateRatingValue(0));
  assert.ok(validateRatingValue(6));
  assert.ok(validateRatingValue(3.5));
});

test('isValidUuid accepts v4 UUIDs and rejects malformed strings', () => {
  assert.equal(isValidUuid('550e8400-e29b-41d4-a716-446655440000'), true);
  assert.equal(isValidUuid('not-a-uuid'), false);
});
