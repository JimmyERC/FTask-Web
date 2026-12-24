import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, minLength, required } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { HlmButton } from '@ui/button';
import { HlmInput } from '@ui/input';
import { deviceTimezone } from '@lib/dates';
import { FormError } from '@lib/forms/form-error';
import { FormFieldLayout } from '@lib/forms/form-field';
import { onSubmit } from '@lib/forms/submit-errors';
import { AuthApi } from '../auth-api';
import { emailRules, newPasswordRules } from '../auth-forms';

@Component({
  selector: 'ft-register-page',
  imports: [RouterLink, FormField, FormRoot, HlmButton, HlmInput, FormError, FormFieldLayout],
  template: `
    <h1 class="font-display text-3xl leading-tight">Crea tu cuenta</h1>
    <p class="text-muted-foreground mt-2 text-sm">
      Tus días se cuentan con la hora de {{ timezone.replaceAll('_', ' ') }}. Puedes cambiarla en tu
      perfil.
    </p>

    <form method="post" [formRoot]="form" class="mt-7 grid gap-5 short:mt-4 short:gap-3">
      <ft-field label="Nombre" [of]="form.username">
        <input hlmInput type="text" autocomplete="nickname" [formField]="form.username" />
      </ft-field>
      <ft-field label="Correo" [of]="form.email">
        <input hlmInput type="email" autocomplete="username" [formField]="form.email" />
      </ft-field>
      <ft-field label="Contraseña" hint="8 caracteres o más." [of]="form.password">
        <input hlmInput type="password" autocomplete="new-password" [formField]="form.password" />
      </ft-field>
      <ft-form-error [of]="form" />
      <button hlmBtn size="lg" type="submit" [disabled]="form().submitting()">
        {{ form().submitting() ? 'Creando cuenta…' : 'Crear cuenta' }}
      </button>
    </form>

    <p class="text-muted-foreground mt-7 text-center short:mt-4 text-sm">
      ¿Ya tienes cuenta?
      <a
        routerLink="/acceso"
        class="text-primary-ink font-medium underline-offset-4 hover:underline"
        >Entrar</a
      >
    </p>
  `,
})
export class RegisterPage {
  private readonly api = inject(AuthApi);
  private readonly router = inject(Router);
  protected readonly timezone = deviceTimezone();

  private readonly model = signal({ username: '', email: '', password: '' });
  protected readonly form = form(
    this.model,
    (path) => {
      required(path.username, { message: 'Escribe cómo quieres que te llamemos.' });
      minLength(path.username, 3, { message: 'Usa 3 caracteres o más.' });
      maxLength(path.username, 30, { message: 'Usa 30 caracteres o menos.' });
      emailRules(path.email);
      newPasswordRules(path.password);
    },
    {
      submission: {
        action: onSubmit(async () => {
          const registration = { ...this.model(), timezone: this.timezone };
          await this.api.register(registration);
          await this.router.navigate(['/verificar-correo'], {
            state: { email: registration.email },
          });
        }),
      },
    },
  );
}
