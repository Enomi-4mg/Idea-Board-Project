# Idea Board Prototype

A private personal app for quickly saving links, then reviewing and organizing them later with tags, projects, notes, quotes, and status.

## Tech Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Supabase PostgreSQL
- Supabase Auth
- Supabase RLS
- Server Actions and Route Handlers

## Core Workflow

1. Save a page manually or with the bookmarklet.
2. Manual saves land in `inbox`; bookmarklet saves go to `pending` unless you choose to edit immediately.
3. Send all inbox items to `pending` when you are ready to review them.
4. Review pending items one by one from `/pending`.
5. Add tags for topics and projects for purpose or work context.
6. Mark items `organized`, keep them `pending`, return edge cases to `inbox`, or mark them `discarded`.

## Auth And Privacy

This app assumes private personal deployment. Users must sign in with Supabase Auth. Application queries and Supabase RLS scope `items`, `tags`, `projects`, and join tables to the current authenticated user.

Existing prototype data with no `user_id` must be backfilled before applying the production migration that enforces owner columns as `NOT NULL`.

## Status Definitions

- `inbox`: intake bucket for manual saves, interrupted flows, migration data, or unusual cases.
- `pending`: saved for later processing.
- `organized`: minimally organized with tags/projects or sufficient manual review.
- `discarded`: soft-deleted and hidden by default.

Project statuses are `active`, `paused`, and `archived`.

## Main Pages

- `/pool`: paginated inbox items, with a `Send all to pending` action.
- `/pending`: one-at-a-time pending review, oldest first.
- `/items`: paginated, searchable/filterable item list; discarded items are hidden by default.
- `/tags` and `/tags/[tag]`: tag overview and paginated tag-filtered items.
- `/projects` and `/projects/[project]`: project management and paginated linked items.
- `/organize/[id]`: full item organization form.
- `/save`: manual save form or bookmarklet confirmation screen.
- `/bookmarklet`: draggable bookmarklet and copyable bookmarklet code.
- `/backup`: JSON and Markdown export.

## Bookmarklet Flow

The bookmarklet opens:

```text
/save?url=...&title=...&quote=...
```

`/save` shows a confirmation screen:

- `Pending`: creates a `pending` item and tries to close the capture tab.
- `Edit now`: creates a `pending` item and opens `/organize/[id]`.

## Projects

Tags describe content or topic. Projects describe purpose, context, or work unit. Items can belong to multiple projects through `item_projects`; projects are not tags and are not stored as a single `project_id` on items.

## Manual Metadata Fetch

Metadata and thumbnails are fetched only when the user clicks `Fetch metadata` on an item organization page. Item creation and normal save flows do not fetch metadata automatically.

Supported first version:

- Web pages: fetches the page HTML and extracts common OGP fields such as `og:title`, `og:description`, `og:image`, and `og:site_name`, with fallback to `<title>` and standard description metadata where useful.
- YouTube URLs: generates `https://img.youtube.com/vi/{videoId}/hqdefault.jpg` from common YouTube URL formats without using the YouTube API or an API key.
- X/Twitter URLs: full preview/embed support is not implemented yet. Failures are non-fatal and are stored as a safe metadata error.

Metadata fields are stored separately from core item data: `source_title`, `source_description`, `site_name`, `thumbnail_url`, `metadata_fetched_at`, and `metadata_error`. Fetch failures do not modify the item title, URL, note, quote, tags, projects, or status.

## Backup / Export

`/backup` exports current-user data only.

- JSON export is the structured backup and future migration format. The root object includes `version`, `exported_at`, `items`, `tags`, `item_tags`, `projects`, and `item_projects`.
- Exported rows omit private ownership/auth fields such as `user_id`; auth tokens, cookies, sessions, private headers, and raw HTML are not part of the backup format.
- Item records include nullable metadata fields when available: `source_title`, `source_description`, `site_name`, `thumbnail_url`, `metadata_fetched_at`, and `metadata_error`.
- Markdown export is for human reading and migration into notes apps. It includes useful item context such as URL, tags, projects, quotes, notes, and concise source metadata when available, but it is not guaranteed to be fully restorable.

Import is not implemented yet.

## Environment Variables

Create `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

`NEXT_PUBLIC_APP_URL` is used when generating the bookmarklet. Set it to your deployed app URL outside local development.

## Supabase Setup

For a fresh Supabase project, run `supabase/schema.sql` in the Supabase SQL Editor. It represents the current private-app schema, including authenticated owner-only RLS.

If maintaining an existing prototype database, apply files in `supabase/migrations` in order. Earlier migrations preserve historical prototype steps, including temporary anon policies; later migrations replace those policies with authenticated owner-only RLS. Migration `0007_enforce_owner_not_null.sql` removes any remaining prototype anon policies and enforces non-null `user_id` ownership.

Create at least one user in Supabase Auth before using the app. RLS policies allow authenticated users to read and write only their own rows. The app uses the anon key with Supabase Auth cookies; no service role key is required by the application.

If you have old rows without `user_id`, backfill them only after identifying the correct owner and before running `0007_enforce_owner_not_null.sql`:

```sql
update items set user_id = '<auth.users.id>' where user_id is null;
update tags set user_id = '<auth.users.id>' where user_id is null;
update item_tags set user_id = '<auth.users.id>' where user_id is null;
```

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` and sign in with a Supabase Auth user.

## Priority A Production Hardening

Priority A changes are focused on safer production behavior without adding Priority B/C features.

- List queries are limited and lightweight; list pages avoid fetching full nested item detail where it is not needed.
- Tag and project filtering is handled database-side instead of fetching all items and filtering in JavaScript.
- Organize save uses a database-side operation so item fields, tags, projects, and status are less vulnerable to partial failure.
- `return_to` redirects are validated and fall back to safe internal paths when invalid.
- Production hardening migrations require `user_id` backfill before enforcing `NOT NULL`; ownership is not guessed.
- Anon write policies are removed for production, while owner-only authenticated RLS remains in place.

This project does not currently include a dedicated test framework. Before deploying, run the existing checks and manually verify the behavior below.

Automated checks:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

Manual checks:

- Login is required for private pages and APIs.
- Authenticated users can access only their own data.
- Anon users cannot write to `items`, `tags`, `item_tags`, `projects`, or `item_projects`.
- `/tags/[tag]` works and uses database-side tag filtering.
- `/projects/[project]` works and uses database-side project filtering.
- `/organize/[id]` can save and find the next inbox item without loading the whole inbox.
- Invalid `return_to` values such as `https://example.com`, `//example.com`, `javascript:alert(1)`, empty strings, and malformed paths are rejected and fall back to safe internal paths.

## Future Work

- Browser extension
- PWA share target
- POST-based bookmarklet intake
- Import
- Automatic/background metadata refresh
- YouTube transcript fetching
- X/Twitter preview support
- AI summary and AI tag suggestions
- Clustering and recommendation
- Tag rename/merge/hierarchy
- Full-text search
- Project hierarchy or main/sub project model
- Favorite/archive fields if needed later
# Idea-Board-Project
