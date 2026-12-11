/**
 * Composition root for the data layer. The app calls createServices() once
 * and passes the result to features. Nothing else builds a client.
 */
import { createHttp } from './http.js';
import { createCatalogService } from './catalog.service.js';
import { createUserService } from './user.service.js';
import { createTelemetryService } from './telemetry.service.js';

export function createServices({ cloud, provider, getAccessToken, staticFetch, cache, dntOn, fetchImpl, onServerError, onError }) {
  const http = createHttp({
    baseUrl: cloud && cloud.url,
    anonKey: cloud && cloud.anonKey,
    getAccessToken,
    fetchImpl,
    onServerError,
    onError,
  });
  return {
    http,
    catalog: createCatalogService({ http, provider, staticFetch, cache }),
    user: createUserService({ http }),
    telemetry: createTelemetryService({ http, dntOn }),
  };
}
