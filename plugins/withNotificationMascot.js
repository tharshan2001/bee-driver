// Puts Buzz beside the app's notifications. expo-notifications reads the picture from this meta-data
// entry but its own plugin has no setting for it.
const fs = require('fs');
const path = require('path');
const { AndroidConfig, withAndroidManifest, withDangerousMod } = require('expo/config-plugins');

module.exports = function withNotificationMascot(config) {
  config = withDangerousMod(config, ['android', (mod) => {
    const dir = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/res/drawable-nodpi');
    fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(
      path.join(mod.modRequest.projectRoot, 'assets/notification-buzz.png'),
      path.join(dir, 'notification_buzz.png'),
    );
    return mod;
  }]);
  return withAndroidManifest(config, (mod) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    AndroidConfig.Manifest.addMetaDataItemToMainApplication(
      app, 'expo.modules.notifications.large_notification_icon', '@drawable/notification_buzz', 'resource',
    );
    return mod;
  });
};
