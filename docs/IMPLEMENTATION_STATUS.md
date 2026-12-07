# Mauli implementation status

## Verified in development

The React production build and strict TypeScript check pass. The single integration scenario starts Express against a temporary single-member MongoDB replica set, creates a fleet, exercises the public and owner APIs, then removes the test database.

The booking endpoint calculates fares, checks capacity and maintenance, and places a 30-minute hold. All new reservations, owner confirmations, maintenance changes and manual date blocks serialize competing writes through the vehicle document in a database transaction. Dates include the return day. The concurrent submission test expects one creation and one conflict. Expired holds stop blocking queries immediately. Pending inquiries from older releases have no hold and are rechecked when confirmed. Scoped payload digests prevent a changed submission from retrieving a previous receipt with its retry key. Legacy retries without a digest may receive a conflict.

Guest receipts contain a private tracking code. The tracking response includes the vehicle, dates and status. Rotating JWT_SECRET invalidates these codes. Owner-created bookings use the same reservation endpoint logic and require a live owner session. Existing owner tokens from before session revocation support require a fresh login. Status changes retain history, and deleting a completed or cancelled booking archives it.

## Partially implemented

The calendar and fare form use whole travel days. The form checks live availability, while the calendar grid shows manual blocks. Holds expire logically; expired records may still display as pending to the owner. Pricing covers daily minimum distance and driver allowance. The owner console manages inquiry states, fleet settings and blocks. Owner authentication supports expiry and revocation but uses the existing shared password and browser bearer-token model.

## Outstanding core work

Named customer, owner, staff and driver accounts; role permissions; session rotation; clock-time reservations and turnaround buffers; quote expiration; rescheduling; driver assignments and trip lifecycle; payment ledger, expenses, invoice finalization; business settings; database-managed public content; production catalog verification; and browser accessibility and end-to-end tests remain incomplete. Optional integrations and deployment are pending.

## Environment and verification

Use a replica set or Atlas for booking transactions. The previous configured Atlas authentication check failed. Production credentials and data were untouched during this pass. No Git metadata or pre-existing implementation status file was found. No historical reservation migration was run. Review existing overlapping confirmed bookings before going live.

Checks executed: npm run typecheck, npm run lint (same TypeScript check), npm run test:integration, npm run build. The final build reported 89.51 kB gzip for the main JavaScript and 7.33 kB for the lazy owner dashboard. The subsequent redesign passed a mobile-width customer and desktop-width owner browser workflow against an isolated replica set. The test covers back navigation, submission, owner sign-in and confirmation, and private guest tracking. Run npm run test:e2e to reproduce it. Real-device performance remains unmeasured.
