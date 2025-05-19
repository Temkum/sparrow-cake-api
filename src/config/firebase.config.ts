import { ConfigService } from '@nestjs/config';

export const getFirebaseConfig = (configService: ConfigService) => {
  return {
    type: configService.get('SERVICE_ACCOUNT_TYPE'),
    projectId: configService.get('SERVICE_ACCOUNT_PROJECT_ID'),
    privateKeyId: configService.get('SERVICE_ACCOUNT_PRIVATE_KEY_ID'),
    privateKey: configService
      .get('SERVICE_ACCOUNT_PRIVATE_KEY')
      .replace(/\\n/g, '\n'),
    clientEmail: configService.get('SERVICE_ACCOUNT_CLIENT_EMAIL'),
    clientId: null,
    authUri: 'https://accounts.google.com/o/oauth2/auth',
    tokenUri: 'https://oauth2.googleapis.com/token',
    authProviderX509CertUrl: 'https://www.googleapis.com/oauth2/v1/certs',
    clientX509CertUrl: `https://www.googleapis.com/robot/v1/metadata/x509/${encodeURIComponent(
      configService.get('SERVICE_ACCOUNT_CLIENT_EMAIL'),
    )}`,
  };
};
