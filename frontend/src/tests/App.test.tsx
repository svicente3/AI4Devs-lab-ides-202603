import React from 'react';
import { render, screen } from '@testing-library/react';
import App from '../App';

test('renders candidate form heading', () => {
  render(<App />);
  expect(screen.getByRole('heading', { name: /add candidate/i })).toBeInTheDocument();
});
