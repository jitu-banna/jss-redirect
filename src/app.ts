import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { errorHandler } from './middleware/error-handler.middleware.js';
import { requestIdMiddleware } from './middleware/request-id.middleware.js';
import { analyticsRoutes } from './modules/analytics/analytics.routes.js';
import { healthRoutes } from './modules/health/health.routes.js';
import { redirectRoutes } from './modules/redirects/redirect.routes.js';
import { trackingRoutes } from './modules/tracking/tracking.routes.js';
import type { AppEnv } from './types/hono-env.js';

const app = new Hono<AppEnv>();

// CORS — must be registered before every other middleware/route.
// Bearer-token auth (no cookies/sessions), so wildcard origin is safe.
// Preflight OPTIONS is answered here and never reaches downstream middleware.
app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  exposeHeaders: ['x-request-id', 'Retry-After', 'Content-Disposition'],
  maxAge: 86400,
}));

app.use('*', requestIdMiddleware);
app.onError(errorHandler);
app.notFound((c) => c.json({
  error: {
    code: 'NOT_FOUND',
    message: 'The requested route was not found.',
  },
  requestId: c.get('requestId'),
}, 404));

app.get('/', (c) => c.json({ service: 'jss-redirect', status: 'ok' }));
app.route('/', healthRoutes);
app.route('/', redirectRoutes);
app.route('/api/tracking', trackingRoutes);
app.route('/api/analytics', analyticsRoutes);

export default app;