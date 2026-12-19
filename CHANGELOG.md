# Changelog

## [0.2.2] - 2026-12-19

### Fixed
- Action names in the node panel use sentence case and the right article ("Get an appointment", "Create an expense", "Create a draft estimate").

## [0.2.1] - 2026-12-19

### Changed
- Published from GitHub Actions with npm trusted publishing (no access token). No change to the nodes.

## [0.2.0] - 2026-12-19

### Security (security review of 19/12/2026)
- PropulseCRM Trigger: replay protection now uses the event `id` from the signed body (or a digest of the body), never the unsigned
  `X-PropulseCRM-Delivery` header.
- Two deliveries of the same event arriving at the same time start the workflow only once (process-wide memory, checked and set in one step).
- Signatures are compared as 32 bytes decoded from 64 hexadecimal characters; any other value is a plain refusal.
- When the address of the workflow changed (or static data came from another workflow), the old subscription is no longer removed from
  here: it may belong to another workflow.
- The notice says that events happening while the workflow is inactive are not sent later.

### Added
- PropulseCRM Trigger: starts a workflow on 13 PropulseCRM events (client, lead, estimate, invoice, payment, ticket, task, appointment).
  It subscribes when the workflow is activated and unsubscribes when it is deactivated. Every request is checked: signature, age
  (5 minutes at most) and replay.

## [0.1.0] - not published (included in 0.2.0)

### Added
- Clients, contacts, notes, leads, draft estimates and invoices, tasks, tickets and expenses (create, update, get, get many).
- Payments and appointments (get, get many).
- One-click connection (OAuth 2 + PKCE, no secret) and access key.
