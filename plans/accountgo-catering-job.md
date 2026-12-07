# Incorporate the catering job into AccountGo

Superseded on 2026-12-06. The `CateringJob` table is dropped, AccountGo is not modified for catering, and the job lives in `geek_catering`. See `plans/application.md`, decision 13. The text below is the record of the plan as accepted on 2026-12-04. Steps 4 and 5 never ran.

What was done on 2026-12-06: the `CateringJob` entity, controller, DTO, both migrations, the DbContext and SQLite entries, and the snapshot blocks were removed from `geek-accounting`. The removed files are backed up in the scratchpad. The solution builds, and the PublicId registry tests pass on SQLite (30 of 30). The web app's AccountGo call to `/api/catering/jobs` and its 'Catering jobs' section were removed too.

## Decision this document records

AccountGo is the accounting system and the CRM. It already has customers, contacts, quotations, sales invoices, receipts, and the general ledger. It opened Supabase directly. That direct connection was accepted on 2026-12-04 and is withdrawn on 2026-12-06 (see the status section). Its tables live in PostgreSQL's existing `public` schema, which is the schema `Customer`, `Contact`, and `SalesQuoteHeader` already use. Row-level security on those tables is wanted.

`CateringJob` is one more table in that same schema. It is not a new schema. The name `public."CateringJob"` is ordinary SQL for "the table CateringJob inside the schema that already exists." It is the opposite of `geek_catering.bookings`, which would create a schema named `geek_catering`.

There is no separate `geek_catering` schema. The SQL scripts under GeekRepository `Migrations/Sql` (`0103` through `0112`) are the source that showed which catering fact AccountGo lacks. They are not the database to create.

The one table to add is the catering job. In those scripts it is `geek_catering.bookings`. Inside AccountGo it becomes the table `CateringJob`, owned by AccountGo's model, migrations, and API.

Checked against `plans/accountgo-schema.md` (139 tables: 123 books, 16 identity). `CateringJob`, `Booking`, and any `geek_catering` table are absent. This change does not add a second copy of `Company`, `Customer`, `Contact`, `CustomerContact`, `SalesQuoteHeader`, `SalesOrderHeader`, `SalesDeliveryHeader`, or `SalesInvoiceHeader`.

## What the catering job is today

From `0104_geek_catering_jobs.sql`, `bookings` is only the identity of the job:

- `id` uuid primary key
- `location_id` uuid, required, referencing `geek_catering.locations`
- `account_id` uuid, optional, referencing `geek_catering.accounts`
- `contact_id` uuid, optional, referencing `geek_catering.contacts`
- `created_at` timestamptz, default `now()`

That table has no job name, no event date, and no status. Those facts live on the child tables, which stay out of this change:

- `leads` holds `source` and `notes` only.
- `proposal_versions` holds `guest_count`, `service_style`, `kitchen_ready_at`, `driver_pickup_at`, `deliver_by_at`, `serve_end_at`, `venue`, `dietary_notes`, and `status` (`draft`, `superseded`, `confirmed`, `cancelled`).
- `fulfillments` holds the same schedule and venue fields, plus `status` (`draft`, `confirmed`, `in_production`, `out_for_delivery`, `cancelled`).

A list of jobs in this step identifies a row by `PublicId`, the customer, the contact, and `CreatedAt`. Copying the event date, the venue, or the status onto `CateringJob` now would invent columns `bookings` does not have, and it would overlap `SalesQuoteHeader`, `SalesOrderHeader`, and `SalesDeliveryHeader`. Those documents are the later home for a proposal, a confirmed order, and a delivery. This change does not add them.

## The table inside AccountGo

Follow the shape of `src/Core/Domain/Sales/SalesQuoteHeader.cs`: `BaseEntity` integer `Id`, `ICompanyOwned`, `IHasPublicId`, a `[PublicIdPrefix]`, and an explicit `[Table]` name.

Proposed name: `CateringJob`, table `CateringJob`, public-id prefix `job`.

Columns:

- `Id` integer identity. AccountGo's keys are integers. The uuid on `geek_catering.bookings` is not copied.
- `PublicId` `character varying(32)`, required, generated on insert, default `''`, never changed. `PublicIdGenerator.MaxLength` is 32. The same rule already applies to every `IHasPublicId` entity, including `Customer` (`cus_…`) and `SalesQuoteHeader` (`quo_…`).
- `CompanyId` integer, required, the AccountGo tenant. This replaces `location_id`. AccountGo has no locations table, and this change does not add one. A company is the books the job belongs to.
- `CustomerId` integer, nullable, foreign key to `Customer`. This replaces `account_id`.
- `ContactId` integer, nullable, foreign key to `Contact`. This replaces `contact_id`.
- `CreatedAt` `timestamp without time zone`, required. AccountGo's Postgres convention stores wall-clock timestamps that way (`PostgresModelConventions.UseWallClockDateTimes`).

No `location_id`. No second schema. No row in `geek_catering`.

`PostgresModelConventions.UseDefaultSchema` already clears any schema on the model, so the migration creates `CateringJob` in the existing `public` schema beside `Customer` and `SalesQuoteHeader`.

### Delete behavior

`Customer` and `SalesQuoteHeader` store `CompanyId` as a required integer and a tenant filter. They do not declare a foreign key from `CompanyId` to `Company`. Deleting a company does not cascade through those tables. `CateringJob` follows that convention. `CompanyId` is required and indexed, and it is not a foreign key. Do not add `HasOne<Company>()`. A required relationship that is left unspecified becomes cascade in EF Core, and that would delete jobs when a company is deleted. If a company relationship is added later, its `OnDelete` is `DeleteBehavior.Restrict`.

`CustomerId` and `ContactId` are real foreign keys, and both are optional. Configure them in `OnModelCreating`:

- `CustomerId`: `DeleteBehavior.SetNull`. Deleting a customer clears the column and keeps the job.
- `ContactId`: `DeleteBehavior.SetNull`. Deleting a contact clears the column and keeps the job.

`SalesQuoteHeader.CustomerId` is different. That foreign key is required and uses `DeleteBehavior.Cascade`. The catering job's customer link is optional, so it does not copy that cascade.

SQL Server can reject two `SetNull` foreign keys when it decides they form multiple cascade paths through a shared ancestor such as `Party` or `Company`. Postgres does not apply that rule. When the SQL Server migration is generated, apply it to SQL Server and read the result. If SQL Server reports multiple cascade paths, change one of `CustomerId` or `ContactId` to `DeleteBehavior.NoAction` and keep the other as `SetNull`. Do not switch either one to `Cascade`. The Postgres migration keeps both as `SetNull` unless that same failure appears there.

`Contact` is owned by the company (`ICompanyOwned`), not by one customer. `CustomerContact` is the many-to-many join (`CustomerId`, `ContactId`). A job may store a `ContactId` that is not paired with its `CustomerId` in `CustomerContact`. This table does not add a constraint that the contact belongs to the customer. A later API check can require that pair when both ids are set.

### Indexes

The existing loop in `ApiDbContext.OnModelCreating` already configures every `IHasPublicId` column: max length 32, required, default `''`, and a unique index filtered with `[PublicId] <> ''`. `PostgresModelConventions.TranslateIndexFilters` rewrites that filter to `"PublicId" <> ''`. Implementing `IHasPublicId` is how `CateringJob` gets that unique index. Do not add a second `PublicId` index by hand. The generated migration must still show the unique filtered index.

EF Core indexes foreign keys, so `CustomerId` and `ContactId` get indexes from the relationships above. `CompanyId` is not a foreign key, so it does not. Add an explicit index on `CompanyId`. The migration must show that index and the two foreign-key indexes.

## Files the later implementation will touch

All of these are repository-relative paths in the geek-accounting clone, https://github.com/jmartinemployment/geek-accounting.

- New entity `src/Core/Domain/Sales/CateringJob.cs`, AGPL header matching the other domain files.
- `DbSet<CateringJob>` on `ApiDbContext` in `src/Api/Data/ApiDbContext.cs`.
- Relationship configuration in `OnModelCreating`: optional `Customer` with `DeleteBehavior.SetNull`, optional `Contact` with `DeleteBehavior.SetNull`, an index on `CompanyId`, and the company query filter that already applies to every `ICompanyOwned` entity. No `Company` relationship.
- The book schema is kept for three providers. Identity is not part of this change. Zero identity migrations.
  - Postgres, the provider that runs against Supabase: one Entity Framework migration under `src/Api/Data/Migrations/Postgres/ApiDb/`, generated against `PostgresApiDbContext`. `PostgresApiDbContext` exists so those migrations stay apart from the SQL Server history. The migration's `CreateTable` name is `CateringJob`.
  - SQL Server: one Entity Framework migration under `src/Api/Data/Migrations/ApiDb/`, generated against `ApiDbContext`. Startup calls `Database.Migrate()` on that context. A model change without this migration leaves a SQL Server database behind.
  - SQLite, the default `DBPROVIDER`: an empty database is created from the EF model with `CreateTables()`, so the entity is enough for a new file. An existing database does not diff the model. `SqliteSchemaUpgrader.Upgrade` calls `EnsureTables` on every startup, and later tables are explicit `CREATE TABLE IF NOT EXISTS` statements there. Add `CateringJob` and its indexes in that upgrader. This is not an EF migration folder.
- Produce the EF migrations with the project's existing migration flow. Do not hand-write a `geek_catering` script.

No change to GeekRepository's SQL files in this step. No change to orderstack-catering application code. No Vercel redeploy. The React app does not need a screen for this table in this step.

## Database connection, after the document is accepted

Superseded 2026-12-06: no direct Supabase connections are allowed. Do not run the steps in this section as written. They are kept as the record of the accepted plan.

AccountGo reads `DBPROVIDER=Postgres` and `ConnectionStrings:PostgresConnection`. `PostgresConnectionString.Normalize` accepts a `postgresql://` URI and turns on TLS. Startup calls `Database.Migrate()` and then `HostedApiLockdown.Apply`.

Correction, 2026-12-06: the working-tree `HostedApiLockdown.Apply` (`src/Api/Data/Postgres/HostedApiLockdown.cs`) does not select every table in `public`. It takes the table names from the EF model (`GetEntityTypes`) and touches only those. For each one it revokes all rights from `anon` and `authenticated` when those roles exist, and it enables row-level security when that is still off. Other tables in the same database, such as GeekOAuth's, are not touched. A new `CateringJob` is covered because it is in the model. The earlier description of a `pg_class` sweep and `ALTER DEFAULT PRIVILEGES` is out of date. The API connects as the table owner, so the lock does not block AccountGo.

The connection string goes in `src/Api/.env`, which is not committed. This document does not contain the password. On 2026-12-04 Jeff confirmed the settings: `DBPROVIDER=Postgres`, `ConnectionStrings:PostgresConnection` set to the direct Supabase URI, and `SEED_DEMO_DATA=false` so the first startup does not load AccountGo's demo books. Use the direct host on port 5432. The pooler on port 6543 is not the migration connection.

The Supabase project ref is still an input. It has not been chosen, and this document does not invent one. Migrate does not run until that direct URI is supplied. Do not point this at Supabase project `get-order-stack-restaurant` (`mpnruwauxsqbrxvlksnf`). That project is demo data.

## Order of work after this document is accepted

Steps 1 and 2 are done in the working tree, as of 2026-12-06. Step 3 has its `.env` keys in place. Steps 4 and 5 are blocked by the 2026-12-06 rule.

1. Add `CateringJob` to the Core model and `ApiDbContext`, including the delete behavior and the `CompanyId` index above.
2. Generate the Postgres migration and the SQL Server migration, and add the SQLite `CREATE TABLE IF NOT EXISTS` in `EnsureTables`. Read the Postgres migration before it is applied. It must create only `CateringJob` in `public`, with `PublicId` as `character varying(32)`, the unique filtered `PublicId` index, the `CompanyId` index, and the two optional foreign keys with `ON DELETE SET NULL`. Apply the SQL Server migration to SQL Server before it is treated as done. If SQL Server reports multiple cascade paths, follow the delete-behavior rule above.
3. Put the connection string in `src/Api/.env` once the Supabase project ref is supplied.
4. Start the API against that database, or run the migration command the repo already uses, so `Migrate` creates the table and `HostedApiLockdown` enables row-level security on every table in `public` that does not already have it.
5. Confirm in the database that the table `CateringJob` exists in the existing `public` schema, and that a schema named `geek_catering` was not created.

## Later work, not this change

When proposals and deliveries are incorporated, link AccountGo's existing documents to this job with a nullable `CateringJobId` on those documents. Do not add catering-only copies of `SalesQuoteHeader`, `SalesQuoteLine`, `SalesOrderHeader`, `SalesOrderLine`, `SalesDeliveryHeader`, or `SalesDeliveryLine`.

## Out of scope

- A job name, an event date, a venue, a guest count, or a status column on `CateringJob`.
- Leads, proposal versions, proposal lines, fulfillments, menu items, locations, delivery zones, payments, and documents.
- Rewriting AccountGo customers, quotations, orders, deliveries, or invoices.
- GeekAPI or GeekRepository routes for this table.
- A catering screen in the React app.
- Applying GeekRepository scripts `0111` and `0112`.
- An identity migration.
