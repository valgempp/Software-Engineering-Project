import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { Repository } from 'typeorm';
import { Source } from '../entities/Source.js';
import { sourcesRouter } from './sources-routes.js';

describe('Sources API', () => {
  function api() {
    const rows: Source[] = [];
    const repository = {
      find: () => Promise.resolve(rows),
      findOneBy: ({ id }: { id: number }) =>
        Promise.resolve(rows.find((row) => row.id === id) ?? null),
      create: (input: Partial<Source>) => input,
      save: (input: Partial<Source>) => {
        const row = { ...input, id: rows.length + 1 } as Source;
        rows.push(row);
        return Promise.resolve(row);
      },
      update: (id: number, input: Partial<Source>) => {
        const row = rows.find((entry) => entry.id === id);
        if (row) Object.assign(row, input);
        return Promise.resolve({ affected: row ? 1 : 0 });
      },
      delete: (id: number) => {
        const index = rows.findIndex((row) => row.id === id);
        if (index >= 0) rows.splice(index, 1);
        return Promise.resolve({ affected: index >= 0 ? 1 : 0 });
      },
    };
    return request(
      express()
        .use(express.json())
        .use(
          '/api/sources',
          sourcesRouter(repository as unknown as Repository<Source>),
        ),
    );
  }

  it('creates, lists, reads, updates and deletes a source', async () => {
    const client = api();
    const input = {
      name: 'Test source',
      url: 'https://example.com/feed',
      type: 'NEWS',
    };
    await client.get('/api/sources').expect(200, []);
    const created = await client.post('/api/sources').send(input).expect(201);
    expect(created.body).toMatchObject({
      id: 1,
      ...input,
      lastSuccessAt: null,
      lastError: null,
    });
    await client.get('/api/sources/1').expect(200);
    await client
      .put('/api/sources/1')
      .send({ ...input, name: 'Updated' })
      .expect(200);
    await client.get('/api/sources/1').expect(200);
    await client.delete('/api/sources/1').expect(204);
    await client.get('/api/sources/1').expect(404);
  });

  it.each([
    {},
    { name: 'x', url: 'https://example.com', type: 'INVALID' },
    { name: 'x', url: 'file:///tmp/test', type: 'NEWS' },
    { name: ' ', url: 'https://example.com', type: 'NEWS' },
  ])('rejects invalid input', async (input) => {
    await api().post('/api/sources').send(input).expect(400);
  });

  it('rejects invalid IDs and missing sources', async () => {
    const client = api();
    await client.get('/api/sources/0').expect(400);
    await client.get('/api/sources/2147483648').expect(400);
    await client.delete('/api/sources/1').expect(404);
  });
});
