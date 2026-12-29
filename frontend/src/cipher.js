// Vigenère cipher over the 95 printable ASCII characters (space to "~").
// Produces the same output as backend/server.py.
const FIRST = 32;
const SIZE = 95;

const indexOf = (char) => {
  const index = char.codePointAt(0) - FIRST;
  return index >= 0 && index < SIZE ? index : -1;
};

export const invalidKeyChars = (key) =>
  [...new Set(key)].filter((char) => indexOf(char) === -1);

const shift = (text, key, direction) => {
  if (!key) throw new Error('Key cannot be empty');
  const invalid = invalidKeyChars(key);
  if (invalid.length) {
    throw new Error(`Key contains unsupported characters: ${invalid.join(' ')}`);
  }

  const shifts = Array.from(key, indexOf);
  let position = 0;
  let output = '';
  for (const char of text) {
    const index = indexOf(char);
    if (index === -1) {
      // Newlines, accents, emoji etc. pass through without using up a key character
      output += char;
    } else {
      const offset = direction * shifts[position % shifts.length];
      output += String.fromCharCode(((index + offset + SIZE) % SIZE) + FIRST);
      position += 1;
    }
  }
  return output;
};

export const encrypt = (message, key) => shift(message, key, 1);
export const decrypt = (message, key) => shift(message, key, -1);
