export interface AuthUserDto {
  id: number;
  email: string | null;
  mobileNumber?: string | null;
  name: string;
  roles: string[];
  permissions: string[];
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
}

export interface AuthResponse {
  user: AuthUserDto;
  tokens: AuthTokens;
}

export interface OtpChallengeResponse {
  challengeId: string;
  maskedDestination: string;
  expiresInSeconds: number;
  retryAfterSeconds: number;
}

export interface ImpersonationResponse {
  authToken: string;
  adminBackupToken: string;
  expiresInSeconds: number;
  expiresAt: number;
  user: {
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    countryCode: string;
    avatar: string | null;
    roles: string[];
    permissions: string[];
  };
}
