import { createRequire } from 'node:module';
import { describe, it, expect } from 'vitest';

const require = createRequire(import.meta.url);
const { isPrivateAddress, resolvePublicUrl, createPinnedLookup } = require('../utils/urlValidator');

describe('SSRF address validation', () => {
  it('rejects IPv4 private ranges', () => {
    expect(isPrivateAddress('10.0.0.2')).toBe(true);
    expect(isPrivateAddress('172.16.0.1')).toBe(true);
    expect(isPrivateAddress('192.168.1.1')).toBe(true);
    expect(isPrivateAddress('127.0.0.1')).toBe(true);
  });

  it('allows public IPv4 addresses', () => {
    expect(isPrivateAddress('8.8.8.8')).toBe(false);
  });

  it('rejects loopback and private IPv6 addresses', () => {
    expect(isPrivateAddress('::1')).toBe(true);
    expect(isPrivateAddress('fc00::1')).toBe(true);
    expect(isPrivateAddress('fe80::1')).toBe(true);
    expect(isPrivateAddress('::ffff:127.0.0.1')).toBe(true);
    expect(isPrivateAddress('2001:db8::1')).toBe(true);
    expect(isPrivateAddress('2001:4860:4860::8888')).toBe(false);
  });

  it('rejects localhost and mapped loopback URLs', async () => {
    await expect(resolvePublicUrl('http://localhost')).rejects.toMatchObject({ statusCode: 400 });
    await expect(resolvePublicUrl('http://[::ffff:127.0.0.1]')).rejects.toMatchObject({ statusCode: 400 });
  });

  it('rejects unsupported schemes and embedded credentials', async () => {
    await expect(resolvePublicUrl('file:///etc/passwd')).rejects.toMatchObject({ statusCode: 400 });
    await expect(resolvePublicUrl('https://user:pass@example.com')).rejects.toMatchObject({ statusCode: 400 });
  });

  it('pins subsequent lookups to the validated IP address', async () => {
    const lookup = createPinnedLookup([{ address: '8.8.8.8', family: 4 }]);
    const result = await new Promise((resolve, reject) => {
      lookup('example.test', { family: 4 }, (error, address, family) => {
        if (error) reject(error);
        else resolve({ address, family });
      });
    });
    expect(result).toEqual({ address: '8.8.8.8', family: 4 });
  });
});
