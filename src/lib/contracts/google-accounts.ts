export interface GoogleAccountConnection {
  id: string;
  civicUserId: string;
  googleSubject: string;
  googleEmail: string;
  grantedScopes: string[];
  encryptedAccessToken: string;
  encryptedRefreshToken: string | null;
  tokenExpiry: string | null;
  tokenType: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertGoogleAccountConnectionInput {
  civicUserId: string;
  googleSubject: string;
  googleEmail: string;
  grantedScopes: string[];
  encryptedAccessToken: string;
  encryptedRefreshToken: string | null;
  tokenExpiry: string | null;
  tokenType: string | null;
}
