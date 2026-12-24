export interface Credentials {
  email: string;
  password: string;
}

export interface Registration extends Credentials {
  username: string;
  timezone: string;
}

export interface EmailCode {
  email: string;
  code: string;
}

/** Answer of the login and refresh endpoints. The times are in seconds. */
export interface TokenResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  refreshToken: string;
  refreshExpiresIn: number;
}

/** What the browser remembers: the tokens and when each one stops working (epoch ms). */
export interface StoredSession extends Pick<TokenResponse, 'accessToken' | 'refreshToken'> {
  accessExpiresAt: number;
  refreshExpiresAt: number;
}
