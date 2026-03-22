import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.morakaba.app',
  appName: 'MORAKABA',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
