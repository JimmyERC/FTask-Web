import { inject, Service, signal } from '@angular/core';
import { FocusPrefs } from './focus-prefs';
import type { Phase } from './focus.types';

const MESSAGE: Readonly<Record<Phase, { title: string; body: (task?: string) => string }>> = {
  focus: {
    title: 'Terminó el descanso',
    body: () => 'Vuelve cuando quieras al siguiente Pomodoro.',
  },
  short: {
    title: 'Pomodoro terminado',
    body: (task) =>
      task ? `Sumado a «${task}». Toca un descanso corto.` : 'Toca un descanso corto.',
  },
  long: {
    title: 'Pomodoro terminado',
    body: (task) =>
      task ? `Sumado a «${task}». Te ganaste un descanso largo.` : 'Te ganaste un descanso largo.',
  },
};

/** Tells the user that a session ended: a sound and, if they allowed it, a desktop notification. */
@Service()
export class FocusAlerts {
  private readonly prefs = inject(FocusPrefs);
  private audio: AudioContext | null = null;

  readonly permission = signal<NotificationPermission | 'unsupported'>(
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission,
  );

  /** Browsers only allow sound after a click, so the start button calls this. */
  unlock(): void {
    if (typeof AudioContext === 'undefined') return;
    this.audio ??= new AudioContext();
    void this.audio.resume();
  }

  async enableNotifications(): Promise<boolean> {
    if (typeof Notification === 'undefined') return false;
    this.permission.set(await Notification.requestPermission());
    return this.permission() === 'granted';
  }

  phaseEnded(next: Phase, task?: string): void {
    if (this.prefs.sound()) this.chime(next === 'focus' ? [523, 784] : [784, 659, 523]);
    if (!this.prefs.notifications() || this.permission() !== 'granted') return;
    try {
      const { title, body } = MESSAGE[next];
      const notification = new Notification(title, {
        body: body(task),
        icon: '/favicon.svg',
        tag: 'ftask-timer',
      });
      notification.onclick = () => {
        window.focus();
        notification.close();
      };
    } catch {
      // Android only allows them from a service worker: there the sound is enough.
    }
  }

  /** Soft bells made on the spot: rising to work, falling to rest. */
  chime(notes: readonly number[] = [784, 659, 523]): void {
    this.unlock();
    const audio = this.audio;
    if (!audio) return;
    notes.forEach((frequency, index) => {
      const at = audio.currentTime + 0.05 + index * 0.22;
      const volume = audio.createGain();
      volume.gain.setValueAtTime(0, at);
      volume.gain.linearRampToValueAtTime(0.22, at + 0.015);
      volume.gain.exponentialRampToValueAtTime(0.0001, at + 1.5);
      volume.connect(audio.destination);
      const bell = audio.createOscillator();
      bell.frequency.value = frequency;
      bell.connect(volume);
      bell.start(at);
      bell.stop(at + 1.6);
    });
  }
}
