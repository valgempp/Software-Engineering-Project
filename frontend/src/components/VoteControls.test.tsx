import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import VoteControls from './VoteControls';

afterEach(cleanup);

describe('VoteControls', () => {
  it('asks visitors to log in', () => {
    render(
      <VoteControls
        authenticated={false}
        myVote={null}
        voteCount={0}
        onVote={vi.fn()}
      />,
    );

    expect(screen.getByText('Log in to vote')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Upvote' })).toBeNull();
  });

  it('shows voting buttons and the vote count', () => {
    render(
      <VoteControls
        authenticated
        myVote={null}
        voteCount={12}
        onVote={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Upvote' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Downvote' })).toBeTruthy();
    expect(screen.getByText('12 votes')).toBeTruthy();
  });

  it('calls onVote when upvoting', () => {
    const onVote = vi.fn();

    render(
      <VoteControls
        authenticated
        myVote={null}
        voteCount={2}
        onVote={onVote}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Upvote' }));

    expect(onVote).toHaveBeenCalledWith('UP');
  });

  it('highlights the current vote', () => {
    render(
      <VoteControls
        authenticated
        myVote="DOWN"
        voteCount={5}
        onVote={vi.fn()}
      />,
    );

    expect(
      screen
        .getByRole('button', { name: 'Downvote' })
        .getAttribute('aria-pressed'),
    ).toBe('true');
  });

  it('disables voting while a request is pending', () => {
    render(
      <VoteControls
        authenticated
        myVote={null}
        voteCount={3}
        pending
        onVote={vi.fn()}
      />,
    );

    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: 'Upvote' })
        .disabled,
    ).toBe(true);
  });
});
