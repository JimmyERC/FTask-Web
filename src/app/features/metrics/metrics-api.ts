import { httpResource } from '@angular/common/http';
import type { Estimation, Metrics, Period, Timeline } from './metrics.types';

const URL = '/api/v1/metrics';

export const metricsResource = (period: () => Period) =>
  httpResource<Metrics>(() => ({ url: URL, params: { period: period() } }));

export const timelineResource = (period: () => Period) =>
  httpResource<Timeline>(() => ({ url: `${URL}/timeline`, params: { period: period() } }));

export const estimationResource = () => httpResource<Estimation>(() => `${URL}/estimation`);
