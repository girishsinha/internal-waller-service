# Internal Wallet Service

A transactional wallet service that supports multiple asset types with atomic transfers, double-entry ledger accounting, idempotent APIs, and concurrency-safe balance updates.

## How to Spin Up the Database and Run the Seed Script

Instructions on how to get a copy of the project and running on your local machine.

1. **Prerequisites Install Docker & Docker Compose**
2. **Start the services** (database and app) using:

```sh
docker-compose up --build
```

- This command will:
  - Spin up the PostgreSQL container (`postgresDB`) with credentials from `docker-compose.yml`.
  - Automatically run the `seed.sql` script to initialize tables and seed data.
  - Start the Node.js app container (`app`).
- The database will be accessible at `localhost:5433` (default Postgres port inside container is 5432).
- The app will be accessible at `localhost:3000`.

## API Endpoints

TopUP

###### POST `http://localhost:3000/api/wallet/topup`

```
body
{
  "userId": 1,
  "assetCode": "GOLD",
  "amount": 100,
  "idempotencyKey": "topup-1-gold-001"
}
```

Spend

###### POST ` http://localhost:3000/api/wallet/spend`

```
body
{
  "userId": 1,
  "assetCode": "GOLD",
  "amount": 30,
  "idempotencyKey": "spend-1-gold-001"
}

```

Bonus

###### POST `http://localhost:3000/api/wallet/bonus`

```
body
{
  "userId": 1,
  "assetCode": "GOLD",
  "amount": 50,
  "idempotencyKey": "bonus-1-loyalty-001"
}

```

## Technology Used

[Node.js + Express](https://nodejs.org/en):

- Lightweight and fast for building REST APIs,
- Strong ecosystem,
- Suitable for handling I/O-heavy transactional systems

[PostgreSQL](https://www.postgresql.org/):

- ACID-compliant relational database
- Strong support for transactions and row-level locking
- Reliable for financial systems requiring atomicity and consistency

[pg (node-postgres)](https://www.npmjs.com/package/pg):

- Direct and minimal PostgreSQL client
- Full control over transactions and connection pooling

[Zod](https://zod.dev/):

- Runtime request validation
- Ensures strict input validation before hitting business logic
- Improves API safety and maintainability

[Docker](https://www.docker.com/):

- Ensures consistent local development and deployment environment
- Simplifies database setup

## Strategy for Handling Concurrency

The system is designed to safely handle concurrent wallet operations using multiple layers of protection:

- #### Database Transactions:

  All financial operations are wrapped inside PostgreSQL transactions (BEGIN / COMMIT) to ensure atomicity.
  If any step fails, the transaction is rolled back.

- #### Row-Level Locking

  Wallet rows are locked
  This prevents race conditions during balance updates.
  Wallets are locked in sorted order to prevent deadlocks.

- #### Defensive Balance Updates
  Balance deduction used
  This prevents overspending even under high concurrency.
- #### Idempotency Protection

Each transaction requires a unique idempotency_key.
If the same request is retried, the system returns the previously processed transaction instead of executing it again.

This prevents duplicate balance updates caused by retries or network failures.
