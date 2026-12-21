// MZAZI API — provider registry
// Each provider module exports: { id, isConfigured, missingEnvVars, call, drillPayload, normalizerFor }
// Endpoints reference providers by name via the endpoint registry (endpoints table).
import * as davidcyril from './davidcyril';
import * as drexapp from './drexapp';
import * as pollinations from './pollinations';
import * as keyless from './keyless';
import * as ytdl from './ytdl';
import * as social from './social';
import * as myapi from './myapi';
import * as github from './github';

export const providers = {
  davidcyril,
  drexapp,
  pollinations,
  keyless,
  ytdl,
  social,
  myapi,
  github,
};

export function getProvider(name) {
  return providers[name] || null;
}

export function providerForEndpoint(endpoint) {
  if (!endpoint || !endpoint.provider) return null;
  return getProvider(endpoint.provider);
}

export function listProviders() {
  return Object.keys(providers).map(k => ({
    id: providers[k].id || k,
    configured: providers[k].isConfigured(),
    missingEnvVars: providers[k].missingEnvVars ? providers[k].missingEnvVars() : [],
  }));
}
