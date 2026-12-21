import { readFileSync, writeFileSync } from "node:fs";

const res = new URL("../android/app/src/main/res/values/", import.meta.url).pathname;
const dark = "#0A0C09";

writeFileSync(
  res + "colors.xml",
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="colorPrimary">${dark}</color>
    <color name="colorPrimaryDark">${dark}</color>
    <color name="colorAccent">#FFFFFF</color>
</resources>
`
);

const stylesPath = res + "styles.xml";
let styles = readFileSync(stylesPath, "utf8");
const marker = '<item name="android:background">@null</item>';
if (!styles.includes(marker)) throw new Error("styles.xml layout changed");
styles = styles.replace(
  marker,
  `${marker}
        <item name="android:windowBackground">@color/colorPrimary</item>
        <item name="android:statusBarColor">@color/colorPrimary</item>
        <item name="android:navigationBarColor">@color/colorPrimary</item>`
);
const launch = '<item name="android:background">@drawable/splash</item>';
if (!styles.includes(launch)) throw new Error("splash style changed");
styles = styles.replace(launch, `${launch}
        <item name="windowSplashScreenBackground">@color/colorPrimary</item>`);
writeFileSync(stylesPath, styles);
writeFileSync(
  res + "ic_launcher_background.xml",
  `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">${dark}</color>
</resources>
`
);
console.log("android theme set");
