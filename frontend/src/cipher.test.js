import { encrypt, decrypt } from './cipher';

test('matches the backend output', () => {
  expect(encrypt('Hello', 'k')).toBe('4QXX[');
  // Same vector as backend/tests/test_server.py
  expect(encrypt('Hello, World!', 'key')).toBe('4KfXU&k=i^R^l');
  expect(decrypt('4KfXU&k=i^R^l', 'key')).toBe('Hello, World!');
});

test('round-trips every printable character with every key character', () => {
  const chars = Array.from({ length: 95 }, (_, i) => String.fromCharCode(i + 32)).join('');
  for (const key of chars) {
    expect(decrypt(encrypt(chars, key), key)).toBe(chars);
  }
});

test('leaves unsupported characters alone without advancing the key', () => {
  const plain = 'a\né😀b';
  const cipher = encrypt(plain, '!"');
  expect(cipher).toBe('b\né😀d');
  expect(decrypt(cipher, '!"')).toBe(plain);
});

test('rejects empty and unsupported keys', () => {
  expect(() => encrypt('hi', '')).toThrow('empty');
  expect(() => encrypt('hi', 'kéy')).toThrow('é');
});
