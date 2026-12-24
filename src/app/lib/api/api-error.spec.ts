import { HttpErrorResponse } from '@angular/common/http';
import { toApiError } from './api-error';

const failure = (status: number, error: unknown = null) => new HttpErrorResponse({ status, error });

describe('toApiError', () => {
  it('translates the details the API is known to send', () => {
    const error = toApiError(failure(409, { detail: 'The task is already completed' }));
    expect(error.message).toBe('La tarea ya está completada.');
    expect(error.status).toBe(409);
  });

  it('never shows an English detail it does not know', () => {
    expect(toApiError(failure(404, { detail: 'Project not found' })).message).toBe(
      'Esto ya no existe o no es tuyo.',
    );
  });

  it('keeps one message per invalid field', () => {
    const { fieldErrors } = toApiError(
      failure(400, {
        errors: [
          { field: 'name', message: 'must not be blank' },
          { field: 'estimatedPomodoros', message: 'must be less than or equal to 100' },
        ],
      }),
    );
    expect(fieldErrors).toEqual({
      name: 'Este campo es obligatorio.',
      estimatedPomodoros: 'El máximo es 100.',
    });
  });

  it('knows which failures are worth retrying', () => {
    expect([0, 502, 409, 401].map((status) => toApiError(failure(status)).isTemporary)).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });
});
