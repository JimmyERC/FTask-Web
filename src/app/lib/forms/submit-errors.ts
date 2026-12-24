import type { FieldTree, ValidationError } from '@angular/forms/signals';
import { toApiError } from '@lib/api/api-error';

type SubmitErrors = ValidationError.WithOptionalFieldTree[] | undefined;

/**
 * Turns a failed request into form errors: each field shows its own and the rest
 * goes to the form, which `<ft-form-error>` renders.
 */
export function submitErrors(error: unknown, form: FieldTree<unknown>): SubmitErrors {
  const apiError = toApiError(error);
  const fields = form as unknown as Record<string, FieldTree<unknown> | undefined>;
  const known = Object.entries(apiError.fieldErrors).flatMap(([name, message]) => {
    const fieldTree = fields[name];
    return fieldTree ? [{ kind: 'server', message, fieldTree }] : [];
  });
  return known.length ? known : [{ kind: 'server', message: apiError.message }];
}

/** The `submission.action` of every form: does the work and shows what the API rejects. */
export function onSubmit(work: () => Promise<unknown>) {
  return async (form: FieldTree<unknown>): Promise<SubmitErrors> => {
    try {
      await work();
      return undefined;
    } catch (error) {
      return submitErrors(error, form);
    }
  };
}
