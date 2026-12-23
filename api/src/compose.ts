import {
  AUTH_PROVIDERS,
  DB_ADAPTERS,
  EMAIL_PROVIDERS,
  QUEUE_ADAPTERS,
  STORAGE_ADAPTERS,
  type Config,
} from './config.js';
import {
  AdapterError,
  AdapterRegistry,
  type AdapterContext,
  type AdapterFactory,
  type AdapterRegistration,
  type Registries,
} from './adapters/registry.js';
import { InProcessEventBus } from './adapters/in-process/event-bus.js';
import { InProcessRateLimiter } from './adapters/in-process/rate-limiter.js';
import { RandomIdGenerator } from './adapters/system/id-generator.js';
import { registerMemoryAdapters } from './adapters/memory/index.js';
import { SystemClock } from './adapters/system/clock.js';
import { buildServices } from './services.js';
import type { FitChecker } from './modules/certificates/index.js';
import {
  createInProcessSendEmailTask,
  FallbackEmailSender,
  createSendEmailHandler,
  registerIssuedEmailSubscriber,
} from './modules/notifications/index.js';
import { inProcessTaskHandlers } from './adapters/in-process/task-handlers.js';
import { SEND_EMAIL_HANDLER } from './shared/email-task.js';
import { createLogger } from './http/logging/logger.js';
import type { EmailSender, StorageGateway } from './ports/index.js';
import type { AuthPorts, Ports, QueuePorts, RepositoryPorts, Services } from './wiring.js';

/**
 * Composition root: the only place that knows which adapter implements which port.
 * No module imports this file. Adapter factories are lazy: a factory `import()`s its adapter
 * module (and heavy vendor SDK) only when that adapter is selected.
 */

/**
 * Built-in registrations, applied by {@link defaultRegistries}. A real adapter adds a lazy
 * factory, e.g. `(r) => r.db.register('firestore', async (ctx) => (await import('./adapters/firestore/index.js')).create(ctx))`.
 * Exported mutable only so that process-level test preloads can add stubs.
 */
export const builtinRegistrations: AdapterRegistration[] = [
  registerMemoryAdapters,
  (r) =>
    r.db.register('firestore', async (ctx) =>
      (await import('./adapters/firestore/index.js')).createRepositories(ctx),
    ),
  (r) =>
    r.db.register('postgres', async (ctx) =>
      (await import('./adapters/postgres/index.js')).createRepositories(ctx),
    ),
  (r) =>
    r.storage.register('gcs', async (ctx) =>
      (await import('./adapters/gcs/index.js')).createStorageGateway(ctx),
    ),
  (r) =>
    r.queue.register('bullmq', async (ctx) =>
      (await import('./adapters/bullmq/index.js')).createQueuePorts(ctx),
    ),
  (r) =>
    r.storage.register('s3', async (ctx) =>
      (await import('./adapters/s3/index.js')).createStorageGateway(ctx),
    ),
  (r) =>
    r.queue.register('cloud-tasks', async (ctx) =>
      (await import('./adapters/cloud-tasks/index.js')).createQueuePorts(ctx),
    ),
  (r) =>
    r.storage.register('fs', async (ctx) =>
      (await import('./adapters/fs/index.js')).createStorageGateway(ctx),
    ),
  // Replaces the in-memory stand-in registered above. A future `sendgrid` adapter registers the same way.
  (r) =>
    r.email.register('brevo', async (ctx) =>
      (await import('./adapters/brevo/index.js')).createEmailSender(ctx),
    ),
  (r) =>
    r.email.register('smtp', async (ctx) =>
      (await import('./adapters/smtp/index.js')).createEmailSender(ctx),
    ),
  (r) =>
    r.auth.register('oidc', async (ctx) =>
      (await import('./adapters/oidc/index.js')).createAuthPorts(ctx),
    ),
  (r) =>
    r.email.register('file', async (ctx) =>
      (await import('./adapters/file/index.js')).createEmailSender(ctx),
    ),
];

/** Registries with the names defined by the configuration plus the built-in registrations. */
export function defaultRegistries(): Registries {
  const registries: Registries = {
    db: new AdapterRegistry<RepositoryPorts>('DB_ADAPTER', DB_ADAPTERS),
    storage: new AdapterRegistry<StorageGateway>('STORAGE_ADAPTER', STORAGE_ADAPTERS),
    queue: new AdapterRegistry<QueuePorts>('QUEUE_ADAPTER', QUEUE_ADAPTERS),
    auth: new AdapterRegistry<AuthPorts>('AUTH_PROVIDER', AUTH_PROVIDERS),
    email: new AdapterRegistry<EmailSender>('EMAIL_PROVIDER', EMAIL_PROVIDERS),
  };
  for (const register of builtinRegistrations) register(registries);
  return registries;
}

export type Env = Readonly<Record<string, string | undefined>>;

export interface AdapterSelection {
  readonly db: string;
  readonly storage: string;
  readonly queue: string;
  readonly auth: string;
  readonly email: string;
  readonly emailFallback: string | undefined;
}

/**
 * Chooses adapter names. Config decides; the only addition is the local profile
 * (NODE_ENV=development): when FIRESTORE_EMULATOR_HOST is set and DB_ADAPTER was not given
 * explicitly, Firestore (the emulator) replaces the in-memory default. The Firebase Auth
 * emulator needs no switch because the `firebase` adapter honours FIREBASE_AUTH_EMULATOR_HOST itself.
 */
export function selectAdapters(config: Config, env: Env = {}): AdapterSelection {
  let db: string = config.adapters.db;
  if (config.env === 'development' && env['FIRESTORE_EMULATOR_HOST'] && !env['DB_ADAPTER']) {
    db = 'firestore';
  }
  return {
    db,
    storage: config.adapters.storage,
    queue: config.adapters.queue,
    auth: config.adapters.auth,
    email: config.email.provider,
    emailFallback:
      config.flags.emailFallback && config.email.fallbackProvider
        ? config.email.fallbackProvider
        : undefined,
  };
}

export interface Composition {
  readonly config: Config;
  readonly ports: Ports;
  readonly services: Services;
  /** The send-email task handler; served by `/internal/tasks/send-email` and the in-process queue. */
  readonly sendEmail: ReturnType<typeof createSendEmailHandler>;
  /** E-mails the primary and, when active, the fallback provider may send per UTC day. */
  readonly emailDailyCap: number;
  /** Drains the queue worker and closes adapter connections (graceful shutdown). */
  readonly close: () => Promise<void>;
}

/**
 * Builds every port selected by `config` and constructs the module services.
 * Throws {@link AdapterError} for unknown or unavailable adapters.
 */
export async function compose(
  config: Config,
  registries: Registries = defaultRegistries(),
  env: Env = {},
): Promise<Composition> {
  const ctx: AdapterContext = { config };
  const sel = selectAdapters(config, env);
  const [repositories, storage, queue, auth, email, emailFallback] = await Promise.all([
    registries.db.resolve(sel.db, ctx),
    registries.storage.resolve(sel.storage, ctx),
    registries.queue.resolve(sel.queue, ctx),
    registries.auth.resolve(sel.auth, ctx),
    registries.email.resolve(sel.email, ctx),
    sel.emailFallback === undefined
      ? Promise.resolve(undefined)
      : registries.email.resolve(sel.emailFallback, ctx),
  ]);
  const clock = new SystemClock();
  // Subscribers are registered here, in the composition root, never in publisher modules.
  const logger = createLogger({ level: config.logLevel, gcpProject: config.gcpProject });
  const eventBus = new InProcessEventBus(logger);
  const rateLimiter =
    config.adapters.rateLimiter === 'redis'
      ? (await import('./adapters/redis/index.js')).createRateLimiter(ctx, clock)
      : new InProcessRateLimiter(clock);
  const ports: Ports = {
    clock,
    ids: new RandomIdGenerator(),
    ...repositories,
    storage,
    ...queue,
    ...auth,
    // With a fallback, quota errors of the primary spill over to it; the handler's daily-cap path
    // addresses `emailFallback` directly (see notifications README).
    emailSender: emailFallback
      ? new FallbackEmailSender(email, emailFallback, logger, {
          primary: sel.email,
          fallback: sel.emailFallback as string,
        })
      : email,
    ...(emailFallback ? { emailFallback } : {}),
    rateLimiter,
    eventBus,
  };
  // Issuance (POST /api/v1/admin/certificates) is served only with a FitChecker. The real
  // PdfService is built inside buildServices, so it is resolved lazily (first request).
  const fitChecker: FitChecker = {
    checkFit: (certificate, template) => services.pdf.checkFit(certificate, template),
  };
  const services = buildServices(ports, undefined, {
    templateCacheMb: config.templateCacheMb,
    statsCacheSeconds: config.statsCacheSeconds,
    publicBaseUrl: config.publicBaseUrl,
    pdf: config.pdf,
    logger,
    fitChecker,
  });
  registerIssuedEmailSubscriber(eventBus, {
    certificates: services.certificates,
    taskQueue: ports.taskQueue,
    logger,
  });
  // One handler for both paths: Cloud Tasks calls the HTTP route, QUEUE_ADAPTER=in-process runs it here.
  const sendEmail = createSendEmailHandler({
    certificates: services.certificates,
    emailSender: ports.emailSender,
    logger,
    publicBaseUrl: config.publicBaseUrl,
    emailLanguageOf: async (eventId) => (await services.events.get(eventId)).emailLanguage,
    from: { address: config.email.fromAddress, replyTo: config.email.replyTo },
    quota: {
      store: ports.emailQuota,
      taskQueue: ports.taskQueue,
      clock,
      primary: { provider: config.email.provider, dailyCap: config.email.dailyCap },
      ...(ports.emailFallback && config.email.fallbackProvider
        ? {
            fallback: {
              sender: ports.emailFallback,
              provider: config.email.fallbackProvider,
              dailyCap: config.email.fallbackDailyCap,
            },
          }
        : {}),
    },
  });
  inProcessTaskHandlers.set(SEND_EMAIL_HANDLER, createInProcessSendEmailTask(sendEmail));
  // Handlers are registered: a queue with its own worker may start consuming now.
  queue.start?.();
  const close = async (): Promise<void> => {
    await queue.close?.();
    await repositories.close?.();
  };
  const emailDailyCap =
    config.email.dailyCap +
    (ports.emailFallback && config.email.fallbackProvider ? config.email.fallbackDailyCap : 0);
  return { config, ports, services, sendEmail, emailDailyCap, close };
}

export { AdapterError, AdapterRegistry, buildServices };
export type { AdapterContext, AdapterFactory, AdapterRegistration, Registries };
