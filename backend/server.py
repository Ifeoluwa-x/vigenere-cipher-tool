import os

from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

# The 95 printable ASCII characters, in order. Keeping the original
# ordering preserves compatibility with messages encrypted by earlier
# versions of this tool.
ASCII_CHARS = (
    ' !"#$%&\'()*+,-./0123456789:;<=>?@'
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`'
    'abcdefghijklmnopqrstuvwxyz{|}~'
)
CHAR_INDEX = {char: index for index, char in enumerate(ASCII_CHARS)}
CHAR_COUNT = len(ASCII_CHARS)


def transform(message, key, direction):
    """Encrypt (direction=1) or decrypt (direction=-1) in O(len(message)).

    This is the same cipher as the old 95x95 table lookup, done with
    arithmetic instead of rebuilding the table and scanning rows on
    every request. Characters outside printable ASCII pass through
    unchanged and do not advance the key, exactly as before.
    """
    key_indexes = [CHAR_INDEX[char] for char in key]
    key_length = len(key_indexes)
    output = []
    key_position = 0

    for char in message:
        char_index = CHAR_INDEX.get(char)
        if char_index is None:
            output.append(char)
            continue
        shift = key_indexes[key_position % key_length]
        output.append(ASCII_CHARS[(char_index + direction * shift) % CHAR_COUNT])
        key_position += 1

    return ''.join(output)


def vigenere_encrypt(message, key):
    return transform(message, key, 1)


def vigenere_decrypt(message, key):
    return transform(message, key, -1)


def handle_cipher(direction, result_field, empty_error):
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'error': 'Request body must be JSON with "message" and "key".'}), 400

    message = data.get('message', '')
    key = data.get('key', '')

    if not isinstance(message, str) or not isinstance(key, str):
        return jsonify({'error': 'Message and key must be strings.'}), 400
    if not message or not key:
        return jsonify({'error': empty_error}), 400

    invalid_chars = sorted({char for char in key if char not in CHAR_INDEX})
    if invalid_chars:
        return jsonify({
            'error': f'Key contains invalid characters: {invalid_chars}',
            'invalid_chars': invalid_chars,
        }), 400

    return jsonify({
        result_field: transform(message, key, direction),
        'original_length': len(message),
        'key_length': len(key),
    })


@app.get('/health')
def health():
    return jsonify({'status': 'ok'})


@app.post('/encrypt')
def encrypt():
    return handle_cipher(1, 'encrypted_message', 'Message and key cannot be empty')


@app.post('/decrypt')
def decrypt():
    return handle_cipher(-1, 'decrypted_message', 'Encrypted message and key cannot be empty')


if __name__ == '__main__':
    app.run(
        debug=os.environ.get('FLASK_DEBUG') == '1',
        host='0.0.0.0',
        port=int(os.environ.get('PORT', '5000')),
    )
