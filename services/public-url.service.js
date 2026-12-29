const os = require('os');

function isPrivateIPv4(address) {
  const octets = address.split('.').map(Number);
  return (
    octets[0] === 10 ||
    (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) ||
    (octets[0] === 192 && octets[1] === 168)
  );
}

function isPublicIPv4(address) {
  const octets = address.split('.').map(Number);
  return (
    octets[0] !== 0 &&
    octets[0] !== 10 &&
    octets[0] !== 127 &&
    !(octets[0] === 169 && octets[1] === 254) &&
    !(octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) &&
    !(octets[0] === 192 && octets[1] === 168) &&
    !(octets[0] === 192 && octets[1] === 0) &&
    octets[0] !== 100 &&
    octets[0] < 224
  );
}

function getAutomaticIPv4() {
  const candidates = [];

  for (const [interfaceName, addresses] of Object.entries(
    os.networkInterfaces(),
  )) {
    for (const address of addresses || []) {
      if (
        (address.family !== 'IPv4' && address.family !== 4) ||
        address.internal ||
        address.address.startsWith('169.254.')
      ) {
        continue;
      }

      candidates.push({
        address: address.address,
        interfaceName: interfaceName.toLowerCase(),
        private: isPrivateIPv4(address.address),
        public: isPublicIPv4(address.address),
      });
    }
  }

  candidates.sort((a, b) => {
    if (a.private !== b.private) return Number(b.private) - Number(a.private);
    if (a.public !== b.public) return Number(b.public) - Number(a.public);
    const aVirtual =
      /docker|veth|virtual|vmware|vbox|hyper-v|wsl|loopback/.test(
        a.interfaceName,
      );
    const bVirtual =
      /docker|veth|virtual|vmware|vbox|hyper-v|wsl|loopback/.test(
        b.interfaceName,
      );
    return Number(aVirtual) - Number(bVirtual);
  });

  return candidates[0]?.address || '127.0.0.1';
}

function getPublicBaseUrl() {
  const configuredUrl = process.env.PUBLIC_BASE_URL?.trim();
  if (configuredUrl) {
    let parsed;
    try {
      parsed = new URL(configuredUrl);
    } catch {
      throw new Error('PUBLIC_BASE_URL must be a valid absolute URL');
    }

    if (!['http:', 'https:'].includes(parsed.protocol)) {
      throw new Error('PUBLIC_BASE_URL must use http or https');
    }

    return parsed.origin;
  }

  const protocol = process.env.PUBLIC_PROTOCOL === 'https' ? 'https' : 'http';
  const port = Number(process.env.PORT) || 3000;
  return `${protocol}://${getAutomaticIPv4()}:${port}`;
}

/** Replace a stored server origin for local uploaded assets, leaving external URLs untouched. */
function resolveUploadedAssetUrl(assetUrl) {
  let parsed;
  try {
    parsed = new URL(assetUrl, 'http://local.invalid');
  } catch {
    return assetUrl;
  }

  if (!parsed.pathname.startsWith('/uploads/')) return assetUrl;
  return `${getPublicBaseUrl()}${parsed.pathname}${parsed.search}${parsed.hash}`;
}

function getUploadedAssetUrl(filename) {
  return `${getPublicBaseUrl()}/uploads/${encodeURIComponent(filename)}`;
}

module.exports = {
  getPublicBaseUrl,
  getUploadedAssetUrl,
  resolveUploadedAssetUrl,
};
