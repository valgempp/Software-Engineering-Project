import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, type Mock } from 'vitest';
import { stubFetch } from '../test-utils';
import SuggestionsPage from './SuggestionsPage';

const demoSuggestion = {
  id: 1,
  name: 'GPT-6',
  provider: 'OpenAI',
};

function requestAt(fetchMock: Mock<typeof fetch>, index: number) {
  return fetchMock.mock.calls[index]?.[0] as Request;
}

const item = (name: string) =>
  screen.getByText(name).closest('li') as HTMLElement;

describe('SuggestionsPage', () => {
  it('lists suggestions loaded from the API', async () => {
    stubFetch({ body: [demoSuggestion] });
    render(<SuggestionsPage />);

    expect(screen.getByRole('status').textContent).toBe('Loading suggestions…');
    expect(await screen.findByText('GPT-6')).toBeTruthy();
    expect(screen.getByText('OpenAI')).toBeTruthy();
  });

  it('shows an empty message when there are no suggestions yet', async () => {
    stubFetch({ body: [] });
    render(<SuggestionsPage />);

    expect(await screen.findByText('No suggestions yet')).toBeTruthy();
  });

  it('shows validation errors when name or provider is missing or over 100 chars', async () => {
    const fetchMock = stubFetch({ body: [] });
    render(<SuggestionsPage />);
    await screen.findByText('No suggestions yet');

    fireEvent.click(screen.getByRole('button', { name: 'Suggest model' }));
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Model name must be between 1 and 100 characters.',
    );

    fireEvent.change(screen.getByLabelText('Model name'), {
      target: { value: 'Claude 5' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Suggest model' }));
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Provider must be between 1 and 100 characters.',
    );

    fireEvent.change(screen.getByLabelText('Model name'), {
      target: { value: 'a'.repeat(101) },
    });
    fireEvent.change(screen.getByLabelText('Provider'), {
      target: { value: 'Anthropic' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Suggest model' }));
    expect((await screen.findByRole('alert')).textContent).toContain(
      'Model name must be between 1 and 100 characters.',
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('adds a suggestion and updates the list without reloading', async () => {
    const fetchMock = stubFetch(
      { body: [] },
      { status: 201, body: { id: 2, name: 'Claude 5', provider: 'Anthropic' } },
    );
    render(<SuggestionsPage />);
    await screen.findByText('No suggestions yet');

    fireEvent.change(screen.getByLabelText('Model name'), {
      target: { value: '  Claude 5  ' },
    });
    fireEvent.change(screen.getByLabelText('Provider'), {
      target: { value: '  Anthropic  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Suggest model' }));

    expect(await screen.findByText('Claude 5')).toBeTruthy();
    expect(screen.getByText('Anthropic')).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>('Model name').value).toBe(
      '',
    );
    expect(screen.getByLabelText<HTMLInputElement>('Provider').value).toBe('');

    const post = requestAt(fetchMock, 1);
    expect(post.method).toBe('POST');
    expect(new URL(post.url).pathname).toBe('/api/model-suggestions');
    expect(await post.json()).toEqual({
      name: 'Claude 5',
      provider: 'Anthropic',
    });
  });

  it('deletes a suggestion without reloading', async () => {
    const fetchMock = stubFetch(
      { body: [demoSuggestion] },
      { status: 204, body: undefined },
    );
    render(<SuggestionsPage />);
    await screen.findByText('GPT-6');

    fireEvent.click(
      within(item('GPT-6')).getByRole('button', { name: 'Delete' }),
    );

    expect(await screen.findByText('No suggestions yet')).toBeTruthy();
    const del = requestAt(fetchMock, 1);
    expect(del.method).toBe('DELETE');
    expect(new URL(del.url).pathname).toBe('/api/model-suggestions/1');
  });

  it('shows the API error message when adding a suggestion fails', async () => {
    stubFetch(
      { body: [] },
      { status: 400, body: { error: 'Invalid or missing required fields' } },
    );
    render(<SuggestionsPage />);
    await screen.findByText('No suggestions yet');

    fireEvent.change(screen.getByLabelText('Model name'), {
      target: { value: 'Bad model' },
    });
    fireEvent.change(screen.getByLabelText('Provider'), {
      target: { value: 'Unknown' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Suggest model' }));

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Invalid or missing required fields',
    );
    expect(screen.getByText('No suggestions yet')).toBeTruthy();
  });

  it('shows an API error message when deleting a suggestion fails', async () => {
    stubFetch(
      { body: [demoSuggestion] },
      { status: 404, body: { error: 'Suggestion not found' } },
    );
    render(<SuggestionsPage />);
    await screen.findByText('GPT-6');

    fireEvent.click(
      within(item('GPT-6')).getByRole('button', { name: 'Delete' }),
    );

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Suggestion not found',
    );
    expect(screen.getByText('GPT-6')).toBeTruthy();
  });

  it('shows a loading error with a retry button', async () => {
    const fetchMock = stubFetch(
      { status: 500, body: { error: 'Internal server error' } },
      { body: [demoSuggestion] },
    );
    render(<SuggestionsPage />);

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Suggestions could not be loaded.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('GPT-6')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
