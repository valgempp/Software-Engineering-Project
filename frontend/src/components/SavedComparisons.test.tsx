import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi, type Mock } from 'vitest';
import { stubFetch } from '../test-utils';
import SavedComparisons from './SavedComparisons';

const demo = {
  id: 1,
  name: 'Demo',
  models: ['aurora-atlas-demo', 'borealis-drift-demo'],
};
const selection = ['aurora-lumen-2-demo', 'borealis-ember-demo'];

function requestAt(fetchMock: Mock<typeof fetch>, index: number) {
  return fetchMock.mock.calls[index]?.[0] as Request;
}

const item = (name: string) =>
  screen.getByText(name).closest('li') as HTMLElement;

describe('SavedComparisons', () => {
  it('lists the saved comparisons and opens one', async () => {
    stubFetch({ body: [demo] });
    const onOpen = vi.fn();
    render(<SavedComparisons selection={selection} onOpen={onOpen} />);

    expect(screen.getByRole('status').textContent).toBe(
      'Loading saved comparisons…',
    );
    await screen.findByText('Demo');
    fireEvent.click(within(item('Demo')).getByRole('button', { name: 'Open' }));

    expect(onOpen).toHaveBeenCalledWith(demo.models);
  });

  it('says when nothing is saved yet', async () => {
    stubFetch({ body: [] });
    render(<SavedComparisons selection={selection} onOpen={vi.fn()} />);

    expect(await screen.findByText('No saved comparisons yet')).toBeTruthy();
  });

  it('saves the current selection and lists it without reloading', async () => {
    const fetchMock = stubFetch(
      { body: [] },
      { status: 201, body: { id: 2, name: 'My pick', models: selection } },
    );
    render(<SavedComparisons selection={selection} onOpen={vi.fn()} />);
    await screen.findByText('No saved comparisons yet');

    fireEvent.change(screen.getByLabelText('Comparison name'), {
      target: { value: '  My pick  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save selection' }));

    expect(await screen.findByText('My pick')).toBeTruthy();
    expect(
      (screen.getByLabelText('Comparison name') as HTMLInputElement).value,
    ).toBe('');
    const post = requestAt(fetchMock, 1);
    expect(post.method).toBe('POST');
    expect(new URL(post.url).pathname).toBe('/api/saved-comparisons');
    expect(await post.json()).toEqual({ name: 'My pick', models: selection });
  });

  it('cannot save fewer than 2 models or an empty name', async () => {
    stubFetch({ body: [] });
    const { rerender } = render(
      <SavedComparisons selection={['aurora-atlas-demo']} onOpen={vi.fn()} />,
    );
    await screen.findByText('No saved comparisons yet');
    const save = screen.getByRole('button', { name: 'Save selection' });

    fireEvent.change(screen.getByLabelText('Comparison name'), {
      target: { value: 'Too small' },
    });
    expect((save as HTMLButtonElement).disabled).toBe(true);

    rerender(<SavedComparisons selection={selection} onOpen={vi.fn()} />);
    expect((save as HTMLButtonElement).disabled).toBe(false);

    fireEvent.change(screen.getByLabelText('Comparison name'), {
      target: { value: '   ' },
    });
    expect((save as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows the message of the API when saving fails', async () => {
    stubFetch(
      { body: [] },
      { status: 404, body: { error: 'Model not found' } },
    );
    render(<SavedComparisons selection={selection} onOpen={vi.fn()} />);
    await screen.findByText('No saved comparisons yet');

    fireEvent.change(screen.getByLabelText('Comparison name'), {
      target: { value: 'Ghost' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save selection' }));

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Model not found',
    );
    expect(screen.getByText('No saved comparisons yet')).toBeTruthy();
  });

  it('renames a comparison and keeps its models', async () => {
    const fetchMock = stubFetch(
      { body: [demo] },
      { body: { ...demo, name: 'Renamed' } },
    );
    render(<SavedComparisons selection={selection} onOpen={vi.fn()} />);
    await screen.findByText('Demo');

    fireEvent.click(
      within(item('Demo')).getByRole('button', { name: 'Rename' }),
    );
    fireEvent.change(screen.getByLabelText('New name for Demo'), {
      target: { value: 'Renamed' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save name' }));

    expect(await screen.findByText('Renamed')).toBeTruthy();
    expect(screen.queryByText('Demo')).toBeNull();
    const put = requestAt(fetchMock, 1);
    expect(put.method).toBe('PUT');
    expect(new URL(put.url).pathname).toBe('/api/saved-comparisons/1');
    expect(await put.json()).toEqual({ name: 'Renamed', models: demo.models });
  });

  it('deletes a comparison without reloading', async () => {
    const fetchMock = stubFetch({ body: [demo] }, { status: 204 });
    render(<SavedComparisons selection={selection} onOpen={vi.fn()} />);
    await screen.findByText('Demo');

    fireEvent.click(
      within(item('Demo')).getByRole('button', { name: 'Delete' }),
    );

    expect(await screen.findByText('No saved comparisons yet')).toBeTruthy();
    const del = requestAt(fetchMock, 1);
    expect(del.method).toBe('DELETE');
    expect(new URL(del.url).pathname).toBe('/api/saved-comparisons/1');
  });

  it('shows a loading error with a retry button', async () => {
    const fetchMock = stubFetch(
      { status: 500, body: { error: 'Internal server error' } },
      { body: [demo] },
    );
    render(<SavedComparisons selection={selection} onOpen={vi.fn()} />);

    expect((await screen.findByRole('alert')).textContent).toContain(
      'Saved comparisons could not be loaded.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('Demo')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
