const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  resolver: {
    // Folders with no app JS that Metro would otherwise crawl and watch: the
    // Gradle build output (gigabytes, rewritten on every build — without
    // watchman, Metro spun on it and never served the bundle), release
    // bundles, OTA output and scratch files; and, as Metro's own default,
    // __tests__. [\\/] = either slash, for Windows paths.
    blockList: [
      /[\\/]android[\\/](.*[\\/])?build[\\/].*/,
      /[\\/]android[\\/]\.gradle[\\/].*/,
      /[\\/]android[\\/]\.cxx[\\/].*/,
      /[\\/]android[\\/]app[\\/]release[\\/].*/,
      /[\\/]ios[\\/](Pods|build)[\\/].*/,
      /[\\/]dist-ota[\\/].*/,
      /[\\/]Claude outputs[\\/].*/,
      /[\\/]\.bundle[\\/].*/,
      /[\\/]__tests__[\\/].*/,
    ],
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
