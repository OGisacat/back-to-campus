import { arrivals } from '../../src/server/visits-service.mjs';
export function onRequest(ctx) {
  return arrivals.handle(ctx);
}
