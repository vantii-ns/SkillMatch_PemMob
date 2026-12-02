import test from 'node:test';
import assert from 'node:assert/strict';
import { ambilFigma } from '../services/eksternal.js';

const respons = (body, status = 200) =>
  new Response(body === null ? null : JSON.stringify(body), { status });

test('Figma: mengekstrak file key dari URL design dan mengirim PAT', async () => {
  const fetchAsli = globalThis.fetch;
  const panggilan = [];
  globalThis.fetch = async (url, options) => {
    panggilan.push({ url: String(url), token: options.headers['X-Figma-Token'] });
    return String(url).endsWith('/v1/me')
      ? respons({ id: 7, handle: 'desainer' })
      : respons({ name: 'Portofolio', lastModified: '2026-01-01T00:00:00Z' });
  };

  try {
    const hasil = await ambilFigma('figd-test-token', [
      'https://www.figma.com/design/AbC123/Portofolio?node-id=0-1',
    ]);
    assert.equal(new URL(panggilan[1].url).pathname, '/v1/files/AbC123');
    assert.ok(panggilan.every((p) => p.token === 'figd-test-token'));
    assert.equal(hasil.ringkasan.files[0].name, 'Portofolio');
  } finally {
    globalThis.fetch = fetchAsli;
  }
});

test('Figma: menjelaskan izin file jika token ditolak', async () => {
  const fetchAsli = globalThis.fetch;
  globalThis.fetch = async (url) =>
    String(url).endsWith('/v1/me')
      ? respons({ id: 7, handle: 'desainer' })
      : respons(null, 403);

  try {
    await assert.rejects(
      ambilFigma('figd-test-token', ['AbC123']),
      (error) => error.status === 403 && /file_content:read/.test(error.message),
    );
  } finally {
    globalThis.fetch = fetchAsli;
  }
});

test('Figma: membedakan file key yang tidak ditemukan', async () => {
  const fetchAsli = globalThis.fetch;
  globalThis.fetch = async (url) =>
    String(url).endsWith('/v1/me')
      ? respons({ id: 7, handle: 'desainer' })
      : respons(null, 404);

  try {
    await assert.rejects(
      ambilFigma('figd-test-token', ['AbC123']),
      (error) => error.status === 404 && /URL dan izin berbagi/.test(error.message),
    );
  } finally {
    globalThis.fetch = fetchAsli;
  }
});
