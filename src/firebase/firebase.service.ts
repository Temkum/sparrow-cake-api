import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class FirebaseService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseService.name);
  private firestore: admin.firestore.Firestore;

  constructor(private configService: ConfigService) {}

  onModuleInit() {
    if (!admin.apps.length) {
      try {
        const privateKey = this.configService
          .get<string>('SERVICE_ACCOUNT_PRIVATE_KEY')
          ?.replace(/\\n/g, '\n');

        if (!privateKey) {
          throw new Error('Firebase private key is not configured');
        }

        const serviceAccount = {
          type: this.configService.get('SERVICE_ACCOUNT_TYPE'),
          project_id: this.configService.get('SERVICE_ACCOUNT_PROJECT_ID'),
          private_key_id: this.configService.get(
            'SERVICE_ACCOUNT_PRIVATE_KEY_ID',
          ),
          private_key: privateKey,
          client_email: this.configService.get('SERVICE_ACCOUNT_CLIENT_EMAIL'),
          client_id: null,
          auth_uri: 'https://accounts.google.com/o/oauth2/auth',
          token_uri: 'https://oauth2.googleapis.com/token',
          auth_provider_x509_cert_url:
            'https://www.googleapis.com/oauth2/v1/certs',
          client_x509_cert_url: `https://www.googleapis.com/robot/v1/metadata/x509/${
            this.configService.get('SERVICE_ACCOUNT_CLIENT_EMAIL') || ''
          }`,
        };

        admin.initializeApp({
          credential: admin.credential.cert(
            serviceAccount as admin.ServiceAccount,
          ),
        });

        this.firestore = admin.firestore();
        this.logger.log('Firebase initialized successfully');
      } catch (error) {
        this.logger.error('Failed to initialize Firebase:', error?.message);
        throw error;
      }
    }
  }

  getAuth(): admin.auth.Auth {
    return admin.auth();
  }

  getFirestore(): admin.firestore.Firestore {
    return this.firestore;
  }
}
