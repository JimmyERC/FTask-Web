import {
  linkedSignal,
  type Resource,
  resourceFromSnapshots,
  type ResourceSnapshot,
} from '@angular/core';

/**
 * Keeps showing the last value while the next one loads, so changing a filter or
 * a year does not blink back to the skeleton.
 */
export function withPreviousValue<T>(resource: Resource<T>): Resource<T> {
  const snapshot = linkedSignal<ResourceSnapshot<T>, ResourceSnapshot<T>>({
    source: resource.snapshot,
    computation: (current, previous) =>
      current.status === 'loading' && previous && previous.value.status !== 'error'
        ? { status: 'loading', value: previous.value.value }
        : current,
  });
  return resourceFromSnapshots(snapshot);
}
