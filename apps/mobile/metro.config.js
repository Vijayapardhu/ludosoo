const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, "../..");

const config = getDefaultConfig(projectRoot);

// 1. Watch all files in the monorepo
config.watchFolders = [workspaceRoot];

// 2. Resolve node_modules from both apps/mobile and root
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(workspaceRoot, "node_modules"),
];

// 3. Ensure all audio, font, and image extensions are bundled
config.resolver.assetExts = Array.from(
  new Set([...config.resolver.assetExts, "ttf", "otf", "mp3", "wav", "ogg", "png", "webp"])
);

module.exports = config;
