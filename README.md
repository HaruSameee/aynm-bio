# aynm-bio

aynm.dev のサイト本体です（Next.js 15 App Router / Vercel）。
トップはハブで、HRSM（春鮫）の個人サイトと、Discord コミュニティ illusion の公式サイトへの入口を置いています。

- illusion の公式サイトは別リポジトリ（HaruSameee/illusion-website）で、`ill.aynm.dev` で公開しています
- 同じ Vercel プロジェクトに `aynm.dev` と `ayn.mom` がついています

## ルート

| パス | 中身 | DB |
| --- | --- | --- |
| `/` | ハブ（`/hrsm` と `ill.aynm.dev` への入口） | 使わない |
| `/hrsm` | 個人サイト（海と鮫の1ページ構成） | 使わない |
| `/hrsm/license` | 使っている素材のライセンス表記 | 使わない |
| `/hrsm/blog` 以下 | ブログ（ノベルゲーム風のビューワー） | `posts` / `series` |
| `/hrsmt` | 以前の試作ページ（どこからもリンクしていない） | 使わない |
| `/login` | Discord ログイン | Auth.js |
| `/dashboard` 以下 | プロフィール編集とブログの管理画面 | すべて |
| `/[username]` | 身内向けプロフィールページ（下を参照） | `profiles` |
| `/api/auth/[...nextauth]` | Auth.js ハンドラ | Auth.js |

静的なルート（`/hrsm` など）は `/[username]` より先に一致します。

### ブログ

- 置き場所は `src/lib/blog.ts` の `BLOG_PATH`（`/hrsm/blog`）で固定しています
- 記事は DB の `posts` / `series` と、`src/content/blog/*.md`（よそから移してきた記事）の2か所から読みます。同じスラッグなら DB が優先です
- 書き込み（`src/app/actions/blog.ts`）は `src/lib/auth-guard.ts` の `OWNER_DISCORD_ID` の人だけができます

### 身内向けプロフィール（旧機能）

元々 aynm.dev は、身内が Discord ログインで自分の bio ページを作れるサービスでした。今はトップから外していますが、機能は残っています。

- `ALLOWED_DISCORD_IDS` に入っている Discord ユーザーだけがログインでき、`/dashboard` でプロフィールを編集できます
- `/[username]` は `profiles` の `rawHtml` / `rawCss` / `rawJs` をサニタイズせずにそのまま返します（`src/app/[username]/route.ts`）
- 予約済みの名前は `src/lib/username.ts` にあります

注意: 身内ページの JavaScript は aynm.dev と同じオリジンで動きます。持ち主がログインしたまま身内ページを開くと、そのページのスクリプトから管理画面の操作を呼べる可能性があります。扱いはまだ決めていません。

## 技術スタック

- Next.js 15 App Router / TypeScript / Tailwind CSS（管理画面だけ）
- Auth.js v5（Discord）+ Drizzle Adapter
- Drizzle ORM / postgres.js
- Vercel Web Analytics（`/dashboard` と `/login` は数えない）

## セットアップ

```bash
npm install
```

`.env.local`:

```env
AUTH_SECRET=
AUTH_DISCORD_ID=
AUTH_DISCORD_SECRET=
POSTGRES_URL=
ALLOWED_DISCORD_IDS=
```

```bash
npm run db:migrate
npm run dev
```

## スクリプト

```bash
npm run dev
npm run build
npm run start
npm run db:generate
npm run db:migrate
npm run db:studio
```

## デプロイ

`main` へのマージで Vercel が本番に出します。
