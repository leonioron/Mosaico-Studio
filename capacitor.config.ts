import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.mosaicostudio.app',
  appName: 'Mosaico Studio',
  webDir: 'dist',
  backgroundColor: '#EFE7A3',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#EFE7A3',
  },
};

export default config;
