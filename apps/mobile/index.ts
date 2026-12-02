import { registerRootComponent } from "expo";

import App from "./App";
import { registerPushBackgroundHandler } from "./src/notifications/push";

// FCM's background handler must be registered outside React, before the app
// renders, or messages delivered while the app is backgrounded are dropped.
registerPushBackgroundHandler();

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
