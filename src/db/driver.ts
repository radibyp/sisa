/**
 * TypeScript and Node resolve this file; Metro picks driver.web.ts on web
 * and driver.native.ts on iOS and Android.
 */
export { createDriver } from '@/db/driver.web';
