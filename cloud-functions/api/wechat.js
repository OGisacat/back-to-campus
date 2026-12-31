import { onRequest as sign } from '../../src/server/wechat-service.mjs';
export function onRequest(context) {
  return sign(context);
}
