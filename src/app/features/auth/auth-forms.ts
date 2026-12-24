import {
  email,
  maxLength,
  minLength,
  pattern,
  required,
  type SchemaPath,
} from '@angular/forms/signals';

export const EMPTY_CODE = { email: '', code: '' };

export function emailRules(path: SchemaPath<string>): void {
  required(path, { message: 'Escribe tu correo.' });
  email(path, { message: 'Escribe un correo válido, como nombre@correo.com.' });
}

export function newPasswordRules(path: SchemaPath<string>): void {
  required(path, { message: 'Escribe una contraseña.' });
  minLength(path, 8, { message: 'Usa 8 caracteres o más.' });
  maxLength(path, 72, { message: 'Usa 72 caracteres o menos.' });
}

export function codeRules(path: SchemaPath<string>): void {
  required(path, { message: 'Escribe el código que te enviamos.' });
  pattern(path, /^\d{6}$/, { message: 'El código tiene 6 números.' });
}

/** The email travels in the navigation state, never in the URL. */
export function emailFromNavigation(): string {
  const state: unknown = history.state;
  return typeof state === 'object' && state && 'email' in state && typeof state.email === 'string'
    ? state.email
    : '';
}
