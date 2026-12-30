import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';

const fill = (message, key) => {
  fireEvent.change(screen.getByLabelText(/message to/i), { target: { value: message } });
  fireEvent.change(screen.getByLabelText(/cipher key/i), { target: { value: key } });
};

test('encrypts, then decrypts the result back to the original', () => {
  render(<App />);
  fill('Hello', 'k');
  fireEvent.click(screen.getByRole('button', { name: /initiate encryption/i }));
  expect(screen.getByText('4QXX[')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /decrypt this/i }));
  expect(screen.getByLabelText(/message to decrypt/i)).toHaveValue('4QXX[');
  fireEvent.click(screen.getByRole('button', { name: /initiate decryption/i }));
  expect(screen.getByText('Hello')).toBeInTheDocument();
});

test('clears an outdated result when the input changes', () => {
  render(<App />);
  fill('Hello', 'k');
  fireEvent.click(screen.getByRole('button', { name: /initiate encryption/i }));
  fill('Hello!', 'k');
  expect(screen.queryByText('4QXX[')).not.toBeInTheDocument();
});

test('shows an error for an unsupported key', () => {
  render(<App />);
  fill('Hello', 'é');
  fireEvent.click(screen.getByRole('button', { name: /initiate encryption/i }));
  expect(screen.getByRole('alert')).toHaveTextContent('unsupported characters');
});

test('renders the encrypt flow and keeps typed text when switching modes', () => {
  render(<App />);

  expect(screen.getByText(/NEON VIGENÈRE ENCRYPT/i)).toBeInTheDocument();

  const message = screen.getByLabelText(/MESSAGE TO ENCRYPT:/i);
  fireEvent.change(message, { target: { value: 'attack at dawn' } });
  fireEvent.change(screen.getByLabelText(/VIGENÈRE CIPHER KEY:/i), {
    target: { value: 'lemon' },
  });

  fireEvent.click(screen.getByRole('button', { name: 'DECRYPT' }));

  expect(screen.getByText(/NEON VIGENÈRE DECRYPT/i)).toBeInTheDocument();
  expect(screen.getByLabelText(/MESSAGE TO DECRYPT:/i)).toHaveValue('attack at dawn');
  expect(screen.getByLabelText(/VIGENÈRE CIPHER KEY:/i)).toHaveValue('lemon');
});
