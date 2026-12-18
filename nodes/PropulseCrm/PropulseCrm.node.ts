import { NodeConnectionTypes, type INodeType, type INodeTypeDescription } from 'n8n-workflow';
import { resourceOptions, resourceProperties } from './resources';
import { API_BASE_URL } from './shared/config';

export class PropulseCrm implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'PropulseCRM',
		name: 'propulseCrm',
		icon: {
			light: 'file:../../icons/propulsecrm.svg',
			dark: 'file:../../icons/propulsecrm.dark.svg',
		},
		group: ['input'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Work with your PropulseCRM account',
		defaults: {
			name: 'PropulseCRM',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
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
		requestDefaults: {
			baseURL: API_BASE_URL,
			headers: {
				Accept: 'application/json',
			},
		},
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
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: resourceOptions,
				default: 'client',
			},
			...resourceProperties,
		],
	};
}
