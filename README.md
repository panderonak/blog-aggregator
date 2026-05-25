# Blog Aggregator

A PostgreSQL-backed RSS feed aggregator CLI built with [Bun](https://bun.com/), TypeScript, [Drizzle ORM](https://orm.drizzle.team/), and [PostgreSQL](https://www.postgresql.org/).

## Overview

Blog Aggregator is a command-line application for collecting RSS posts from user-managed feeds. It lets users register locally, add RSS feeds, follow or unfollow feeds, run a long-lived aggregation worker, and browse recently collected posts from the terminal.

This project is useful for developers who want a lightweight RSS ingestion system, a database-backed CLI example, or a TypeScript project that demonstrates schema modeling, migrations, external XML parsing, and periodic background work.

The high-level workflow is:

1. A user registers or logs in through the CLI.
2. The user adds RSS feed URLs or follows existing feeds.
3. The `agg` worker periodically fetches the least recently fetched feed.
4. RSS items are parsed, normalized, and inserted as posts in PostgreSQL.
5. The user browses stored posts from the CLI.

## Demo / Screenshots

This is currently a terminal-only application, so there is no browser UI or live deployment.

Example CLI flow:

```bash
bun src/index.ts register alice
bun src/index.ts addfeed "Hacker News" "https://hnrss.org/frontpage"
bun src/index.ts agg 1m
bun src/index.ts browse 10
```

## Features

- Register users and switch the active user
- Persist local CLI session state in `~/.config.json`
- Add RSS feeds with unique names and URLs
- List all feeds and their owners
- Follow and unfollow existing feeds
- Run a long-lived RSS aggregation worker
- Parse RSS XML and normalize feed items
- Store posts in PostgreSQL
- Browse recent posts from the terminal
- Manage database schema with Drizzle migrations
- Validate required environment variables with Zod
- Format and lint the codebase with Biome

## Tech Stack

### Runtime and Language

- [Bun](https://bun.com/) - JavaScript runtime and package manager
- [TypeScript](https://www.typescriptlang.org/) - static typing for CLI, database, and RSS parsing logic

### Database

- [PostgreSQL](https://www.postgresql.org/) - relational data storage
- [Drizzle ORM](https://orm.drizzle.team/) - type-safe schema definitions, relations, and queries
- [Drizzle Kit](https://orm.drizzle.team/kit-docs/overview) - migration generation and execution
- [postgres.js](https://github.com/porsager/postgres) - PostgreSQL client used by Drizzle

### Validation and Parsing

- [Zod](https://zod.dev/) - environment variable validation
- [@t3-oss/env-core](https://env.t3.gg/) - typed environment configuration
- [fast-xml-parser](https://github.com/NaturalIntelligence/fast-xml-parser) - RSS XML parsing
- [dotenv](https://github.com/motdotla/dotenv) - local `.env` loading

### Tooling

- [Biome](https://biomejs.dev/) - formatting and linting

## Project Structure

```text
.
|-- drizzle/                 # Generated SQL migrations and migration metadata
|-- src/
|   |-- commands/            # CLI command registry and command handlers
|   |   |-- aggregator.ts    # Long-running feed aggregation command
|   |   |-- index.ts         # Command registration helpers and login middleware
|   |   `-- users.ts         # User, feed, follow, and browse commands
|   |-- db/
|   |   |-- index.ts         # PostgreSQL client and Drizzle database instance
|   |   |-- queries.ts       # Database query layer and feed scraping logic
|   |   `-- schema.ts        # Tables, relations, and inferred types
|   |-- env/
|   |   `-- index.ts         # Environment validation
|   |-- lib/
|   |   |-- parse-duration.ts # Duration parsing for worker intervals
|   |   `-- rss.ts           # RSS fetching, parsing, and normalization
|   |-- config.ts            # Local CLI config stored in ~/.config.json
|   `-- index.ts             # CLI entrypoint
|-- .env.example             # Required environment variable template
|-- biome.json               # Biome configuration
|-- drizzle.config.ts        # Drizzle Kit configuration
|-- package.json             # Scripts and dependencies
|-- start.sh                 # Convenience CLI wrapper
`-- tsconfig.json            # TypeScript configuration
```

Start reading at `src/index.ts` to see the available commands, then move to `src/commands/users.ts`, `src/commands/aggregator.ts`, and `src/db/queries.ts` for the main behavior.

## Installation

### Prerequisites

- Bun installed
- PostgreSQL running locally or remotely
- A PostgreSQL database created for the project

### 1. Clone the Repository

```bash
git clone https://github.com/panderonak/blog-aggregator.git
cd blog-aggregator
```

### 2. Install Dependencies

```bash
bun install
```

### 3. Configure Environment Variables

Copy the example environment file:

```bash
cp .env.example .env
```

Set your database connection string:

```env
DATABASE_URL=postgres://username:password@localhost:5432/blog_aggregator
```

### 4. Configure Local CLI State

The CLI reads local app config from `~/.config.json`.

Create the file with at least:

```json
{
  "db_url": "postgres://username:password@localhost:5432/blog_aggregator"
}
```

After registering or logging in, the CLI writes the active username into the same file:

```json
{
  "db_url": "postgres://username:password@localhost:5432/blog_aggregator",
  "username": "alice"
}
```

### 5. Run Migrations

```bash
bun run migrate
```

If you change the Drizzle schema, generate a new migration first:

```bash
bun run generate
bun run migrate
```

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL connection string used by the app and Drizzle Kit. |

The project also uses `~/.config.json` for CLI session state:

| Config Key | Required | Description |
| --- | --- | --- |
| `db_url` | Yes | Database URL stored in local CLI config. |
| `username` | No | Active CLI user. Written by `register` and `login`. |

## Available Scripts

```bash
bun run check      # Run Biome check and write formatting/lint fixes
bun run generate   # Generate Drizzle migration files from src/db/schema.ts
bun run migrate    # Apply pending Drizzle migrations
```

The app itself is run directly:

```bash
bun src/index.ts <command> [args...]
./start.sh <command> [args...]
```

## CLI Commands

| Command | Auth Required | Description |
| --- | --- | --- |
| `register <name>` | No | Create a user and set them as the active local user. |
| `login <name>` | No | Switch the active local user to an existing user. |
| `users` | No | List all users and mark the current one. |
| `reset` | No | Delete all users. Related feeds, follows, and posts cascade through foreign keys. |
| `addfeed <name> <url>` | Yes | Create a feed and automatically follow it. |
| `feeds` | No | List all feeds and their owners. |
| `follow <url>` | Yes | Follow an existing feed by URL. |
| `following` | Yes | List feeds followed by the current user. |
| `unfollow <url>` | Yes | Unfollow a feed by URL. |
| `agg <time_between_reqs>` | No | Start the recurring feed aggregation worker. |
| `browse [limit]` | Yes | Show recent posts for the current user. Defaults to `2`. |

### Duration Format

The aggregator accepts durations in this format:

```text
<number><unit>
```

Supported units:

- `ms` - milliseconds
- `s` - seconds
- `m` - minutes
- `h` - hours

Examples:

```bash
bun src/index.ts agg 30s
bun src/index.ts agg 5m
bun src/index.ts agg 1h
```

## API Documentation

This project does not currently expose an HTTP API. Its public interface is the CLI command surface documented above.

If an API is added later, the natural first endpoints would be:

- `GET /feeds`
- `POST /feeds`
- `POST /feeds/:id/follow`
- `DELETE /feeds/:id/follow`
- `GET /posts`
- `POST /auth/login`

## Database Schema

The schema is defined in `src/db/schema.ts`.

```text
users
|-- id uuid primary key
|-- name text unique not null
|-- created_at timestamp
`-- updated_at timestamp

feeds
|-- id uuid primary key
|-- name text unique not null
|-- url text unique not null
|-- user_id uuid references users(id) on delete cascade
|-- last_fetched_at timestamp nullable
|-- created_at timestamp
`-- updated_at timestamp

feed_follows
|-- id uuid primary key
|-- user_id uuid references users(id) on delete cascade
|-- feed_id uuid references feeds(id) on delete cascade
|-- created_at timestamp
|-- updated_at timestamp
`-- unique(user_id, feed_id)

posts
|-- id uuid primary key
|-- title text not null
|-- url text unique not null
|-- description text not null
|-- published_at timestamp not null
|-- feed_id uuid references feeds(id) on delete cascade
|-- created_at timestamp
`-- updated_at timestamp
```

### Relationships

- A user can create many feeds.
- A user can follow many feeds.
- A feed can be followed by many users.
- A feed can have many posts.
- Deleting a user cascades to their feeds and follow records.
- Deleting a feed cascades to its follow records and posts.

## Authentication and Authorization

There is no password-based authentication or token-based authorization yet.

The current "logged in" user is stored locally in `~/.config.json` under `username`. Commands that require a user are wrapped with `middlewareLoggedIn`, which:

1. Reads the local config.
2. Verifies that a username exists.
3. Loads that user from the database.
4. Passes the user object into the command handler.

Current role model:

- `User` - can add feeds, follow feeds, unfollow feeds, and browse posts.

There are no admin roles or permission tiers at this stage.

## Architecture Decisions

- CLI-first design keeps the app focused on RSS ingestion and database behavior without adding a web framework.
- Bun is used as the runtime and package manager for fast TypeScript execution and a simple local developer workflow.
- PostgreSQL was chosen because the project has relational data: users, feeds, follows, and posts.
- Drizzle ORM keeps schema definitions close to TypeScript while still producing SQL migrations.
- A command registry maps command names to handlers, making the CLI easy to extend.
- Login-required commands are wrapped in middleware instead of repeating user-loading logic in every command.
- RSS parsing is isolated in `src/lib/rss.ts` so external feed parsing does not leak into command handlers.
- Aggregation state is tracked with `last_fetched_at`, allowing the worker to pick the least recently fetched feed.

## Key Technical Challenges

- Normalizing unpredictable RSS XML into a safer internal shape before insertion.
- Handling single-item RSS feeds, where parsed XML may return an object instead of an array.
- Avoiding duplicate feeds through unique feed names and URLs.
- Avoiding duplicate follow records with a `unique(user_id, feed_id)` constraint.
- Scheduling repeated scraping while still supporting graceful shutdown with `SIGINT`.
- Keeping CLI session state separate from database state.

## Performance and Scalability Notes

- The aggregator fetches one feed per interval, ordered by `last_fetched_at ASC NULLS FIRST`.
- `browse` limits the number of returned posts.
- Feed URLs, user names, post URLs, and follow pairs are constrained to prevent duplicate data.
- The current worker is intentionally simple and single-process.

Future scaling work could include:

- Indexes on `feeds.last_fetched_at`, `posts.published_at`, and foreign key columns.
- Batched post inserts during scraping.
- Conflict handling for duplicate post URLs during repeated aggregation.
- Concurrent feed fetching with rate limits.
- A background job queue for reliable retries.

## Testing

There is no dedicated test suite configured yet.

Recommended next tests:

- Unit tests for `parseDuration`
- Unit tests for RSS normalization in `fetchFeed`
- Integration tests for user, feed, follow, and post queries
- CLI command tests for required arguments and login-required flows
- Aggregator tests with mocked RSS responses

## Deployment

There is no deployment configuration in the repository yet.

Current intended usage is local development with:

- Bun for running the CLI
- PostgreSQL for persistence
- Drizzle migrations for schema setup

Possible deployment options:

- Run the CLI worker on a VPS, container, or scheduled job host.
- Use managed PostgreSQL from services such as Neon, Supabase, Railway, or AWS RDS.
- Add Docker for reproducible worker deployments.

## Security Considerations

- Environment variables are validated before database access.
- Drizzle query builders reduce SQL injection risk compared with manual string-built SQL.
- Database constraints protect uniqueness for users, feeds, posts, and follows.
- The CLI does not currently store passwords, tokens, or secrets beyond database connection settings.

Current limitations:

- `~/.config.json` can contain a database URL, so local file permissions matter.
- There is no password authentication.
- There is no role-based authorization.
- There is no rate limiting for external RSS fetches.
- RSS content is stored as text and printed to the terminal without HTML sanitization.

## Roadmap

- Add automated tests
- Add duplicate-post conflict handling during aggregation
- Add pagination and filtering for `browse`
- Show posts from followed feeds rather than only owned feeds
- Add indexes for common query paths
- Add Docker support
- Add a background worker deployment guide
- Add structured logging
- Add retry and backoff behavior for failed feed fetches
- Add an HTTP API or terminal UI
- Add bookmarks or saved posts

## Contributing

Contributions are welcome.

Suggested workflow:

1. Create a feature branch from `main`.
2. Keep changes focused on one feature or fix.
3. Run formatting and checks before opening a PR.
4. Include migration files when changing the database schema.
5. Document new commands or behavior in this README.

Suggested branch naming:

```text
feature/<short-description>
fix/<short-description>
docs/<short-description>
```

Suggested commit style:

```text
feat: add post pagination
fix: handle duplicate post URLs
docs: update setup instructions
```

## License

No license file is currently included in this repository. Until a license is added, all rights are reserved by default.

## Author

Built by Ronak Pandey.

- GitHub: [panderonak](https://github.com/panderonak)
- Repository: [blog-aggregator](https://github.com/panderonak/blog-aggregator)
