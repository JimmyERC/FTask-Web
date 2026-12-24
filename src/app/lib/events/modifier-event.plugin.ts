import {
  DOCUMENT,
  type EnvironmentProviders,
  inject,
  Injectable,
  type ListenerOptions,
  makeEnvironmentProviders,
} from '@angular/core';
import { EVENT_MANAGER_PLUGINS, EventManagerPlugin } from '@angular/platform-browser';

const MODIFIERS: Readonly<Record<string, (event: Event) => void>> = {
  prevent: (event) => event.preventDefault(),
  stop: (event) => event.stopPropagation(),
};

/**
 * Lets templates write `(click.stop)` or `(submit.prevent)`. It delegates to the
 * manager, so Angular still removes the listener with the view.
 */
@Injectable()
export class ModifierEventPlugin extends EventManagerPlugin {
  constructor() {
    super(inject(DOCUMENT));
  }

  override supports(eventName: string): boolean {
    return eventName
      .split('.')
      .slice(1)
      .some((part) => part in MODIFIERS);
  }

  override addEventListener(
    element: HTMLElement,
    eventName: string,
    handler: (event: Event) => unknown,
    options?: ListenerOptions,
  ) {
    const parts = eventName.split('.');
    const modifiers = parts.filter((part, index) => index > 0 && part in MODIFIERS);
    const event = parts.filter((part, index) => index === 0 || !(part in MODIFIERS)).join('.');
    const listener = (domEvent: Event) => {
      for (const modifier of modifiers) MODIFIERS[modifier](domEvent);
      return handler(domEvent);
    };
    return this.manager.addEventListener(element, event, listener, options);
  }
}

export function provideEventModifiers(): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: EVENT_MANAGER_PLUGINS, useClass: ModifierEventPlugin, multi: true },
  ]);
}
