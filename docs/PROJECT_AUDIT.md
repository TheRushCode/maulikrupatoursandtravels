# Project audit and implementation sequence

The existing React/Vite frontend has a fare calculator, fleet and package sections and a lazy owner dashboard. Express persists bookings, blocked dates and vehicles with Mongoose. Retain their collection names, vehicle IDs and existing inquiry records. Git metadata is absent in this directory.

The current owner login exchanges one configured password for a bearer token. There are no customer or driver identities. The server calculates rates but creates inquiries without an atomic inventory reservation. An inquiry therefore cannot guarantee availability. Static testimonials and contact details require owner verification. The last Atlas connectivity check failed authentication. Local integration tests previously used isolated MongoDB.

## Implementation order

1. Rebrand public surfaces, remove sample endorsements, enable strict checking and preserve storage compatibility.
2. Introduce users, scoped sessions and owner provisioning before exposing new account workflows.
3. Build database-managed catalog, verified business settings and public routes.
4. Implement authoritative quotes, atomic reservations and conflict tests before confirming bookings.
5. Add owner and driver workflows, then financial records and immutable invoicing.
6. Exercise desktop and mobile workflows and deploy to staging before production sign-off.
