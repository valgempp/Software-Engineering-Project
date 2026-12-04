import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderAt, stubFetch } from '../test-utils';

const user = {
  id: 1,
  username: 'testuser',
  email: 'test@example.com',
  active: true,
  role: 'USER',
};

describe('Authentication', () => {
  it('displays the login form', () => {
    renderAt('/login');
    expect(screen.getByLabelText('Email')).toBeTruthy();
    expect(screen.getByLabelText('Password')).toBeTruthy();
  });

  it('logs in successfully', async () => {
    const fetchMock = stubFetch(
      { body: user },
      { body: user },
    );

    renderAt('/login');

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'test@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'password123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText(/Signed in as/)).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('displays an error for wrong credentials', async () => {
    stubFetch({
      status: 401,
      body: { error: 'Invalid email or password' },
    });

    renderAt('/login');

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'test@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'wrongpassword' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Invalid email or password',
    );
  });

  it('registers a new account', async () => {
    stubFetch(
      { status: 201, body: user },
      { body: user },
    );

    renderAt('/register');

    fireEvent.change(screen.getByLabelText('Username'), {
      target: { value: 'testuser' },
    });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: 'test@example.com' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'password123' },
    });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByText(/Signed in as/)).toBeTruthy();
  });
});
