export interface User {
  id: string;
  email: string;
  username: string;
  profilePictureUrl: string | null;
  emailVerified: boolean;
  timezone: string;
  createdAt: string;
  updatedAt: string;
}

export type ProfileChanges = Partial<Pick<User, 'username' | 'timezone'>>;

export interface PasswordChange {
  currentPassword: string;
  newPassword: string;
}
