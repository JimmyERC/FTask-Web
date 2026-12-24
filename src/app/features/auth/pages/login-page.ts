import { Component, inject, input, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { HlmButton } from '@ui/button';
import { HlmInput } from '@ui/input';
import { ApiError } from '@lib/api/api-error';
import { FormError } from '@lib/forms/form-error';
import { FormFieldLayout } from '@lib/forms/form-field';
import { onSubmit } from '@lib/forms/submit-errors';
import { AuthApi } from '../auth-api';
import { emailFromNavigation, emailRules } from '../auth-forms';
import type { Credentials } from '../auth.types';
import { SessionStore } from '../session-store';

@Component({
  selector: 'ft-login-page',
  imports: [RouterLink, FormField, FormRoot, HlmButton, HlmInput, FormError, FormFieldLayout],
  template: `
    <h1 class="font-display text-3xl leading-tight">Hola de nuevo</h1>
    <p class="text-muted-foreground mt-2 text-sm">
      {{
        motivo() === 'sesion'
          ? 'Tu sesión terminó. Entra otra vez y seguimos donde estabas.'
          : 'Entra para seguir con tus proyectos.'
      }}
    </p>

    <form method="post" [formRoot]="form" class="mt-7 grid gap-5 short:mt-4 short:gap-3">
      <ft-field label="Correo" [of]="form.email">
        <input hlmInput type="email" autocomplete="username" [formField]="form.email" />
      </ft-field>
      <ft-field label="Contraseña" [of]="form.password">
        <input
          hlmInput
          type="password"
          autocomplete="current-password"
          [formField]="form.password"
        />
      </ft-field>
      <ft-form-error [of]="form" />
      <button hlmBtn size="lg" type="submit" [disabled]="form().submitting()">
        {{ form().submitting() ? 'Entrando…' : 'Entrar' }}
      </button>
    </form>

    <a
      hlmBtn
      variant="outline"
      size="lg"
      class="mt-3 w-full"
      routerLink="/acceso/codigo"
      queryParamsHandling="preserve"
    >
      Entrar con un código por correo
    </a>
    <p class="text-muted-foreground mt-7 text-center short:mt-4 text-sm">
      ¿Aún no tienes cuenta?
      <a
        routerLink="/registro"
        class="text-primary-ink font-medium underline-offset-4 hover:underline"
        >Crear cuenta</a
      >
    </p>
  `,
})
export class LoginPage {
  /** Query params: why the user is here and where to go back. */
  readonly motivo = input<string>();
  readonly volver = input<string>();

  private readonly api = inject(AuthApi);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);

  private readonly model = signal<Credentials>({ email: emailFromNavigation(), password: '' });
  protected readonly form = form(
    this.model,
    (path) => {
      emailRules(path.email);
      required(path.password, { message: 'Escribe tu contraseña.' });
    },
    { submission: { action: onSubmit(() => this.login()) } },
  );

  private async login(): Promise<void> {
    const credentials = this.model();
    try {
      await this.session.enter(await this.api.login(credentials), this.volver());
    } catch (error) {
      if (error instanceof ApiError && error.status === 403) {
        await this.router.navigate(['/verificar-correo'], { state: { email: credentials.email } });
        return;
      }
      throw error;
    }
  }
}
