import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';
import { API_BASE_URL } from '../nodes/PropulseCrm/shared/config';

export class PropulseCrmApi implements ICredentialType {
	name = 'propulseCrmApi';

	displayName = 'PropulseCRM API';

	icon: Icon = {
		light: 'file:../icons/propulsecrm.svg',
		dark: 'file:../icons/propulsecrm.dark.svg',
	};

	documentationUrl = 'https://www.npmjs.com/package/n8n-nodes-propulsecrm#access-key';

	properties: INodeProperties[] = [
		{
			displayName: 'Access Key',
			name: 'accessKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'Created by an administrator in PropulseCRM, on the Intégrations page, under Options avancées',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.accessKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: API_BASE_URL,
			url: '/me',
			method: 'GET',
		},
	};
}
