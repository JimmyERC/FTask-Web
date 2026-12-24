import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { form, FormField, FormRoot, maxLength, minLength, required } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { HlmButton } from '@ui/button';
import { HlmInput } from '@ui/input';
import { HlmSkeleton } from '@ui/skeleton';
import { LoadError } from '@components/load-error';
import { NativeSelect } from '@components/native-select';
import { PageHeader } from '@components/page-header';
import { UserAvatar } from '@components/user-avatar';
import { newPasswordRules } from '@features/auth/auth-forms';
import { SessionStore } from '@features/auth/session-store';
import { attempt, notifyError, notifySuccess } from '@lib/feedback';
import { ApiError } from '@lib/api/api-error';
import { FormError } from '@lib/forms/form-error';
import { FormFieldLayout } from '@lib/forms/form-field';
import { onSubmit } from '@lib/forms/submit-errors';
import { UserStore } from './user-store';

const MAX_BYTES = 2 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

@Component({
  selector: 'ft-profile-page',
  imports: [
    FormField,
    FormRoot,
    HlmButton,
    HlmInput,
    HlmSkeleton,
    FormError,
    FormFieldLayout,
    LoadError,
    NativeSelect,
    PageHeader,
    UserAvatar,
  ],
  templateUrl: './profile-page.html',
})
export class ProfilePage {
  protected readonly store = inject(UserStore);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);

  protected readonly imageTypes = IMAGE_TYPES.join(',');
  protected readonly uploading = signal(false);

  private readonly profile = signal({ username: '', timezone: '' });
  /** The API may keep a zone this browser does not list, so it is always included. */
  protected readonly timezones = computed(() => {
    const current = this.store.user()?.timezone;
    const all = Intl.supportedValuesOf('timeZone');
    return current && !all.includes(current) ? [current, ...all] : all;
  });
  protected readonly changed = computed(() => {
    const user = this.store.user();
    const { username, timezone } = this.profile();
    return !!user && (user.username !== username || user.timezone !== timezone);
  });
  protected readonly profileForm = form(
    this.profile,
    (path) => {
      required(path.username, { message: 'Escribe tu nombre.' });
      minLength(path.username, 3, { message: 'Usa 3 caracteres o más.' });
      maxLength(path.username, 30, { message: 'Usa 30 caracteres o menos.' });
    },
    {
      submission: {
        action: onSubmit(async () => {
          await this.store.update(this.profile());
          notifySuccess('Perfil guardado.');
        }),
      },
    },
  );

  private readonly passwords = signal({ currentPassword: '', newPassword: '' });
  protected readonly passwordForm = form(
    this.passwords,
    (path) => {
      required(path.currentPassword, { message: 'Escribe tu contraseña actual.' });
      newPasswordRules(path.newPassword);
    },
    {
      submission: {
        action: onSubmit(async () => {
          await this.store.changePassword(this.passwords());
          const email = this.store.user()?.email;
          this.session.forget();
          notifySuccess('Contraseña cambiada. Entra con la nueva.');
          await this.router.navigate(['/acceso'], { state: { email } });
        }),
      },
    },
  );

  constructor() {
    effect(() => {
      const user = this.store.user();
      if (user) {
        untracked(() =>
          this.profileForm().reset({ username: user.username, timezone: user.timezone }),
        );
      }
    });
  }

  protected async upload(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) {
      notifyError(new ApiError('Sube una imagen JPG, PNG o WebP.', 400));
      return;
    }
    if (file.size > MAX_BYTES) {
      notifyError(new ApiError('La imagen debe pesar 2 MB o menos.', 413));
      return;
    }
    this.uploading.set(true);
    await attempt(() => this.store.uploadPicture(file), 'Foto actualizada.');
    this.uploading.set(false);
  }

  protected removePicture(): Promise<boolean> {
    return attempt(() => this.store.removePicture(), 'Foto eliminada.');
  }
}
