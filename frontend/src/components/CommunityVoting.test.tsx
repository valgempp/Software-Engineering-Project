import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CommunityVoting from './CommunityVoting';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function mockResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('CommunityVoting', () => {
  it('shows voting buttons for an authenticated user', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(mockResponse(200, { id: 7, username: 'test' }));
    vi.stubGlobal('fetch', fetchMock);

    render(
      <CommunityVoting
        slug="test-model"
        voteCount={3}
        myVote={null}
        onUpdated={vi.fn()}
      />,
    );

    expect(await screen.findByRole('button', { name: 'Upvote' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Downvote' })).toBeTruthy();
    expect(screen.getByText('3 votes')).toBeTruthy();
  });

  it('sends an UP vote and refreshes the model', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(mockResponse(200, { id: 7 }))
      .mockResolvedValueOnce(mockResponse(200, { myVote: 'UP' }));

    vi.stubGlobal('fetch', fetchMock);

    const onUpdated = vi.fn();

    render(
      <CommunityVoting
        slug="test-model"
        voteCount={0}
        myVote={null}
        onUpdated={onUpdated}
      />,
    );

    const upvote = await screen.findByRole('button', { name: 'Upvote' });

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(upvote);

    await waitFor(() => {
      expect(onUpdated).toHaveBeenCalledOnce();
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/api/models/test-model/vote',
      expect.objectContaining({
        method: 'POST',
        credentials: 'same-origin',
        body: JSON.stringify({ direction: 'UP' }),
      }),
    );
  });

  it('does not allow visitors to vote', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn<typeof fetch>()
        .mockResolvedValue(mockResponse(401, { error: 'Not authenticated' })),
    );

    render(
      <CommunityVoting
        slug="test-model"
        voteCount={0}
        myVote={null}
        onUpdated={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('Log in to vote')).toBeTruthy();
    });

    expect(screen.queryByRole('button', { name: 'Upvote' })).toBeNull();
  });
});
