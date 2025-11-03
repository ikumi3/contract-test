const path = require('path');
const http = require('http');
const { Verifier } = require('@pact-foundation/pact');
const app = require('../src/server');

// Pactファイル（フロントエンド・MS-Bで生成されたもの）
const frontendPact = path.resolve(
  process.cwd(),
  '..',
  'frontend',
  'pacts',
  'FrontendConsumer-MSAProvider.json'
);

const msbPact = path.resolve(
  process.cwd(),
  '..',
  'ms-b',
  'pacts',
  'MSBConsumer-MSAProvider.json'
);

describe('MS-A Provider Pact Verification', () => {
  let server;
  const port = 3001;

  beforeAll((done) => {
    server = http.createServer(app).listen(port, () => done());
  });

  afterAll((done) => {
    if (server) server.close(() => done());
  });

  it('FrontendConsumer / MSBConsumer との契約を満たす', async () => {
    const opts = {
      provider: 'MSAProvider',
      providerBaseUrl: `http://localhost:${port}`,
      pactUrls: [frontendPact, msbPact],
      logLevel: 'info',
      publishVerificationResult: false,
      providerVersion: process.env.GIT_COMMIT || 'dev-local'
    };

    await new Verifier(opts).verifyProvider();
  });
});
