/**
 * UserService - ユーザー情報を管理するサービス
 * このサービスがProvider（APIを提供する側）の実装です
 */

// モックデータベース（実際のプロジェクトではDBを使う）
const users = {
  123: {
    id: 123,
    name: '山田太郎',
    email: 'yamada@example.com'
  },
  456: {
    id: 456,
    name: '佐藤花子',
    email: 'sato@example.com'
  }
};

class UserService {
  /**
   * ユーザーIDからユーザー情報を取得
   * @param {number} userId - ユーザーID
   * @returns {Object|null} ユーザー情報、存在しない場合はnull
   */
  getUserById(userId) {
    return users[userId] || null;
  }

  /**
   * テスト用: 特定の状態をセットアップ
   * @param {string} state - 状態名
   */
  setupState(state) {
    // 状態に応じたデータのセットアップ
    if (state === 'ユーザーID 123が存在する') {
      users[123] = {
        id: 123,
        name: '山田太郎',
        email: 'yamada@example.com'
      };
    } else if (state === 'ユーザーID 999は存在しない') {
      delete users[999];
    }
  }
}

module.exports = UserService;

