import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { type ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  provideRouter,
  TitleStrategy,
  withAutoCleanupInjectors,
  withComponentInputBinding,
  withInMemoryScrolling,
  withViewTransitions,
} from '@angular/router';
// Straight from its file: the index would bring the whole sidebar to the first load.
import { provideHlmSidebarConfig } from '@components/ui/sidebar/src/lib/hlm-sidebar.token';
import { provideSpartanHlm } from '@ui/utils';
import { provideAuth } from '@features/auth/provide-auth';
import { authInterceptor } from '@lib/api/auth.interceptor';
import { errorInterceptor } from '@lib/api/error.interceptor';
import { wakeInterceptor } from '@lib/api/wake.interceptor';
import { provideEventModifiers } from '@lib/events/modifier-event.plugin';
import { AppTitleStrategy } from '@lib/page-title';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withAutoCleanupInjectors(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
      withViewTransitions({ skipInitialTransition: true }),
    ),
    { provide: TitleStrategy, useExisting: AppTitleStrategy },
    provideHttpClient(withInterceptors([errorInterceptor, authInterceptor, wakeInterceptor])),
    provideAuth(),
    provideEventModifiers(),
    provideSpartanHlm(),
    provideHlmSidebarConfig({
      sidebarWidth: '17rem',
      sidebarCookieName: 'ftask_sidebar',
      closeMobileSidebarOnMenuButtonClick: true,
    }),
  ],
};
