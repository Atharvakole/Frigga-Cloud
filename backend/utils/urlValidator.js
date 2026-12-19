const dns = require('node:dns').promises;
const net = require('node:net');

const blockedIpv4Ranges = [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4]
];

function ipv4Number(address) {
  return address.split('.').reduce((value, octet) => ((value << 8) | Number(octet)) >>> 0, 0);
}

function inIpv4Range(address, network, prefix) {
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  return (ipv4Number(address) & mask) === (ipv4Number(network) & mask);
}

function expandIpv6(address) {
  let value = address.toLowerCase().split('%')[0];
  if (value.includes('.')) {
    const lastColon = value.lastIndexOf(':');
    const ipv4 = value.slice(lastColon + 1);
    if (!net.isIPv4(ipv4)) return null;
    const octets = ipv4.split('.').map(Number);
    value = `${value.slice(0, lastColon)}:${((octets[0] << 8) | octets[1]).toString(16)}:${((octets[2] << 8) | octets[3]).toString(16)}`;
  }

  const halves = value.split('::');
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const missing = 8 - left.length - right.length;
  if ((halves.length === 1 && missing !== 0) || (halves.length === 2 && missing < 1)) return null;
  const groups = [...left, ...Array(missing).fill('0'), ...right].map((group) => parseInt(group || '0', 16));
  return groups.length === 8 && groups.every((group) => Number.isInteger(group) && group >= 0 && group <= 0xffff)
    ? groups
    : null;
}

function isPrivateAddress(address) {
  if (net.isIPv4(address)) {
    return blockedIpv4Ranges.some(([network, prefix]) => inIpv4Range(address, network, prefix));
  }
  if (!net.isIPv6(address)) return true;

  const groups = expandIpv6(address);
  if (!groups) return true;
  if (groups.slice(0, 5).every((group) => group === 0) && groups[5] === 0xffff) {
    const mappedIpv4 = `${groups[6] >> 8}.${groups[6] & 255}.${groups[7] >> 8}.${groups[7] & 255}`;
    return isPrivateAddress(mappedIpv4);
  }

  const first = groups[0];
  const second = groups[1];
  const isGlobalUnicast = (first & 0xe000) === 0x2000;
  const isDocumentation = first === 0x2001 && second === 0x0db8;
  const isTeredo = first === 0x2001 && second === 0;
  const isBenchmarkOrDocumentation = first === 0x2001 && second === 0x20;
  const isSixToFour = first === 0x2002;
  const isNat64 = first === 0x0064 && second === 0xff9b;
  const isDiscardOnly = first === 0x0100;
  return !isGlobalUnicast || isDocumentation || isTeredo ||
    isBenchmarkOrDocumentation || isSixToFour || isNat64 || isDiscardOnly;
}

function createPinnedLookup(addresses) {
  return (hostname, options, callback) => {
    if (typeof options === 'function') {
      callback = options;
      options = {};
    }

    const allowed = options?.family
      ? addresses.filter((item) => item.family === options.family)
      : addresses;
    if (!allowed.length) {
      const error = new Error('No resolved address matches the requested IP family');
      error.code = 'ENOTFOUND';
      return process.nextTick(() => callback(error));
    }

    process.nextTick(() => {
      if (options?.all) {
        callback(null, allowed.map(({ address, family }) => ({ address, family })));
      } else {
        callback(null, allowed[0].address, allowed[0].family);
      }
    });
  };
}

async function resolvePublicUrl(input) {
  let url;
  try {
    url = new URL(input);
  } catch {
    throw Object.assign(new Error('A valid HTTP or HTTPS URL is required'), { statusCode: 400 });
  }

  if (!['http:', 'https:'].includes(url.protocol)) {
    throw Object.assign(new Error('Only HTTP and HTTPS URLs are allowed'), { statusCode: 400 });
  }
  if (url.username || url.password) {
    throw Object.assign(new Error('URLs containing credentials are not allowed'), { statusCode: 400 });
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '').toLowerCase();
  if (hostname === 'localhost' || hostname.endsWith('.localhost')) {
    throw Object.assign(new Error('Local and private addresses are not allowed'), { statusCode: 400 });
  }

  let addresses;
  if (net.isIP(hostname)) {
    addresses = [{ address: hostname, family: net.isIP(hostname) }];
  } else {
    try {
      addresses = await dns.lookup(hostname, { all: true, verbatim: true });
    } catch (error) {
      throw Object.assign(new Error('The endpoint hostname could not be resolved'), {
        statusCode: 400,
        code: error.code
      });
    }
  }

  if (!addresses.length || addresses.some(({ address }) => isPrivateAddress(address))) {
    throw Object.assign(new Error('Local and private addresses are not allowed'), { statusCode: 400 });
  }

  return { url, addresses, lookup: createPinnedLookup(addresses) };
}

async function validateUrl(input) {
  const resolved = await resolvePublicUrl(input);
  return resolved.url;
}

module.exports = { validateUrl, resolvePublicUrl, isPrivateAddress, createPinnedLookup };
