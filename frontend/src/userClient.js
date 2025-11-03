(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    // Node/CommonJS
    module.exports = factory(require('axios'));
  } else {
    // Browser
    root.UserClient = factory(root.axios);
  }
})(typeof self !== 'undefined' ? self : this, function (axios) {
  function UserClient(baseURL) {
    this.http = axios.create({
      baseURL: baseURL,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  UserClient.prototype.getUserById = async function (userId) {
    try {
      const res = await this.http.get(`/api/users/${userId}`);
      return res.data;
    } catch (err) {
      if (err && err.response) {
        const statusText = err.response.statusText || '';
        const msg = `API Error: ${err.response.status}${statusText ? ' - ' + statusText : ''}`;
        throw new Error(msg);
      }
      throw err;
    }
  };

  return UserClient;
});
