const axios = require('axios');

class UserClient {
  constructor(baseURL) {
    this.http = axios.create({
      baseURL,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  async getUserById(userId) {
    try {
      const res = await this.http.get(`/api/users/${userId}`);
      return res.data;
    } catch (err) {
      if (err && err.response) {
        throw new Error(`API Error: ${err.response.status}`);
      }
      throw err;
    }
  }
}

module.exports = UserClient;
