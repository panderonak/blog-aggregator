# Blog Aggregator

A Bun + TypeScript CLI app that lets you register users, manage RSS feeds, follow/unfollow feeds, and continuously aggregate posts into PostgreSQL using Drizzle ORM.

## Features

- User registration and login
- Feed creation and listing
- Feed follow/unfollow management
- Long-running aggregation worker (`agg`) that periodically fetches RSS feeds
- Post storage and browsing from the CLI
- Type-safe environment validation with Zod

## Tech stack

- Runtime: Bun
- Language: TypeScript
- Database: PostgreSQL
- ORM and migrations: Drizzle ORM + Drizzle Kit
- RSS parsing: fast-xml-parser
- Linting/formatting: Biome

## Project structure

- `src/index.ts` – command registration and CLI entrypoint
- `src/commands/` – command handlers (`register`, `login`, `addfeed`, `agg`, etc.)
- `src/db/schema.ts` – Drizzle schema and table relations
- `src/db/queries.ts` – database query layer and aggregation logic
- `src/lib/rss.ts` – RSS fetch + parse helpers
- `src/config.ts` – local CLI config read/write (`~/.config.json`)
- `drizzle/` – generated SQL migrations
- `drizzle.config.ts` – Drizzle Kit configuration
- `start.sh` – convenience wrapper for running the CLI

## Prerequisites

- Bun installed
- PostgreSQL running locally or remotely
- A database created for this project

## Setup

### 1) Install dependencies

```bash
bun install
```

### 2) Configure environment variables

Create a `.env` file (you can copy `.env.example`) and set:

```env
DATABASE_URL=postgres://username:password@localhost:5432/blog_aggregator
```

### 3) Create local CLI config

The CLI reads user/session config from `~/.config.json`.

Create that file with at least:

```json
{
  "db_url": "postgres://username:password@localhost:5432/blog_aggregator"
}
```

You can optionally include:

```json
{
  "db_url": "postgres://username:password@localhost:5432/blog_aggregator",
  "username": "alice"
}
```

### 4) Run database migrations

```bash
bun run generate
bun run migrate
```

## Running the CLI

Use either:

```bash
./start.sh <command> [args...]
```

or:

```bash
bun src/index.ts <command> [args...]
```

## Command reference

- `register <name>`  
  Create a new user and set them as current user.

- `login <name>`  
  Switch current user to an existing user.

- `users`  
  List all users (marks current user).

- `reset`  
  Delete users (and cascaded data) from the database.

- `addfeed <name> <url>` *(requires login)*  
  Create a new feed and auto-follow it as the current user.

- `feeds`  
  List all feeds and their owners.

- `follow <url>` *(requires login)*  
  Follow an existing feed by URL.

- `following` *(requires login)*  
  List feeds followed by the current user.

- `unfollow <url>` *(requires login)*  
  Unfollow a feed by URL.

- `agg <time_between_reqs>`  
  Start the long-running aggregator. Duration format supports: `ms`, `s`, `m`, `h` (for example `30s`, `5m`, `1h`).

- `browse [limit]` *(requires login)*  
  Browse recent posts for the current user (default limit: `2`).

## Example workflow

```bash
bun src/index.ts register alice
bun src/index.ts addfeed "Hacker News" "https://hnrss.org/frontpage"
bun src/index.ts agg 1m
```

In another terminal:

```bash
bun src/index.ts browse 10
```

## How aggregation works

1. Picks the next feed using `last_fetched_at` ascending (`NULLS FIRST`)
2. Fetches and parses RSS XML
3. Updates `last_fetched_at`
4. Inserts fetched items into `posts`
5. Repeats on an interval until interrupted (`Ctrl+C`)

## Database model (high level)

- `users` – app users
- `feeds` – RSS feeds created by users
- `feed_follows` – many-to-many follow relationship between users and feeds
- `posts` – aggregated posts linked to feeds

## Development commands

```bash
bun run check      # biome format/lint check with write
bun run generate   # generate drizzle migration files
bun run migrate    # apply migrations
```

## Notes and current limitations

- `DATABASE_URL` is required at runtime and migration time.
- CLI config is expected at `~/.config.json`; missing or invalid config will cause command failures.
- `browse` currently queries posts joined through feed ownership for the logged-in user.

## Future improvements

- Sorting/filtering options for `browse`
- Pagination support in `browse`
- Concurrent scraping in `agg`
- Fuzzy search command for posts
- Bookmark/like functionality
- Terminal UI for viewing posts
- HTTP API + authentication
- Background process manager for resilient aggregation
