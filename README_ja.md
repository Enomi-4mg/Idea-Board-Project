# Idea Board Prototype

個人用の非公開アイデアボードです。リンクを素早く保存し、あとからタグ、プロジェクト、メモ、引用、ステータスで整理します。

## 技術スタック

- Next.js App Router
- TypeScript
- Tailwind CSS
- Supabase PostgreSQL
- Supabase Auth
- Supabase RLS
- Server Actions / Route Handlers

## 基本フロー

1. 手動フォームまたはブックマークレットでページを保存する。
2. 手動保存は `inbox` に入り、ブックマークレット経由の保存は基本的に `pending` に入る。
3. レビューを始めるタイミングで、inbox の全件を `pending` に送る。
4. `/pending` で古いものから 1 件ずつ確認する。
5. 内容やトピックはタグ、目的や作業単位はプロジェクトで整理する。
6. 十分に確認したものは `organized`、あとで見るものは `pending`、特殊な受け皿は `inbox`、不要なものは `discarded` にする。

## 認証とプライバシー

このアプリは個人利用の非公開デプロイを前提にしています。利用には Supabase Auth でのログインが必要です。アプリ側のクエリと Supabase RLS の両方で、`items`、`tags`、`projects`、各 join table を現在のログインユーザーに限定します。

過去のプロトタイプデータに `user_id` がない場合は、所有者カラムを `NOT NULL` にする本番用 migration を適用する前に backfill してください。

## ステータス

- `inbox`: 手動保存、途中で中断したフロー、移行データ、例外的な受け皿。
- `pending`: あとで処理するために保存済み。
- `organized`: タグやプロジェクト、または手動確認によって最低限整理済み。
- `discarded`: ソフト削除。通常の一覧では非表示。

プロジェクトのステータスは `active`、`paused`、`archived` です。

## 主なページ

- `/pool`: ページングされた inbox アイテム。`Send all to pending` で全件を pending に送れます。
- `/pending`: pending アイテムを古い順に 1 件ずつレビュー。
- `/items`: ページング、検索、フィルター付きのアイテム一覧。通常は discarded を隠します。
- `/tags` と `/tags/[tag]`: タグ一覧とページングされたタグ別アイテム。
- `/projects` と `/projects/[project]`: プロジェクト管理とページングされた紐づくアイテム。
- `/organize/[id]`: アイテムを詳しく整理する画面。
- `/save`: 手動保存フォーム、またはブックマークレット確認画面。
- `/bookmarklet`: ドラッグできるブックマークレットとコピー用コード。
- `/backup`: JSON / Markdown エクスポート。

## ブックマークレット

ブックマークレットは次の URL を開きます。

```text
/save?url=...&title=...&quote=...
```

`/save` では確認画面が表示されます。

- `Pending`: `pending` アイテムを作成し、可能なら保存用タブを閉じます。
- `Edit now`: `pending` アイテムを作成し、`/organize/[id]` を開きます。

## プロジェクト

タグは内容やトピックを表します。プロジェクトは目的、文脈、作業単位を表します。アイテムは `item_projects` を通じて複数のプロジェクトに属せます。プロジェクトはタグとして扱わず、`items` に単一の `project_id` も持たせていません。

## 手動メタデータ取得

メタデータとサムネイルは、アイテム整理画面でユーザーが `Fetch metadata` をクリックしたときだけ取得します。アイテム作成や通常の保存フローでは自動取得しません。

最初の対応範囲:

- Web ページ: HTML を取得し、`og:title`、`og:description`、`og:image`、`og:site_name` などの OGP を読み取ります。必要に応じて `<title>` や通常の description meta も fallback として使います。
- YouTube URL: YouTube API や API key は使わず、一般的な YouTube URL から video ID を取り出して `https://img.youtube.com/vi/{videoId}/hqdefault.jpg` を生成します。
- X/Twitter URL: preview / embed 対応はまだ未実装です。失敗しても通常のアイテムデータは壊さず、安全な metadata error として保存します。

メタデータは通常のアイテム情報とは別に `source_title`、`source_description`、`site_name`、`thumbnail_url`、`metadata_fetched_at`、`metadata_error` に保存します。取得に失敗しても、title、URL、メモ、引用、タグ、プロジェクト、ステータスは変更しません。

## バックアップ / エクスポート

`/backup` から現在のログインユーザーのデータだけを出力できます。

- JSON は、構造化バックアップと将来の移行を目的とした形式です。ルートオブジェクトには `version`、`exported_at`、`items`、`tags`、`item_tags`、`projects`、`item_projects` が含まれます。
- エクスポートされる行からは `user_id` などの所有者 / 認証系フィールドを除外します。認証トークン、cookie、session、private header、raw HTML はバックアップ形式に含めません。
- アイテムには、利用可能な場合 `source_title`、`source_description`、`site_name`、`thumbnail_url`、`metadata_fetched_at`、`metadata_error` が nullable metadata fields として含まれます。
- Markdown は、人間が読むため、また外部ノートアプリへ移すための形式です。URL、タグ、プロジェクト、引用、メモ、利用できる場合の簡潔な source metadata を出力しますが、完全に復元できる形式であることは保証しません。

インポートはまだ未実装です。

## 環境変数

`.env.local` を作成します。

```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

`NEXT_PUBLIC_APP_URL` はブックマークレット生成に使います。デプロイ時は実際のアプリ URL に変更してください。

## Supabase セットアップ

新しい Supabase プロジェクトでは、`supabase/schema.sql` を SQL Editor で実行します。これは現在の非公開アプリ用スキーマで、ログインユーザー単位の RLS まで含みます。

既存のプロトタイプ DB を更新する場合は、`supabase/migrations` のファイルを順番に適用します。古い migration には履歴として一時的な anon policy も含まれますが、後続 migration でログインユーザー所有の RLS に置き換えられます。`0007_enforce_owner_not_null.sql` は残っているプロトタイプ用 anon policy を削除し、`user_id` 所有者カラムの `NOT NULL` を強制します。

アプリを使う前に Supabase Auth でユーザーを作成してください。RLS は、ログインユーザーが自分の行だけを読み書きできるようにしています。アプリは Supabase Auth cookie と anon key を使い、service role key は使いません。

古いデータに `user_id` がない場合は、正しい所有者を確認し、`0007_enforce_owner_not_null.sql` を実行する前に backfill してください。

```sql
update items set user_id = '<auth.users.id>' where user_id is null;
update tags set user_id = '<auth.users.id>' where user_id is null;
update item_tags set user_id = '<auth.users.id>' where user_id is null;
```

## ローカル開発

```bash
npm install
npm run dev
```

`http://localhost:3000` を開き、Supabase Auth のユーザーでログインします。

## Priority A 本番 hardening

Priority A の変更は、Priority B/C の機能を追加せず、本番運用時の安全性を高めるためのものです。

- 一覧クエリは limit 付きで軽量化され、不要な full nested item detail を取得しないようになっています。
- タグとプロジェクトのフィルタリングは、JavaScript で全件 filter するのではなく database-side で行います。
- organize 保存は database-side operation を使い、item fields、tags、projects、status の更新が partial failure に強くなっています。
- `return_to` redirect は検証され、不正な値は安全な internal path に fallback します。
- 本番 hardening migration は `NOT NULL` 強制前に `user_id` の backfill を要求します。所有者は推測しません。
- 本番用に anon write policy は削除され、ログインユーザー所有の RLS のみを残します。

このプロジェクトには現時点で専用のテストフレームワークはありません。デプロイ前に、既存のチェックと以下の手動検証を行ってください。

自動チェック:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

手動チェック:

- ログインが private pages と APIs に必要であること。
- ログインユーザーが自分のデータだけにアクセスできること。
- anon user が `items`、`tags`、`item_tags`、`projects`、`item_projects` に write できないこと。
- `/tags/[tag]` が動作し、database-side tag filtering を使っていること。
- `/projects/[project]` が動作し、database-side project filtering を使っていること。
- `/organize/[id]` が保存後に inbox 全件を取得せず、次の inbox item を取得できること。
- `https://example.com`、`//example.com`、`javascript:alert(1)`、空文字、不正な path などの `return_to` が拒否され、安全な internal path に fallback すること。

## 今後の候補

- ブラウザ拡張
- PWA share target
- POST ベースのブックマークレット intake
- インポート
- 自動 / バックグラウンド metadata refresh
- YouTube transcript 取得
- X/Twitter preview 対応
- AI summary と AI tag suggestions
- clustering と recommendation
- タグの rename / merge / hierarchy
- full-text search
- project hierarchy や main/sub project model
- 必要になった場合の favorite/archive fields
