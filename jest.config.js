module.exports = {
  preset: '@react-native/jest-preset',
  // React Navigation ships as ES modules, which Jest has to transform too.
  transformIgnorePatterns: ['node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation)/)'],
};
