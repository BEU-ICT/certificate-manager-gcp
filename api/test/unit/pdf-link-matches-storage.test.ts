import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { FsStorageGateway, registerFsPublicPdfRoutes } from '../../src/adapters/fs/index.js';
import { GcsStorageGateway } from '../../src/adapters/gcs/gcs-storage-gateway.js';
import { S3StorageGateway } from '../../src/adapters/s3/s3-storage-gateway.js';
import { buildApp } from '../../src/app.js';
import { DefaultPublicPdfService } from '../../src/modules/pdf/index.js';
import type { StorageGateway } from '../../src/ports/index.js';
import { buildServices } from '../../src/services.js';
import { sampleCertificate, sampleTemplate } from '../../src/testing/contracts/index.js';
import { createFakes, fakeToken } from '../../src/testing/fakes/index.js';
import { FakeGcsClient } from './fakes/fake-gcs-client.js';
import { FakeS3Client } from './fakes/fake-s3-client.js';

/**
 * Every PDF link the API hands out must be the address at which the storage backend serves the
 * object. `serve` plays that backend: it resolves a URL the way the real one does, independently
 * of `StorageGateway.publicUrl`.
 */
const PDF = Buffer.from('%PDF-1.7 stub');

interface Backend {
  storage: StorageGateway;
  serve: (url: string, app: FastifyInstance) => Promise<Buffer | undefined>;
}

const cleanups: (() => Promise<unknown>)[] = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

/** Object name behind `base`, or undefined when the URL is outside it. */
const keyBelow = (url: string, base: string): string | undefined =>
  url.startsWith(`${base}/`) ? decodeURIComponent(url.slice(base.length + 1)) : undefined;

const backends: Record<string, () => Promise<Backend>> = {
  // infra/deploy-api.sh: https://storage.googleapis.com/<bucket>/<object>
  gcs: () => {
    const client = new FakeGcsClient();
    const base = 'https://storage.googleapis.com/p-pdfs';
    return Promise.resolve({
      storage: new GcsStorageGateway({
        client,
        templatesBucket: 'p-templates',
        pdfBucket: 'p-pdfs',
        pdfPublicBaseUrl: base,
      }),
      serve: (url) =>
        Promise.resolve(client.buckets.get('p-pdfs')?.get(keyBelow(url, base) ?? '')?.body),
    });
  },
  // docker-compose.onprem.yml + nginx: <origin>/pdfs/<object> -> bucket cm-pdfs
  s3: () => {
    const client = new FakeS3Client();
    const base = 'https://certs.example.test/pdfs';
    const storage = new S3StorageGateway({
      client,
      templatesBucket: 'cm-templates',
      pdfBucket: 'cm-pdfs',
      pdfPublicBaseUrl: base,
    });
    return Promise.resolve({
      storage,
      serve: async (url) => {
        const key = keyBelow(url, base);
        return key !== undefined && client.objects.has(`cm-pdfs/${key}`)
          ? ((await storage.get('pdfs', key)) ?? undefined)
          : undefined;
      },
    });
  },
  // Local profile: the API itself serves /pdfs/<object>
  fs: async () => {
    const root = await mkdtemp(join(tmpdir(), 'cm-pdf-link-'));
    cleanups.push(() => rm(root, { recursive: true, force: true }));
    return {
      storage: new FsStorageGateway(root, 'http://localhost:8080'),
      serve: async (url, app) => {
        const { origin, pathname } = new URL(url);
        const res = await app.inject({ method: 'GET', url: pathname });
        return origin === 'http://localhost:8080' && res.statusCode === 200
          ? res.rawPayload
          : undefined;
      },
    };
  },
};

describe.each(Object.entries(backends))('PDF links with STORAGE_ADAPTER=%s', (name, make) => {
  it('redirect, public pdfUrl and admin pdfUrl all open the stored PDF', async () => {
    const { storage, serve } = await make();
    const ports = { ...createFakes(), storage };
    const template = sampleTemplate();
    const certificate = sampleCertificate({ templateId: template.reference });
    await ports.templates.create(template);
    await ports.certificates.create(certificate);
    const base = buildServices(ports);
    const publicPdf = new DefaultPublicPdfService({
      certificates: ports.certificates,
      templates: base.templates,
      pdf: { render: () => Promise.resolve(PDF) },
      storage,
      ids: ports.ids,
      clock: ports.clock,
    });
    const app = buildApp({ ports, services: { ...base, publicPdf } });
    if (storage instanceof FsStorageGateway) registerFsPublicPdfRoutes(app, storage);
    cleanups.push(() => app.close());

    const publicPath = `/api/v1/public/certificates/${certificate.id}`;
    const redirect = await app.inject({ method: 'GET', url: `${publicPath}/pdf` });
    expect(redirect.statusCode).toBe(302);
    const location = redirect.headers.location as string;
    expect((await serve(location, app))?.equals(PDF), `${name}: ${location}`).toBe(true);

    const details = await app.inject({ method: 'GET', url: publicPath });
    expect(details.json<{ pdfUrl: string }>().pdfUrl).toBe(location);
    const admin = await app.inject({
      method: 'GET',
      url: `/api/v1/admin/certificates/${certificate.id}`,
      headers: { authorization: `Bearer ${fakeToken('admin-1', 'admin')}` },
    });
    expect(admin.json<{ pdfUrl: string }>().pdfUrl).toBe(location);
  });
});

it('the on-premises stack points PDF_PUBLIC_BASE_URL at the path nginx serves', async () => {
  const root = new URL('../../../', import.meta.url);
  const compose = await readFile(new URL('docker-compose.onprem.yml', root), 'utf8');
  const nginx = await readFile(new URL('infra/onprem/nginx/default.conf', root), 'utf8');
  expect(compose).toContain('PDF_PUBLIC_BASE_URL: ${PUBLIC_ORIGIN}/pdfs\n');
  expect(nginx).toMatch(/location \/pdfs\/ \{[\s\S]*?proxy_pass http:\/\/minio:9000\/cm-pdfs\/;/);
});
