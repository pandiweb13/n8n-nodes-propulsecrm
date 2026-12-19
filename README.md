# n8n-nodes-propulsecrm

This is an n8n community node. It lets you use [PropulseCRM](https://www.propulsecrm.fr) in your n8n workflows.

PropulseCRM is a French all-in-one CRM for freelancers and small businesses.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/n8n-community-license/) workflow automation platform.

[Installation](#installation)
[Operations](#operations)
[Trigger](#trigger)
[Credentials](#credentials)
[Compatibility](#compatibility)
[Usage](#usage)
[Resources](#resources)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation.

## Operations

- **Client**: create (with its primary contact), update, get, get many (by contact email, SIRET or name)
- **Contact**: create, update, get, get many
- **Note**: add to a client or a lead
- **Lead**: create, update, get, get many
- **Estimate** and **Invoice**: create as a draft, update a draft, get, get many. They are never sent from n8n: someone on your team
  reviews and sends them. An invoice gets its number when it is validated.
- **Task**, **Ticket**: create, update, get, get many
- **Expense**: create, get, get many
- **Payment**, **Appointment**: get, get many
- **Connection**: get the company name, permissions and monthly limit

Nothing can be deleted, and no email is ever sent to your clients from n8n.

## Trigger

The **PropulseCRM Trigger** node starts a workflow when something happens in PropulseCRM:

- **Clients**: Client Created, Lead Created
- **Sales**: Estimate Sent, Estimate Accepted, Estimate Declined, Invoice Created (issued, never for a draft), Invoice Sent, Invoice Paid,
  Invoice Overdue, Payment Received
- **Work**: Task Completed, Ticket Created, Appointment Booked

The node subscribes when you activate the workflow and unsubscribes when you deactivate it. The connection needs permission to read the
related records (for example invoices for Invoice Paid).

Each event is signed by PropulseCRM. The node checks the signature and refuses requests that are not signed, are older than 5 minutes or
were already received (the check uses the event `id` inside the signed body, so a replayed request is ignored even if its
`X-PropulseCRM-Delivery` header was changed). Your n8n server must be reachable from the internet over https.

Good to know:

- Events that happen while the workflow is inactive are not sent later. Reactivating creates a new subscription.
- The subscription secret is kept in the workflow's static data, like other n8n triggers: anyone who can open or export the workflow can
  read it. If in doubt, deactivate and activate the workflow again: a new secret is created and the old one stops working.
- If the subscription is removed in PropulseCRM (access revoked, "Disconnect"), the node is not told: deactivate and activate the workflow
  again. A workflow imported with the static data of another one does not remove the other workflow's subscription.
- In queue mode with several webhook processes, two copies of the same event arriving at exactly the same time on two processes can both
  start the workflow (within one process they cannot).

The output is the event: `id`, `type`, `created_at`, `origin` and `data` (the record, as returned by the PropulseCRM node).

## Credentials

You need a PropulseCRM account whose plan includes integrations, and you must be an administrator of it.

### One-click connection

1. In the PropulseCRM node, keep **Authentication** on **OAuth2 (Recommended)** and create a new credential.
2. Select **Connect**.
3. In the window that opens, sign in to PropulseCRM if needed, check the permissions and select **Autoriser**.

There is nothing to copy. You can disconnect n8n at any time in PropulseCRM, on the **Intégrations** page.

### Access key

Use this method if the one-click connection is not available for your n8n server.

1. In PropulseCRM, open **Intégrations**, then **Applications connectées**, then **Options avancées**.
2. Create a key for n8n and copy it. It is shown only once.
3. In the PropulseCRM node, set **Authentication** to **Access Key**, create a new credential and paste the key.

## Compatibility

Tested with n8n 2.50.15.

## Usage

Example workflow, to check that everything works:

1. Add a **Manual Trigger** node.
2. Add the **PropulseCRM** node after it, with the resource **Connection** and the operation **Get**.
3. Execute the workflow. The output shows your company name and the permissions of the connection.

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [PropulseCRM](https://www.propulsecrm.fr)

## License

[MIT](LICENSE.md)
