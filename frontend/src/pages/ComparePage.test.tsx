import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderAt, stubFetch } from '../test-utils';

vi.mock('../components/SavedComparisons', () => ({
  default: () => null,
}));

const catalog = [
  { slug: 'atlas', name: 'Atlas', lab: 'Lab A', releaseDate: null },
  { slug: 'nova', name: 'Nova', lab: 'Lab B', releaseDate: null },
  { slug: 'orion', name: 'Orion', lab: 'Lab C', releaseDate: null },
];

const comparison = {
  models: [
    {
      slug: 'nova',
      name: 'Nova',
      lab: 'Lab B',
      releaseDate: null,
      benchmarks: [
        { benchmark: 'Reasoning', value: 90 },
        { benchmark: 'Coding', value: 85 },
      ],
    },
    {
      slug: 'atlas',
      name: 'Atlas',
      lab: 'Lab A',
      releaseDate: null,
      benchmarks: [{ benchmark: 'Reasoning', value: 80 }],
    },
  ],
};

describe('/compare', () => {
  it('loads the catalog and asks for at least 2 models', async () => {
    const fetchMock = stubFetch({ body: catalog });

    renderAt('/compare');

    expect(await screen.findByLabelText('Atlas')).toBeTruthy();
    expect(screen.getByLabelText('Nova')).toBeTruthy();
    expect(
      screen.getByText('Select at least 2 models to compare.'),
    ).toBeTruthy();

    expect(fetchMock).toHaveBeenCalledTimes(1);

    const request = fetchMock.mock.calls[0]?.[0] as Request;
    expect(new URL(request.url).pathname).toBe('/api/models');
  });

  it('compares models in selection order', async () => {
    const fetchMock = stubFetch({ body: catalog }, { body: comparison });

    renderAt('/compare');

    fireEvent.click(await screen.findByLabelText('Nova'));
    fireEvent.click(screen.getByLabelText('Atlas'));

    const table = await screen.findByRole('table');
    const thead = table.querySelector('thead') as HTMLElement;
    const headers = within(thead).getAllByRole('columnheader');

    expect(headers.map((header) => header.textContent)).toEqual([
      'Benchmark',
      'Nova',
      'Atlas',
    ]);

    const rows = within(table).getAllByRole('row');

    expect(rows[1]?.textContent).toContain('Reasoning');
    expect(rows[1]?.textContent).toContain('90');
    expect(rows[1]?.textContent).toContain('80');

    expect(rows[2]?.textContent).toContain('Coding');
    expect(rows[2]?.textContent).toContain('85');
    expect(rows[2]?.querySelectorAll('td')[1]?.textContent).toBe('');

    const request = fetchMock.mock.calls[1]?.[0] as Request;
    const url = new URL(request.url);

    expect(url.pathname).toBe('/api/comparisons');
    expect(url.searchParams.get('models')).toBe('nova,atlas');
  });

  it('shows an error when the catalog cannot be loaded', async () => {
    stubFetch({
      status: 500,
      body: { error: 'Catalog unavailable' },
    });

    renderAt('/compare');

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Catalog unavailable',
    );
  });

  it('shows an error when comparison fails', async () => {
    stubFetch(
      { body: catalog },
      {
        status: 404,
        body: { error: 'Unknown model' },
      },
    );

    renderAt('/compare');

    fireEvent.click(await screen.findByLabelText('Atlas'));
    fireEvent.click(screen.getByLabelText('Nova'));

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Unknown model',
    );
  });

  it('clears the selection', async () => {
    stubFetch({ body: catalog });

    renderAt('/compare');

    fireEvent.click(await screen.findByLabelText('Atlas'));

    expect(screen.getByText('1 of 10 models selected')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));

    expect(screen.getByText('0 of 10 models selected')).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>('Atlas').checked).toBe(
      false,
    );
  });

  it('disables extra models when 10 are selected', async () => {
    const manyModels = Array.from({ length: 11 }, (_, i) => ({
      slug: `model-${i}`,
      name: `Model ${i}`,
      lab: 'Test Lab',
      releaseDate: null,
    }));

    stubFetch({ body: manyModels });

    renderAt('/compare');

    await screen.findByLabelText('Model 0');

    for (let i = 0; i < 10; i++) {
      fireEvent.click(screen.getByLabelText(`Model ${i}`));
    }

    expect(screen.getByText('10 of 10 models selected')).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>('Model 10').disabled).toBe(
      true,
    );
  });
});
