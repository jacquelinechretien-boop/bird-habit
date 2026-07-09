const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Metro doesn't treat .wasm as an asset by default, so expo-sqlite's web
// worker (which imports its wa-sqlite.wasm binary directly) fails to resolve.
config.resolver.assetExts.push('wasm');

// expo-sqlite's web backend persists data via OPFS, which requires the page
// to be cross-origin isolated - browsers gate that behind these two headers.
// Without them, SQLiteProvider silently falls back to in-memory storage that's
// wiped on every reload.
config.server.enhanceMiddleware = (middleware) => {
  return (req, res, next) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    return middleware(req, res, next);
  };
};

module.exports = config;
