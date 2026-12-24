import { HttpErrorResponse } from '@angular/common/http';

/** RFC 9457 body that FTask-API sends with every error. */
interface ProblemDetail {
  title?: string;
  status?: number;
  detail?: string;
  errors?: readonly { field: string; message: string }[];
}

/** The only error type the rest of the app sees: a message ready to show and its status. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fieldErrors: Readonly<Record<string, string>> = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /** The API was unreachable or failed: trying again later makes sense. */
  get isTemporary(): boolean {
    return this.status === 0 || this.status >= 500;
  }
}

const DETAILS: Readonly<Record<string, string>> = {
  'A done item cannot be converted': 'Un elemento ya marcado no se puede convertir.',
  'Only a completed project can be reopened': 'Solo se puede reabrir un proyecto completado.',
  'Only a completed task can be reopened': 'Solo se puede reabrir una tarea completada.',
  'The email is already registered': 'Ese correo ya tiene una cuenta. Inicia sesión.',
  'The email is already verified': 'Ese correo ya está verificado. Inicia sesión.',
  'The item follows its project or task: complete or reopen that instead':
    'Este elemento sigue a su proyecto o tarea: complétalo o reábrelo desde allí.',
  'The item was already converted': 'Este elemento ya se convirtió.',
  'The project is already completed': 'El proyecto ya está completado.',
  'The task is already completed': 'La tarea ya está completada.',
  'Verify your email before logging in': 'Verifica tu correo antes de entrar.',
  'An item can only move to a section of the same year':
    'Un elemento solo puede moverse a una sección del mismo año.',
  'A subsection cannot have subsections': 'Una subsección no puede tener subsecciones.',
  'A session cannot last more than 24 hours': 'Una sesión no puede durar más de 24 horas.',
  'endedAt cannot be in the future': 'La hora de tu equipo va adelantada. Ajústala e inténtalo.',
  'Only JPEG, PNG or WebP images are allowed': 'Sube una imagen JPG, PNG o WebP.',
  'The current password is not correct': 'La contraseña actual no es correcta.',
  'The file is empty': 'El archivo está vacío.',
  'The image must be 2 MB or smaller': 'La imagen debe pesar 2 MB o menos.',
  'The new password must be different from the current one':
    'La contraseña nueva debe ser distinta de la actual.',
  'The email could not be sent, try again later':
    'No se pudo enviar el correo. Inténtalo en unos minutos.',
  'The image could not be stored, try again later':
    'No se pudo guardar la imagen. Inténtalo en unos minutos.',
  'Wait a minute before requesting another code': 'Espera un minuto antes de pedir otro código.',
  'Invalid email or password': 'El correo o la contraseña no son correctos.',
};

const BY_STATUS: Readonly<Record<number, string>> = {
  0: 'No hay conexión con FTask. Revisa tu internet e inténtalo de nuevo.',
  400: 'Revisa los datos e inténtalo de nuevo.',
  401: 'Tu sesión terminó. Vuelve a entrar.',
  403: 'No tienes permiso para hacer esto.',
  404: 'Esto ya no existe o no es tuyo.',
  409: 'Esto cambió mientras tanto. Recarga la página.',
  413: 'El archivo es demasiado grande.',
  429: 'Demasiadas peticiones seguidas. Espera un momento.',
};

function messageFor(status: number, detail = ''): string {
  if (DETAILS[detail]) return DETAILS[detail];
  if (detail.startsWith('You already have a list for')) return 'Ya tienes una lista de ese año.';
  if (detail.startsWith('The list of')) return 'Ese año ya terminó: su lista es solo de lectura.';
  if (/code/i.test(detail)) return 'El código no es correcto o ya caducó. Pide uno nuevo.';
  return (
    BY_STATUS[status] ??
    (status >= 500
      ? 'FTask no pudo responder. Puede estar despertando: inténtalo en unos segundos.'
      : 'Algo salió mal. Inténtalo de nuevo.')
  );
}

/** Translates the messages of Bean Validation, which reach us in English. */
function fieldMessage(message: string): string {
  const size = /size must be between (\d+) and (\d+)/.exec(message);
  if (size) return `Usa entre ${size[1]} y ${size[2]} caracteres.`;
  const max = /less than or equal to (\d+)/.exec(message);
  if (max) return `El máximo es ${max[1]}.`;
  const min = /greater than or equal to (\d+)/.exec(message);
  if (min) return `El mínimo es ${min[1]}.`;
  if (/blank|null|empty/.test(message)) return 'Este campo es obligatorio.';
  if (/email/.test(message)) return 'Escribe un correo válido.';
  return 'Este valor no es válido.';
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (!(error instanceof HttpErrorResponse)) {
    return new ApiError('Algo salió mal. Inténtalo de nuevo.', -1);
  }
  const problem = (typeof error.error === 'object' ? error.error : null) as ProblemDetail | null;
  const fields = Object.fromEntries(
    (problem?.errors ?? []).map(({ field, message }) => [field, fieldMessage(message)]),
  );
  return new ApiError(messageFor(error.status, problem?.detail), error.status, fields);
}
