import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { stubFetch } from '../test-utils';
import CommentsSection from './CommentsSection';

describe('CommentsSection', () => {
  it('shows Log in to comment and No comments yet for visitors', async () => {
    stubFetch(
      { status: 401, body: { error: 'Not authenticated' } },
      { body: { comments: [], hasMore: false, nextCursor: null } },
    );

    render(
      <MemoryRouter>
        <CommentsSection slug="aurora-lumen-2-demo" />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Log in to comment')).toBeTruthy();
    expect(await screen.findByText('No comments yet')).toBeTruthy();
  });

  it('renders comments as plain text without executing HTML and supports Load more', async () => {
    stubFetch(
      { status: 401, body: { error: 'Not authenticated' } },
      {
        body: {
          comments: [
            {
              id: 2,
              content: '<script>alert("xss")</script> safe text',
              createdAt: '2026-01-02T00:00:00.000Z',
              author: { id: 1, username: 'alice' },
            },
          ],
          hasMore: true,
          nextCursor: 2,
        },
      },
      {
        body: {
          comments: [
            {
              id: 1,
              content: 'Older comment',
              createdAt: '2026-01-01T00:00:00.000Z',
              author: { id: 2, username: 'bob' },
            },
          ],
          hasMore: false,
          nextCursor: null,
        },
      },
    );

    render(
      <MemoryRouter>
        <CommentsSection slug="aurora-lumen-2-demo" />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText('<script>alert("xss")</script> safe text'),
    ).toBeTruthy();
    expect(document.querySelector('script')).toBeNull();

    const loadMore = screen.getByRole('button', { name: 'Load more' });
    fireEvent.click(loadMore);

    expect(await screen.findByText('Older comment')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull();
  });

  it('lets a logged-in user post and delete their own comment', async () => {
    stubFetch(
      {
        body: {
          id: 1,
          email: 'alice@example.com',
          username: 'alice',
          role: 'USER',
        },
      },
      { body: { comments: [], hasMore: false, nextCursor: null } },
      {
        status: 201,
        body: {
          id: 10,
          content: 'Great model!',
          createdAt: '2026-01-03T00:00:00.000Z',
          author: { id: 1, username: 'alice' },
        },
      },
      { status: 204, body: undefined },
    );

    render(
      <MemoryRouter>
        <CommentsSection slug="aurora-lumen-2-demo" />
      </MemoryRouter>,
    );

    const textarea = await screen.findByLabelText('Add a comment');
    fireEvent.click(screen.getByRole('button', { name: 'Post comment' }));
    expect((await screen.findByRole('alert')).textContent).toContain(
      'between 1 and 1000',
    );

    fireEvent.change(textarea, { target: { value: 'Great model!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Post comment' }));

    expect(await screen.findByText('Great model!')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('No comments yet')).toBeTruthy();
  });
});
