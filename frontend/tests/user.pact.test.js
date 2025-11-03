const path = require('path');
const { PactV3, MatchersV3 } = require('@pact-foundation/pact');
const UserClient = require('../src/userClient');

const consumerName = 'FrontendConsumer';
const providerName = 'MSAProvider';

const provider = new PactV3({
  consumer: consumerName,
  provider: providerName,
  dir: path.resolve(process.cwd(), 'pacts'),
  logLevel: 'info'
});

describe('Frontend → MS-A pact', () => {
  describe('GET /api/users/:id', () => {
    it('既存ユーザー（123）を取得できる', async () => {
      provider
        .given('ユーザーID 123が存在する')
        .uponReceiving('ユーザー123取得リクエスト')
        .withRequest({
          method: 'GET',
          path: '/api/users/123',
          headers: { 'Content-Type': MatchersV3.like('application/json') }
        })
        .willRespondWith({
          status: 200,
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
          body: {
            id: 123,
            name: MatchersV3.like('山田太郎'),
            email: MatchersV3.like('yamada@example.com')
          }
        });

      await provider.executeTest(async (mockServer) => {
        const client = new UserClient(`http://localhost:${mockServer.port}`);
        const user = await client.getUserById(123);
        expect(user.id).toBe(123);
        expect(user).toHaveProperty('name');
        expect(user).toHaveProperty('email');
      });
    });

    it('存在しないユーザー（999）は404エラー', async () => {
      provider
        .given('ユーザーID 999は存在しない')
        .uponReceiving('ユーザー999取得リクエスト')
        .withRequest({
          method: 'GET',
          path: '/api/users/999'
        })
        .willRespondWith({
          status: 404,
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
          body: { error: MatchersV3.like('ユーザーが見つかりません') }
        });

      await provider.executeTest(async (mockServer) => {
        const client = new UserClient(`http://localhost:${mockServer.port}`);
        await expect(client.getUserById(999)).rejects.toThrow('API Error: 404');
      });
    });
  });
});
