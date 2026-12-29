import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from server import app, vigenere_decrypt, vigenere_encrypt


class CipherTests(unittest.TestCase):
    def test_round_trip_all_printable_ascii(self):
        message = ''.join(chr(code) for code in range(32, 127))
        key = 'S3cret Key! ~'
        self.assertEqual(vigenere_decrypt(vigenere_encrypt(message, key), key), message)

    def test_known_vector_matches_legacy_table(self):
        # Produced by the original table-based implementation.
        self.assertEqual(vigenere_encrypt('Hello, World!', 'key'), '4KfXU&k=i^R^l')
        self.assertEqual(vigenere_decrypt('4KfXU&k=i^R^l', 'key'), 'Hello, World!')

    def test_non_ascii_passes_through_without_advancing_key(self):
        message = 'aébc'
        encrypted = vigenere_encrypt(message, 'key')
        self.assertEqual(encrypted[1], 'é')
        self.assertEqual(vigenere_decrypt(encrypted, 'key'), message)


class RouteTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_health(self):
        response = self.client.get('/health')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json(), {'status': 'ok'})

    def test_encrypt_decrypt_routes(self):
        encrypted = self.client.post('/encrypt', json={'message': 'attack at dawn', 'key': 'lemon'})
        self.assertEqual(encrypted.status_code, 200)
        ciphertext = encrypted.get_json()['encrypted_message']

        decrypted = self.client.post('/decrypt', json={'message': ciphertext, 'key': 'lemon'})
        self.assertEqual(decrypted.get_json()['decrypted_message'], 'attack at dawn')

    def test_invalid_requests_return_400_not_500(self):
        for kwargs in (
            {'json': {'message': '', 'key': 'k'}},
            {'json': {'message': 'hi', 'key': ''}},
            {'json': {'message': 'hi', 'key': 'kéy'}},
            {'json': {'message': 42, 'key': 'k'}},
            {'data': 'not json', 'content_type': 'application/json'},
            {},
        ):
            with self.subTest(kwargs=kwargs):
                self.assertEqual(self.client.post('/encrypt', **kwargs).status_code, 400)


if __name__ == '__main__':
    unittest.main()
