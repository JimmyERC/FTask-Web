import { toast } from '@spartan-ng/brain/sonner';
import { toApiError } from '@lib/api/api-error';

export const notifyError = (error: unknown): void => void toast.error(toApiError(error).message);

export const notifySuccess = (message: string): void => void toast.success(message);

export const notifyWarning = (message: string): void => void toast.warning(message);

/** Runs a change and tells the user if it failed. Resolves to whether it worked. */
export async function attempt(work: () => Promise<unknown>, success?: string): Promise<boolean> {
  try {
    await work();
    if (success) notifySuccess(success);
    return true;
  } catch (error) {
    notifyError(error);
    return false;
  }
}
