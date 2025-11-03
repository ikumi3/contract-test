const express = require('express');
const cors = require('cors');
const UserService = require('./userService');

const app = express();
const userService = new UserService();

app.use(cors());
app.use(express.json());

// ユーザー情報取得API
app.get('/api/users/:id', (req, res) => {
  const userId = parseInt(req.params.id);
  const user = userService.getUserById(userId);

  if (!user) {
    return res.status(404).json({
      error: 'ユーザーが見つかりません'
    });
  }

  res.json(user);
});

// 直接起動時のみポートをListen
if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`MS-A APIサーバーがポート ${PORT} で起動しました`);
  });
}

module.exports = app;

