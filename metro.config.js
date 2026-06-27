const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Add glb and other 3D model extensions as asset types
config.resolver.assetExts.push('glb', 'gltf');

// Deduplicate React to prevent expo-three's nested React 17 from conflicting
config.resolver.extraNodeModules = {
  ...config.resolver.extraNodeModules,
  react: path.resolve(__dirname, 'node_modules/react'),
  'react-native': path.resolve(__dirname, 'node_modules/react-native'),
};

module.exports = withNativeWind(config, { input: './global.css' });
