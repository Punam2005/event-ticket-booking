import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SearchFilters from './SearchFilters';

describe('SearchFilters', () => {
  it('searches with every filled-in field', async () => {
    const onSearch = vi.fn();
    render(<SearchFilters onSearch={onSearch} />);

    await userEvent.type(screen.getByLabelText('Event name'), 'jazz');
    await userEvent.click(screen.getByRole('button', { name: /more filters/i }));
    await userEvent.type(screen.getByLabelText('Venue'), 'mandap');
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'concert');
    await userEvent.type(screen.getByLabelText('From date'), '2030-02-01');
    await userEvent.type(screen.getByLabelText('To date'), '2030-02-28');
    await userEvent.type(screen.getByLabelText('Min price'), '100');
    await userEvent.type(screen.getByLabelText('Max price'), '900');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(onSearch).toHaveBeenLastCalledWith({
      q: 'jazz',
      venue: 'mandap',
      category: 'concert',
      from: '2030-02-01',
      to: '2030-02-28',
      minPrice: '100',
      maxPrice: '900',
    });
  });

  it('leaves out empty fields', async () => {
    const onSearch = vi.fn();
    render(<SearchFilters onSearch={onSearch} />);

    await userEvent.type(screen.getByLabelText('Event name'), '  tech ');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(onSearch).toHaveBeenLastCalledWith({ q: 'tech' });
  });

  it('applies a category chip immediately', async () => {
    const onSearch = vi.fn();
    render(<SearchFilters onSearch={onSearch} />);

    await userEvent.click(screen.getByRole('button', { name: 'Sports' }));

    expect(onSearch).toHaveBeenLastCalledWith({ category: 'sports' });
    expect(screen.getByRole('button', { name: 'Sports' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('blocks an inverted price range with a message', async () => {
    const onSearch = vi.fn();
    render(<SearchFilters onSearch={onSearch} />);

    await userEvent.click(screen.getByRole('button', { name: /more filters/i }));
    await userEvent.type(screen.getByLabelText('Min price'), '500');
    await userEvent.type(screen.getByLabelText('Max price'), '100');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Min price must be less than or equal to max price');
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('clears all filters', async () => {
    const onSearch = vi.fn();
    render(<SearchFilters onSearch={onSearch} />);

    await userEvent.type(screen.getByLabelText('Event name'), 'jazz');
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));

    expect(screen.getByLabelText('Event name')).toHaveValue('');
    expect(onSearch).toHaveBeenLastCalledWith({});
  });
});
