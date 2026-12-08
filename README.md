# MaltaShop Order and Inventory — learning prototype

An example of an asynchronous order intake and inventory request recording system. Order accepts a client-generated ID and SKU, stores a pending order, then publishes a durable event. Inventory records the request and acknowledges the event. It does not reserve stock, charge payments or complete a saga.

## Run
Install Docker with Compose. Run `docker compose up -d --build`, then `bash tests/smoke.sh` in Bash (or GitHub Actions). Stop with `docker compose down`. Adding `-v` deletes all demo data.

## Configuration
`DATABASE_URL` selects each service's separate PostgreSQL database. `NATS_URL` selects the broker. The Compose passwords are public demo values only. Do not use real customer data or credentials. The HTTP ports bind to localhost.

## Study and verification
Inspect both app.js files and explain why HTTP 202 is used, why the consumer acknowledges after the database write, and why duplicate events are possible. Add tests for repeated IDs, invalid input and broker restart. Add actual stock reservation and compensation if extending the prototype. Record real results and limitations. The provided smoke test is not a full production test suite. No hosted CI result is included. Dependencies are directly versioned but not lockfile-pinned. Health endpoints check database connectivity, not broker health. The single publisher loop is a demo, not a multi-replica outbox implementation.
## Prototype Validation

The automated smoke test demonstrates:

- Successful order submission with HTTP 202 Accepted.
- Asynchronous communication through NATS.
- Event consumption by the Inventory service.
- Separate PostgreSQL databases.
- Matching correlation IDs across both services.

## Current Limitations

- Payment processing is not implemented.
- Full saga compensation is not implemented.
- Production authentication and authorisation are required.
- Load testing and production monitoring are not implemented.

## Future Improvements

- Implement durable event delivery and retry handling.
- Add automated contract and failure-recovery tests.
- Introduce payment compensation and inventory reservation.
- Add centralised monitoring and distributed tracing.
- Introduce Kubernetes deployment when operational readiness improves.
