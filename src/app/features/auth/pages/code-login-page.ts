import { Component, inject, input, signal } from '@angular/core';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { HlmButton } from '@ui/button';
import { HlmInput } from '@ui/input';
import { FormError } from '@lib/forms/form-error';
import { FormFieldLayout } from '@lib/forms/form-field';
import { onSubmit } from '@lib/forms/submit-errors';
import { AuthApi } from '../auth-api';
import { codeRules, emailRules } from '../auth-forms';
import { CodeInput } from '../code-input';
import { ResendCode } from '../resend-code';
import { SessionStore } from '../session-store';

/** Two steps: ask for the code and use it. */
@Component({
  selector: 'ft-code-login-page',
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
    @if (!sentTo()) {
      <h1 class="font-display text-3xl leading-tight">Entra sin contraseña</h1>
      <p class="text-muted-foreground mt-2 text-sm">Te enviamos un código que dura 10 minutos.</p>
      <form [formRoot]="emailForm" class="mt-7 grid gap-5 short:mt-4 short:gap-3">
        <ft-field label="Correo" [of]="emailForm.email">
          <input hlmInput type="email" autocomplete="username" [formField]="emailForm.email" />
        </ft-field>
        <ft-form-error [of]="emailForm" />
        <button hlmBtn size="lg" type="submit" [disabled]="emailForm().submitting()">
          {{ emailForm().submitting() ? 'Enviando…' : 'Enviar código' }}
        </button>
      </form>
    } @else {
      <h1 class="font-display text-3xl leading-tight">Revisa tu correo</h1>
      <p class="text-muted-foreground mt-2 text-sm">
        Si {{ sentTo() }} tiene cuenta, el código ya va en camino.
      </p>
      <form [formRoot]="codeForm" class="mt-7 grid gap-5 short:mt-4 short:gap-3">
        <ft-code-input [field]="codeForm.code" />
        <ft-form-error [of]="codeForm" />
        <button hlmBtn size="lg" type="submit" [disabled]="codeForm().submitting()">
          {{ codeForm().submitting() ? 'Entrando…' : 'Entrar' }}
        </button>
      </form>
      <div class="mt-3 grid gap-1">
        <ft-resend-code [send]="resend" />
        <button hlmBtn type="button" variant="ghost" (click)="sentTo.set('')">
          Usar otro correo
        </button>
      </div>
    }
    <p class="mt-7 text-center short:mt-4 text-sm">
      <a
        routerLink="/acceso"
        queryParamsHandling="preserve"
        class="text-primary-ink font-medium underline-offset-4 hover:underline"
        >Entrar con contraseña</a
      >
    </p>
  `,
})
export class CodeLoginPage {
  readonly volver = input<string>();

  private readonly api = inject(AuthApi);
  private readonly session = inject(SessionStore);

  protected readonly sentTo = signal('');
  protected readonly resend = () => this.api.requestLoginCode(this.sentTo());

  private readonly emailModel = signal({ email: '' });
  protected readonly emailForm = form(this.emailModel, (path) => emailRules(path.email), {
    submission: {
      action: onSubmit(async () => {
        const { email } = this.emailModel();
        await this.api.requestLoginCode(email);
        this.sentTo.set(email);
      }),
    },
  });

  private readonly codeModel = signal({ code: '' });
  protected readonly codeForm = form(this.codeModel, (path) => codeRules(path.code), {
    submission: {
      action: onSubmit(async () => {
        const { code } = this.codeModel();
        const tokens = await this.api.loginWithCode({ email: this.sentTo(), code });
        await this.session.enter(tokens, this.volver());
      }),
    },
  });
}
