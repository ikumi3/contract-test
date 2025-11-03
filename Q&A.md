# Q&A

## Q1. SpringBootTestとContractTest（Pact）は何が違い、重複はどう整理すべき？

- 結論: 役割分担して重複を減らすのが最善。SpringBootTestは「内部結合と振る舞い」、ContractTestは「サービス間IFの契約」。
- ContractTest（Pact）が担う範囲:
  - APIのリクエスト/レスポンス形、ステータス、ヘッダの整合
  - Consumerが実際に使うハッピーパス＋主要エラーパス（404/400/401など）
  - バージョン整合性の検証（CIゲート）
  - Provider Stateで外部依存を最小化し、高速・安定に
  - 参考: [Pact 5 minute guide](https://docs.pact.io/5-minute-getting-started-guide)
- SpringBootTestで残す範囲:
  - リポジトリ/トランザクション/キャッシュ等の内部レイヤ結合
  - 複雑なドメインルールやワークフロー
  - DBマイグレーション、N+1等のパフォーマンス/実データ整合
  - セキュリティ設定・認可ロジック（ContractではIFレベルに留める）
- 重複回避の実務ガイド:
  - まずConsumerの使用パスをPactに集約（ハッピーパス＋主要エラー）
  - Pactで担保したHTTP検証はSpringBootTestから削除/簡素化
  - Pactで不足（レアな500系など）はSpringBootTestに残す
- 運用の型:
  - PR: Pact Consumer → Provider検証を必須化。SpringBootTestは影響箇所中心
  - 定期: フルSpringBootTest（重い統合も含む）

---

## Q2. Pactでも内部実装は実行されるため、SpringBootTestと重複しがち。どう減らす？

- 薄いProvider検証にする:
  - Provider Stateで前提データを直接用意し、DB/外部依存準備を最小化
  - 認可/DB/複雑フローは「通ることの存在確認」程度にし詳細はSpringBootTestへ
  - 500系など再現困難・レアケースはSpringBootTestに回す
- 責務を切る基準:
  - Pact: Consumerが使う入出力の型・ステータス保証（契約）
  - SpringBootTest: 内部結合、Tx、ドメインルール、DB/キャッシュ、パフォーマンス
- テスト粒度の整え方:
  - Pact: 「1エンドポイントにつき代表ハッピーパス＋主要エラーのみ」
  - SpringBootTest: 分岐網羅・境界値・異常系の作り込み
  - 同じHTTP事例が両方にあるなら、Pactに残しSpringBootTestから削る
- 実務フロー（重複削減手順）:
  1) 既存SpringBootTestを棚卸しし、Consumerが使うHTTPケースを列挙
  2) それらをPactへ移管し、SpringBootTest側の同等HTTP検証を削除
  3) SpringBootTestは内部関心事（DB/Tx/複雑ビジネス）に再配置
  4) 新規は「先にPact→Provider検証→最低限のみSpringBootTest追加」を徹底
- アンチパターン回避:
  - Pactに過剰なバリエーション（UIテスト代替）を載せない
  - Provider検証で本番級の外部依存を毎回起動しない
  - 検証出力の文言に依存した脆いアサートをしない（例外なし＝成功）

---

## Q3. Consumer側のテスト漏れがあったら検知できないのでは？どう回避する？

- 消費実態ベースで網羅: ログ/トレースから実利用の`method + path`を抽出しPact化。不具合は「再発防止Pact」を即追加。
- マッチャー活用: `MatchersV3.like/eachLike/regex`でスキーマ契約の幅を担保。
- 主要エラーの標準セット: 200/400/401/403/404/409/422/429/5xxを各IFで最低限カバー。
- Provider Stateで分岐駆動: 存在/非存在/権限なし/バリデーション失敗などを網羅。
- 二層の補完: PactはIFの代表ケース、詳細分岐はSpringBootTest。定期的に棚卸し。
- CIゲート: Pact Broker/Can-I-Deploy相当で未検証契約のデプロイをブロック。
- 変更駆動: API変更PRで新規/影響ケースのPact追加を必須化。

---

## Q4. 契約テストでバックエンドの「どれだけ通ったか」を可視化できる？

- 実コードの行/分岐カバレッジ:
  - Java: Spring BootをJaCoCoエージェント付きで起動→Provider検証→JaCoCoレポートで到達確認。
  - Node: nyc/istanbulで`verifier`実行プロセスを計測→HTMLレポート確認。
- エンドポイント（IF）カバレッジ:
  - ルーティング一覧（Actuator mappings / OpenAPI / ルータ定義）とPactのInteractionsを突合して未契約IFを抽出。
- 実利用パターンとのギャップ:
  - アクセスログ/トレース（OpenTelemetry等）集計とPactを比較し、未契約の実利用パターンを検知。
- 仕様との静的ギャップ:
  - OpenAPIとPactを照合。Dredd/Schemathesisで仕様ベースの検証を補完。
- 運用まとめ:
  - Verifier実行時にカバレッジ計測、IF突合、ログ対比でギャップを見つけ、Pact追加で埋める。

---

## Q5. Provider Stateとは何？どう使う？ベストプラクティスは？

- 定義: Provider検証前に用意すべき「前提状態（例: ユーザーID123が存在）」を宣言し、その状態をProvider側のハンドラーでセットアップする仕組み。
- 使い方: ConsumerのPactで`given('状態名')`を宣言 → Provider検証で同名のStateハンドラーを実装してデータ作成/削除・スタブ差替えなどを実行 → その状態でHTTPリクエストを検証。
- 目的: 実データや外部依存に左右されず、高速・安定・再現性の高い検証を行う。
- ベストプラクティス:
  - 状態名はユースケースが分かる短い一意名（存在/非存在/権限なし/バリデ失敗 等）
  - セットアップは副作用を最小に（テスト専用のフィクスチャ/スタブを活用）
  - 共通状態は再利用し、重い依存（実外部API/実DB）は極力スタブ化
  - Pactで代表分岐を担保し、詳細分岐はSpringBootTestへ委譲

---

## Q6. 現場でよくある困りごとと対策

- 過剰に厳しい契約で壊れやすい → `MatchersV3.like/regex/eachLike`で動的値を緩和（ID/日時/ETagなど）
- Interactionが増えすぎて運用負荷 → UI層ではなくHTTPクライアント境界でのみ、代表ハッピーパス＋主要エラーに絞る
- 環境依存でFlaky → Provider Stateで状態を作る/外部依存はスタブ、DBや外部APIを毎回起動しない
- Pactファイル共有・整合が崩れる → Pact Broker、タグ/ブランチ戦略、Can-I-Deployでデプロイをゲート
- 認証/組織ヘッダの扱い → `requestFilter`で注入、秘匿値はダミー。契約ではヘッダ有無・形式を検証
- 複数Consumerの互換性衝突 → 後方互換ポリシー、段階的リリース（旧新契約の併存期間を設ける）
- Provider Stateが増えすぎる → 状態をユースケース単位で正規化、データファクトリ/フィクスチャ共通化
- 500系の扱い → 契約では基本対象外、内部統合テストで担保
- スキーマと契約の乖離 → OpenAPIとPactを定期突合し、未契約IFを可視化
- 実利用との差（テスト漏れ） → アクセスログ/トレースとPactの差分をレビューして追加
- CIが遅い → 変更のあったConsumer/契約のみ検証、並列化、キャッシュ活用
- 動的値でマッチ失敗 → `regex`や専用マッチャー（timestamp等）を活用、不要フィールドは省略
- 非同期/メッセージング → Pactのメッセージ契約を採用しイベントスキーマを契約化
