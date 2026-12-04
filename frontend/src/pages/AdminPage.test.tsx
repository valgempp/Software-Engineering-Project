import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { stubFetch } from '../test-utils';
import AdminPage from './AdminPage';

describe('AdminPage', () => {
  it('shows Access denied for unauthenticated visitors', async () => {
    stubFetch({ status: 401, body: { error: 'Not authenticated' } });
    render(<AdminPage />);

    expect(await screen.findByText('Access denied')).toBeTruthy();
  });

  it('shows Access denied for non-admin users', async () => {
    stubFetch({
      body: {
        id: 2,
        email: 'alice@example.com',
        username: 'alice',
        role: 'USER',
      },
    });
    render(<AdminPage />);

    expect(await screen.findByText('Access denied')).toBeTruthy();
  });

  it('lets an admin manage users, comments, imports, aliases and create labs', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    stubFetch(
      {
        body: {
          id: 1,
          email: 'admin@example.com',
          username: 'admin',
          role: 'ADMIN',
        },
      },
      {
        body: [
          {
            id: 2,
            email: 'alice@example.com',
            username: 'alice',
            role: 'USER',
            status: 'ACTIVE',
            createdAt: '2026-01-02T00:00:00.000Z',
          },
        ],
      },
      {
        body: [
          {
            id: 10,
            content: 'Spam comment',
            createdAt: '2026-01-03T00:00:00.000Z',
            authorUsername: 'alice',
            modelSlug: 'aurora-lumen-2-demo',
            modelName: 'Aurora Lumen 2',
          },
        ],
      },
      {
        body: [
          {
            id: 1,
            name: 'HF Leaderboard',
            url: 'https://example.com/hf',
            type: 'BENCHMARK',
            lastSuccessAt: '2026-01-03T00:00:00.000Z',
            lastError: null,
          },
        ],
      },
      {
        body: [
          {
            id: 5,
            sourceId: 1,
            sourceName: 'HF Leaderboard',
            externalName: 'aurora/lumen-2',
            modelId: null,
            modelSlug: null,
            modelName: null,
          },
        ],
      },
      {
        body: {
          id: 2,
          email: 'alice@example.com',
          username: 'alice',
          role: 'USER',
          status: 'BLOCKED',
          createdAt: '2026-01-02T00:00:00.000Z',
        },
      },
      { status: 204, body: undefined },
      { status: 201, body: { id: 9, name: 'Deep Labs', logoUrl: null } },
    );

    render(<AdminPage />);

    expect(await screen.findByText('Administration')).toBeTruthy();
    expect(await screen.findByText('alice@example.com')).toBeTruthy();
    expect(screen.getByText('Spam comment')).toBeTruthy();
    expect(screen.getByText('HF Leaderboard (BENCHMARK)')).toBeTruthy();
    expect(screen.getByText('aurora/lumen-2')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Block' }));
    expect(await screen.findByRole('button', { name: 'Unblock' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Delete comment' }));
    expect(await screen.findByText('No comments')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Lab name'), {
      target: { value: 'Deep Labs' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create lab' }));
    expect(await screen.findByText('Lab "Deep Labs" created.')).toBeTruthy();
  });
});
