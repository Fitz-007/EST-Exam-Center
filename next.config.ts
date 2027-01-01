import type { NextConfig } from 'next';

// Identifiant unique par déploiement : le commit Vercel en production, sinon l'horodatage du build.
// Inliné dans le client (NEXT_PUBLIC_BUILD_ID) et lu côté serveur pour détecter une nouvelle version.
const BUILD_ID = process.env.VERCEL_GIT_COMMIT_SHA || process.env.VERCEL_DEPLOYMENT_ID || String(Date.now());

const config: NextConfig = {
  devIndicators: false,
  allowedDevOrigins: ['127.0.0.1'],
  env: { NEXT_PUBLIC_BUILD_ID: BUILD_ID },
};
export default config;
