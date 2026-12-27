// Signs local release builds with eBee's own key. The key and its password stay outside the repository, in
// ~/.ebee-go/signing.properties (storeFile, storePassword, keyAlias, keyPassword). Without that file a
// release build comes out unsigned, and phones refuse it, rather than being signed with the public test key.
const { withAppBuildGradle } = require('expo/config-plugins');

const START = '// ebee release signing';
const LOAD = `${START}
def ebeeSigningFile = new File(System.getProperty('user.home'), '.ebee-go/signing.properties')
def ebeeSigning = new Properties()
if (ebeeSigningFile.exists()) ebeeSigningFile.withInputStream { ebeeSigning.load(it) }

android {`;
const CONFIG = `signingConfigs {
        release {
            if (ebeeSigningFile.exists()) {
                storeFile file(ebeeSigning['storeFile'])
                storePassword ebeeSigning['storePassword']
                keyAlias ebeeSigning['keyAlias']
                keyPassword ebeeSigning['keyPassword']
            }
        }`;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (mod) => {
    let gradle = mod.modResults.contents;
    if (gradle.includes(START)) return mod;
    const release = /(buildTypes \{[\s\S]*?release \{[\s\S]*?)signingConfig signingConfigs\.debug/;
    if (!/^android \{/m.test(gradle) || !gradle.includes('signingConfigs {') || !release.test(gradle)) {
      throw new Error('withReleaseSigning: android/app/build.gradle has changed shape, update this plugin');
    }
    gradle = gradle
      .replace(release, "$1signingConfig ebeeSigningFile.exists() ? signingConfigs.release : null")
      .replace('signingConfigs {', () => CONFIG)
      .replace(/^android \{/m, () => LOAD);
    mod.modResults.contents = gradle;
    return mod;
  });
};
