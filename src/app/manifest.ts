import type { MetadataRoute } from 'next';
import { appConst } from '@/models/const';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: appConst.appName,
    short_name: appConst.appName,
    description: appConst.appDescription,
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#000000',
    icons: [
      {
        src: '/PlantMain.svg',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/PlantMain.svg',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
