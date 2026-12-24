import { Component, computed, input } from '@angular/core';
import type { User } from '@features/profile/profile.types';

@Component({
  selector: 'ft-user-avatar',
  host: {
    class:
      'bg-secondary text-secondary-foreground grid shrink-0 place-items-center overflow-hidden rounded-full font-semibold select-none',
    'aria-hidden': 'true',
  },
  template: `
    @if (user()?.profilePictureUrl; as url) {
      <img [src]="url" alt="" class="size-full object-cover" />
    } @else {
      {{ initial() }}
    }
  `,
})
export class UserAvatar {
  readonly user = input<Pick<User, 'username' | 'profilePictureUrl'>>();
  protected readonly initial = computed(() => this.user()?.username.charAt(0).toUpperCase() ?? '');
}
