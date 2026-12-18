# n8n-nodes-propulsecrm

This is an n8n community node. It lets you use [PropulseCRM](https://www.propulsecrm.fr) in your n8n workflows.

PropulseCRM is a French all-in-one CRM for freelancers and small businesses.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/n8n-community-license/) workflow automation platform.

[Installation](#installation)
[Operations](#operations)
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
