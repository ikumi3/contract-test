const request = require('supertest');
const app = require('../src/server');

describe('MS-A API', () => {
  describe('GET /api/users/:id', () => {
    it('既存のユーザーIDでユーザー情報を取得できる', async () => {
      const response = await request(app)
        .get('/api/users/123')
        .expect(200);

      expect(response.body).toHaveProperty('id', 123);
      expect(response.body).toHaveProperty('name');
      expect(response.body).toHaveProperty('email');
    });

    it('存在しないユーザーIDで404エラーが返る', async () => {
      const response = await request(app)
        .get('/api/users/999')
        .expect(404);

      expect(response.body).toHaveProperty('error');
    });
  });
});

