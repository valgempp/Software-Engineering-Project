import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderAt, stubFetch } from '../test-utils';

const ranking = {
  models: [
    {
      name: 'Aurora Atlas (demo)',
      slug: 'aurora-atlas-demo',
      lab: 'Aurora Demo Lab',
      rank: 1,
      score: 85.5,
      otherRank: 3,
    },
    {
      name: 'Borealis Drift (demo)',
      slug: 'borealis-drift-demo',
      lab: 'Borealis Demo Lab',
      rank: null,
      score: null,
      otherRank: null,
    },
  ],
};

describe('/ranking', () => {
  it('loads the benchmark ranking by default', async () => {
    const fetchMock = stubFetch({ body: ranking });
    renderAt('/ranking');

    expect(screen.getByRole('status').textContent).toBe('Loading ranking…');

    const table = await screen.findByRole('table');
    expect(within(table).getByText('Aurora Atlas (demo)')).toBeTruthy();
    expect(within(table).getByText('85.5%')).toBeTruthy();

    expect(
      screen
        .getByRole('button', { name: 'Benchmarks' })
        .getAttribute('aria-pressed'),
    ).toBe('true');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(
      String(
        (fetchMock.mock.calls[0]?.[0] as Request)?.url ??
          fetchMock.mock.calls[0]?.[0],
      ),
    ).toContain('/api/rankings?type=benchmark');
  });

  it('links ranked models to their details', async () => {
    stubFetch({ body: ranking });
    renderAt('/ranking');

    const link = await screen.findByRole('link', {
      name: 'Aurora Atlas (demo)',
    });

    expect(link.getAttribute('href')).toBe('/models/aurora-atlas-demo');
    expect(
      screen.getByRole('link', { name: 'Borealis Drift (demo)' }).closest('li')
        ?.textContent,
    ).toContain('Borealis Demo Lab');
  });

  it('displays unranked models separately', async () => {
    stubFetch({ body: ranking });
    renderAt('/ranking');

    await screen.findByRole('table');

    expect(screen.getByRole('heading', { name: 'Not ranked' })).toBeTruthy();
    expect(
      screen.getByRole('link', { name: 'Borealis Drift (demo)' }),
    ).toBeTruthy();
  });

  it('explains why a model with a score is not ranked', async () => {
    stubFetch({
      body: {
        models: [
          {
            name: 'Test Model',
            slug: 'test-model',
            lab: 'Test Lab',
            rank: null,
            score: 85,
            otherRank: null,
          },
        ],
      },
    });

    renderAt('/ranking');

    expect(await screen.findByText(/Not enough benchmarks/)).toBeTruthy();
    expect(await screen.findByText('No ranked models yet')).toBeTruthy();
  });

  it('explains why a model is not community ranked yet', async () => {
    stubFetch({
      body: {
        models: [
          {
            name: 'Test Model',
            slug: 'test-model',
            lab: 'Test Lab',
            rank: null,
            score: 80,
            otherRank: null,
          },
        ],
      },
    });

    renderAt('/ranking?type=community');

    expect(await screen.findByText(/Not enough votes/)).toBeTruthy();
    expect(await screen.findByText('No ranked models yet')).toBeTruthy();
  });

  it('switches between benchmark and community rankings', async () => {
    const fetchMock = stubFetch({ body: ranking }, { body: { models: [] } });

    renderAt('/ranking');
    await screen.findByRole('table');

    fireEvent.click(screen.getByRole('button', { name: 'Community' }));

    expect(await screen.findByText('No ranked models yet')).toBeTruthy();
    expect(
      screen
        .getByRole('button', { name: 'Community' })
        .getAttribute('aria-pressed'),
    ).toBe('true');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(
      String(
        (fetchMock.mock.calls[1]?.[0] as Request)?.url ??
          fetchMock.mock.calls[1]?.[0],
      ),
    ).toContain('/api/rankings?type=community');
  });

  it('shows a message when no models are ranked', async () => {
    stubFetch({ body: { models: [] } });
    renderAt('/ranking');

    expect(await screen.findByText('No ranked models yet')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('shows an API error and allows retry', async () => {
    const fetchMock = stubFetch(
      { status: 500, body: { error: 'Internal server error' } },
      { body: ranking },
    );

    renderAt('/ranking');

    expect((await screen.findByRole('alert')).textContent).toContain(
      'The ranking could not be loaded.',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByRole('table')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('shows a network error without inventing ranking data', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))),
    );

    renderAt('/ranking');

    expect((await screen.findByRole('alert')).textContent).toContain(
      'The ranking could not be loaded.',
    );

    expect(screen.queryByRole('table')).toBeNull();
  });
});
