import { createRequire } from 'node:module';
import { describe, it, expect } from 'vitest';
import request from 'supertest';

const require = createRequire(import.meta.url);
process.env.JWT_SECRET = 'test-secret';
process.env.FRONTEND_URL = 'http://localhost:5173';
const app = require('../app');

describe('Backend health endpoint', () => {
  it('reports that the API process is available', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  it('rejects protected monitor routes without a token', async () => {
    const response = await request(app).get('/api/monitors');
    expect(response.status).toBe(401);
  });

  it('returns a consistent 404 response', async () => {
    const response = await request(app).get('/api/does-not-exist');
    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });
});
