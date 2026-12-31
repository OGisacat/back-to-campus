import { onRequest as serve } from '../../src/server/return-service.mjs';
export function onRequest(context) {
  return serve(context);
}
