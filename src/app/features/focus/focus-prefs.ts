import { computed, Service, signal } from '@angular/core';
import { isRecord, readStored, writeStored } from '@lib/storage';

export const SCENES = [
  { id: 'dunes', label: 'Dunas' },
  { id: 'tide', label: 'Marea' },
  { id: 'orbit', label: 'Órbita' },
  { id: 'plain', label: 'Liso' },
] as const;

export type SceneId = (typeof SCENES)[number]['id'];

interface Prefs {
  scene: SceneId;
  sound: boolean;
  notifications: boolean;
}

const KEY = 'ftask.focus';

const isPrefs = (value: unknown): value is Prefs =>
  isRecord(value) &&
  SCENES.some(({ id }) => id === value['scene']) &&
  typeof value['sound'] === 'boolean' &&
  typeof value['notifications'] === 'boolean';

/** Choices that belong to this device, not to the account. */
@Service()
export class FocusPrefs {
  private readonly prefs = signal<Prefs>(
    readStored(KEY, isPrefs) ?? { scene: 'dunes', sound: true, notifications: false },
  );

  readonly scene = computed(() => this.prefs().scene);
  readonly sound = computed(() => this.prefs().sound);
  readonly notifications = computed(() => this.prefs().notifications);

  set(changes: Partial<Prefs>): void {
    this.prefs.update((prefs) => ({ ...prefs, ...changes }));
    writeStored(KEY, this.prefs());
  }
}
