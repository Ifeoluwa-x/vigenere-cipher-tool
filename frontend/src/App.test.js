import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';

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
