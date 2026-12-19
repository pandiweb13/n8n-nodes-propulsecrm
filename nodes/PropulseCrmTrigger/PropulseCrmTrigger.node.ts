import { createHash, createHmac, timingSafeEqual } from 'crypto';
import {
	NodeApiError,
	NodeConnectionTypes,
	NodeOperationError,
	type IDataObject,
	type IHookFunctions,
	type IHttpRequestMethods,
	type INodeType,
	type INodeTypeDescription,
	type IWebhookFunctions,
	type IWebhookResponseData,
	type JsonObject,
} from 'n8n-workflow';
import { API_BASE_URL } from '../PropulseCrm/shared/config';

// PropulseCRM refuses a signature older than this, and so do we.
const MAX_AGE_SECONDS = 300;
// Event ids already processed are kept this long (longer than MAX_AGE_SECONDS), to refuse a replayed request.
const REPLAY_WINDOW_MS = 10 * 60 * 1000;
const REPLAY_MAX_ENTRIES = 500;

// Same memory, but shared by the whole n8n process and checked-and-set in one synchronous step: two deliveries of the same
// event arriving at the same time cannot both pass (the workflow static data is only saved after each run).
const recentEvents = new Map<string, number>();
function claimEvent(key: string, now: number): boolean {
	for (const [k, at] of recentEvents) {
		if (now - at < REPLAY_WINDOW_MS && recentEvents.size <= REPLAY_MAX_ENTRIES * 10) {
			break;
		}
		recentEvents.delete(k);
	}
	const at = recentEvents.get(key);
	if (at !== undefined && now - at < REPLAY_WINDOW_MS) {
		return false;
	}
	recentEvents.set(key, now);
	return true;
}

// What the node keeps between activations (workflow static data). The secret is only ever stored here, never shown;
// like any n8n credential-free trigger, it is readable by whoever can open or export the workflow (see README).
interface SubscriptionData {
	hookId?: number;
	secret?: string;
	event?: string;
	targetUrl?: string;
	seen?: Array<[string, number]>;
}

type Hook = IHookFunctions;

async function propulseRequest(
	this: Hook,
	method: IHttpRequestMethods,
	path: string,
	body?: IDataObject,
	notFoundIsFine = false,
): Promise<IDataObject> {
	const authentication = this.getNodeParameter('authentication', 'oAuth2') as string;
	const credentialType = authentication === 'accessKey' ? 'propulseCrmApi' : 'propulseCrmOAuth2Api';
	try {
		return (await this.helpers.httpRequestWithAuthentication.call(this, credentialType, {
			method,
			url: `${API_BASE_URL}${path}`,
			headers: { Accept: 'application/json', 'Accept-Language': 'en' },
			body,
			json: true,
		})) as IDataObject;
	} catch (error) {
		// 404 on removal: already removed in PropulseCRM, which is what we want.
		if (notFoundIsFine && httpStatus(error) === 404) {
			return {};
		}
		throw new NodeApiError(this.getNode(), error as JsonObject, { message: apiErrorMessage(error) });
	}
}

// PropulseCRM answers {"error": {"code", "message", "hint", "fields"}}. Shown as is, it is clearer than a bare HTTP status.
function apiErrorMessage(error: unknown): string | undefined {
	const e = error as {
		response?: { body?: unknown; data?: unknown };
		cause?: { response?: { body?: unknown; data?: unknown } };
		description?: unknown;
	};
	const raw =
		e?.response?.body ?? e?.response?.data ?? e?.cause?.response?.body ?? e?.cause?.response?.data;
	let body: IDataObject | undefined;
	if (typeof raw === 'string') {
		try {
			body = JSON.parse(raw) as IDataObject;
		} catch {
			body = undefined;
		}
	} else if (raw && typeof raw === 'object') {
		body = raw as IDataObject;
	}
	const err = body?.error as IDataObject | undefined;
	if (!err) {
		return undefined;
	}
	const fields = err.fields as IDataObject | undefined;
	if (fields?.target_url) {
		return `PropulseCRM refused the address of this trigger: ${String(fields.target_url)} Your n8n server must be reachable from the internet over https (check the WEBHOOK_URL setting of n8n).`;
	}
	const parts = [err.message, err.hint].filter((p) => typeof p === 'string' && p !== '');
	return parts.length ? parts.join(' ') : undefined;
}

function httpStatus(error: unknown): number {
	const e = error as {
		httpCode?: string | number;
		status?: number;
		statusCode?: number;
		response?: { status?: number; statusCode?: number };
		cause?: { status?: number; statusCode?: number };
	};
	return Number(
		e?.httpCode ??
			e?.response?.status ??
			e?.response?.statusCode ??
			e?.status ??
			e?.statusCode ??
			e?.cause?.status ??
			e?.cause?.statusCode ??
			0,
	);
}

async function unsubscribe(this: Hook, hookId: number): Promise<void> {
	await propulseRequest.call(this, 'DELETE', `/hooks/${hookId}`, undefined, true);
}

function signatureIsValid(secret: string, timestamp: string, rawBody: Buffer, header: string): boolean {
	const expected = createHmac('sha256', secret)
		.update(Buffer.concat([Buffer.from(`${timestamp}.`, 'utf8'), rawBody]))
		.digest();
	// The header may hold several values separated by commas. Subscriptions never change secret (PropulseCRM refuses it),
	// so in practice there is one. Only 64 hexadecimal characters are compared, as bytes.
	return header
		.split(',')
		.map((part) => part.trim().toLowerCase())
		.filter((part) => /^v1=[0-9a-f]{64}$/.test(part))
		.some((part) => {
			const given = Buffer.from(part.slice(3), 'hex');
			return given.length === expected.length && timingSafeEqual(given, expected);
		});
}

function headerValue(value: string | string[] | undefined): string {
	return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
}

export class PropulseCrmTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'PropulseCRM Trigger',
		name: 'propulseCrmTrigger',
		icon: {
			light: 'file:../../icons/propulsecrm.svg',
			dark: 'file:../../icons/propulsecrm.dark.svg',
		},
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["event"]}}',
		description: 'Starts the workflow when something happens in PropulseCRM',
		defaults: {
			name: 'PropulseCRM Trigger',
		},
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'propulseCrmOAuth2Api',
				required: true,
				displayOptions: {
					show: {
						authentication: ['oAuth2'],
					},
				},
			},
			{
				name: 'propulseCrmApi',
				required: true,
				displayOptions: {
					show: {
						authentication: ['accessKey'],
					},
				},
			},
		],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'webhook',
			},
		],
		properties: [
			{
				displayName: 'Authentication',
				name: 'authentication',
				type: 'options',
				options: [
					{
						name: 'OAuth2 (Recommended)',
						value: 'oAuth2',
					},
					{
						name: 'Access Key',
						value: 'accessKey',
					},
				],
				default: 'oAuth2',
			},
			{
				displayName: 'Event',
				name: 'event',
				type: 'options',
				noDataExpression: true,
				required: true,
				default: 'invoice.paid',
				description:
					'The workflow starts each time this happens in PropulseCRM. The connection needs permission to read the related records.',
				options: [
					{
						name: 'Appointment Booked',
						value: 'appointment.booked',
						description: 'A new appointment is booked, on the booking page or by your team',
					},
					{
						name: 'Client Created',
						value: 'client.created',
						description: 'A new client is added (by your team, a sign-up or the API)',
					},
					{
						name: 'Estimate Accepted',
						value: 'estimate.accepted',
						description: 'An estimate is accepted, by the client or your team',
					},
					{
						name: 'Estimate Declined',
						value: 'estimate.declined',
						description: 'An estimate is declined',
					},
					{
						name: 'Estimate Sent',
						value: 'estimate.sent',
						description: 'An estimate is emailed to the client, or marked as sent',
					},
					{
						name: 'Invoice Created',
						value: 'invoice.created',
						description: 'An invoice is issued and gets its number. Drafts never trigger it.',
					},
					{
						name: 'Invoice Overdue',
						value: 'invoice.overdue',
						description: 'An invoice is past its due date (detected within a few minutes)',
					},
					{
						name: 'Invoice Paid',
						value: 'invoice.paid',
						description: 'An invoice is fully paid',
					},
					{
						name: 'Invoice Sent',
						value: 'invoice.sent',
						description: 'An invoice is emailed to the client, or marked as sent',
					},
					{
						name: 'Lead Created',
						value: 'lead.created',
						description: 'A new lead is added (by your team, a web form or an email)',
					},
					{
						name: 'Payment Received',
						value: 'payment.received',
						description: 'A payment is recorded on an invoice',
					},
					{
						name: 'Task Completed',
						value: 'task.completed',
						description: 'A task is marked as complete',
					},
					{
						name: 'Ticket Created',
						value: 'ticket.created',
						description: 'A new support ticket is opened (by your team, a client or a form)',
					},
				],
			},
			{
				displayName:
					'Each event comes with a signature that this node checks: requests that are not signed by PropulseCRM, or older than 5 minutes, are refused. Your n8n server must be reachable from the internet over https. Events that happen while the workflow is inactive are not sent later.',
				name: 'notice',
				type: 'notice',
				default: '',
			},
		],
	};

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const data = this.getWorkflowStaticData('node') as SubscriptionData;
				const targetUrl = this.getNodeWebhookUrl('default');
				const event = this.getNodeParameter('event') as string;
				if (
					data.hookId &&
					data.secret &&
					data.targetUrl === targetUrl &&
					data.event === event
				) {
					return true;
				}
				// Event changed on the same address: remove the old subscription first. Address changed (or static data copied
				// from another workflow by an import): the old subscription may belong to another workflow, so it is left alone
				// (an orphan only gets errors and is paused by PropulseCRM, visible in "My automations").
				if (data.hookId && data.targetUrl === targetUrl) {
					await unsubscribe.call(this, data.hookId);
				} else if (data.hookId) {
					this.logger.warn(
						`PropulseCRM: subscription ${data.hookId} was made for another address; it is not removed from here.`,
					);
				}
				delete data.hookId;
				delete data.secret;
				delete data.event;
				delete data.targetUrl;
				return false;
			},

			async create(this: IHookFunctions): Promise<boolean> {
				const data = this.getWorkflowStaticData('node') as SubscriptionData;
				const targetUrl = this.getNodeWebhookUrl('default') as string;
				const event = this.getNodeParameter('event') as string;
				const workflow = this.getWorkflow();
				const body: IDataObject = {
					event,
					target_url: targetUrl,
					label: (workflow.name || 'n8n workflow').slice(0, 190),
				};
				if (workflow.id) {
					body.reference = String(workflow.id).slice(0, 100);
				}

				let subscription = await propulseRequest.call(this, 'POST', '/hooks', body);
				if (!subscription.secret && subscription.id) {
					// The same subscription already existed and PropulseCRM only gives its secret once:
					// replace it to get a new secret, otherwise no event could be checked.
					await unsubscribe.call(this, Number(subscription.id));
					subscription = await propulseRequest.call(this, 'POST', '/hooks', body);
				}
				if (!subscription.id || typeof subscription.secret !== 'string' || subscription.secret === '') {
					throw new NodeOperationError(
						this.getNode(),
						'PropulseCRM did not return the subscription secret. Deactivate and activate the workflow again.',
					);
				}

				data.hookId = Number(subscription.id);
				data.secret = subscription.secret;
				data.event = event;
				data.targetUrl = targetUrl;
				data.seen = [];
				return true;
			},

			async delete(this: IHookFunctions): Promise<boolean> {
				const data = this.getWorkflowStaticData('node') as SubscriptionData;
				if (data.hookId) {
					try {
						await unsubscribe.call(this, data.hookId);
					} catch (error) {
						this.logger.warn(
							`PropulseCRM: subscription ${data.hookId} could not be removed: ${(error as Error).message}`,
						);
						return false;
					}
				}
				delete data.hookId;
				delete data.secret;
				delete data.event;
				delete data.targetUrl;
				delete data.seen;
				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const req = this.getRequestObject();
		const res = this.getResponseObject();
		const data = this.getWorkflowStaticData('node') as SubscriptionData;
		const headers = this.getHeaderData();

		const refuse = (status: number, message: string): IWebhookResponseData => {
			res.status(status).json({ error: message });
			return { noWebhookResponse: true };
		};
		const acknowledge = (): IWebhookResponseData => {
			res.status(200).json({ received: true });
			return { noWebhookResponse: true };
		};

		if (!data.secret) {
			return refuse(401, 'This trigger is not subscribed. Activate the workflow again.');
		}
		const rawBody = req.rawBody;
		if (!rawBody || rawBody.length === 0) {
			return refuse(400, 'Empty request.');
		}
		const timestamp = headerValue(headers['x-propulsecrm-timestamp']);
		const signature = headerValue(headers['x-propulsecrm-signature']);
		if (!/^\d{1,12}$/.test(timestamp) || signature === '') {
			return refuse(401, 'Missing signature.');
		}
		if (Math.abs(Date.now() / 1000 - Number(timestamp)) > MAX_AGE_SECONDS) {
			return refuse(401, 'Signature too old.');
		}
		if (!signatureIsValid(data.secret, timestamp, rawBody, signature)) {
			return refuse(401, 'Invalid signature.');
		}

		let envelope: IDataObject;
		try {
			envelope = JSON.parse(rawBody.toString('utf8')) as IDataObject;
		} catch {
			return refuse(400, 'Invalid JSON.');
		}
		if (!envelope || typeof envelope !== 'object' || Array.isArray(envelope)) {
			return refuse(400, 'Invalid event.');
		}
		// A test ("ping") or another event type: accepted, but the workflow does not start.
		if (envelope.type !== data.event) {
			return acknowledge();
		}

		// Replay: a valid signature stays valid for 5 minutes, so an event already processed is refused silently.
		// The key is the event id, inside the SIGNED body (same id on every retry). The X-PropulseCRM-Delivery header is not
		// signed and is never used for this check. No id: digest of the signed body.
		const eventId =
			typeof envelope.id === 'string' && envelope.id !== ''
				? envelope.id
				: `sha256:${createHash('sha256').update(rawBody).digest('hex')}`;
		const now = Date.now();
		const seen = (data.seen ?? []).filter(([, at]) => now - at < REPLAY_WINDOW_MS);
		if (
			seen.some(([id]) => id === eventId) ||
			!claimEvent(`${data.hookId ?? ''}:${eventId}`, now)
		) {
			data.seen = seen;
			return acknowledge();
		}
		seen.push([eventId, now]);
		data.seen = seen.slice(-REPLAY_MAX_ENTRIES);

		return {
			workflowData: [this.helpers.returnJsonArray([envelope])],
		};
	}
}
