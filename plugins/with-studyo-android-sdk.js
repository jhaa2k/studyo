const { withGradleProperties } = require('expo/config-plugins');

// Keep local Prebuild and CI on a published SDK. The newer Expo toolchain's
// default API 37 is not available from the runner's stable SDK repository.
module.exports = function withStudyoAndroidSdk(config) {
  return withGradleProperties(config, (config) => {
    const versions = {
      'android.compileSdkVersion': '36',
      'android.buildToolsVersion': '36.0.0',
    };
    config.modResults = config.modResults.filter(
      (entry) => entry.type !== 'property' || !Object.hasOwn(versions, entry.key),
    );
    for (const [key, value] of Object.entries(versions)) {
      config.modResults.push({ type: 'property', key, value });
    }
    return config;
  });
};
