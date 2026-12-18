import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import App from '../src/App';
import { OctaneLogo } from '../src/components/OctaneLogo';

describe('App rendering', () => {
  it('renders without going blank or throwing', async () => {
    const { container } = render(<App />);
    expect(container).toBeDefined();
    expect(container.innerHTML).not.toBe('');
  });

  it('renders professional automotive OctaneLogo emblem and full variants', () => {
    const { container: iconContainer } = render(<OctaneLogo variant="icon" size={48} />);
    const img = iconContainer.querySelector('img');
    expect(img).not.toBeNull();
    expect(img?.getAttribute('src')).toBe('/icons/octane-logo.png');

    const { getByText } = render(<OctaneLogo variant="full" size={48} />);
    expect(getByText('OCTANE')).toBeDefined();
    expect(getByText('Smart Car Wallet')).toBeDefined();
  });
});
