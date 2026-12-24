import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { HlmButton } from '@ui/button';
import { HlmInput } from '@ui/input';
import { notifySuccess } from '@lib/feedback';
import { FormError } from '@lib/forms/form-error';
import { FormFieldLayout } from '@lib/forms/form-field';
import { onSubmit } from '@lib/forms/submit-errors';
import { AuthApi } from '../auth-api';
import { codeRules, EMPTY_CODE, emailFromNavigation, emailRules } from '../auth-forms';
import { CodeInput } from '../code-input';
import { ResendCode } from '../resend-code';

@Component({
  selector: 'ft-verify-email-page',
  imports: [
    RouterLink,
    FormField,
    FormRoot,
    HlmButton,
    HlmInput,
    FormError,
    FormFieldLayout,
    CodeInput,
    ResendCode,
  ],
  template: `
    <h1 class="font-display text-3xl leading-tight">Confirma tu correo</h1>
    <p class="text-muted-foreground mt-2 text-sm">
      {{
        knownEmail
          ? 'Escribe el código que enviamos a ' + knownEmail + '. Dura 10 minutos.'
          : 'Escribe tu correo y el código que te enviamos.'
      }}
    </p>
    <form [formRoot]="form" class="mt-7 grid gap-5 short:mt-4 short:gap-3">
      @if (!knownEmail) {
        <ft-field label="Correo" [of]="form.email">
          <input hlmInput type="email" autocomplete="username" [formField]="form.email" />
        </ft-field>
      }
      <ft-code-input [field]="form.code" />
      <ft-form-error [of]="form" />
      <button hlmBtn size="lg" type="submit" [disabled]="form().submitting()">
        {{ form().submitting() ? 'Confirmando…' : 'Confirmar correo' }}
      </button>
    </form>
    <div class="mt-3"><ft-resend-code [send]="resend" /></div>
    <p class="mt-7 text-center short:mt-4 text-sm">
      <a
        routerLink="/acceso"
        class="text-primary-ink font-medium underline-offset-4 hover:underline"
        >Volver a entrar</a
      >
    </p>
  `,
})
export class VerifyEmailPage {
  private readonly api = inject(AuthApi);
  private readonly router = inject(Router);
  protected readonly knownEmail = emailFromNavigation();

  private readonly model = signal({ ...EMPTY_CODE, email: this.knownEmail });
  protected readonly resend = () => this.api.resendVerification(this.model().email);
  protected readonly form = form(
    this.model,
    (path) => {
      emailRules(path.email);
      codeRules(path.code);
    },
    {
      submission: {
        action: onSubmit(async () => {
          const { email } = this.model();
          await this.api.verifyEmail(this.model());
          notifySuccess('Correo confirmado. Ya puedes entrar.');
          await this.router.navigate(['/acceso'], { state: { email } });
        }),
      },
    },
  );
}
