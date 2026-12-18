import type { Icon, ICredentialType, INodeProperties } from 'n8n-workflow';
import { API_BASE_URL, APP_ORIGIN, OAUTH_CLIENT_ID } from '../nodes/PropulseCrm/shared/config';

export class PropulseCrmOAuth2Api implements ICredentialType {
	name = 'propulseCrmOAuth2Api';

	extends = ['oAuth2Api'];

	displayName = 'PropulseCRM OAuth2 API';

	icon: Icon = {
		light: 'file:../icons/propulsecrm.svg',
		dark: 'file:../icons/propulsecrm.dark.svg',
	};

	documentationUrl = 'https://www.npmjs.com/package/n8n-nodes-propulsecrm#one-click-connection';

	// Every field is hidden: the user only selects "Connect".
	properties: INodeProperties[] = [
		{
			displayName: 'Grant Type',
			name: 'grantType',
			type: 'hidden',
			default: 'pkce',
		},
		{
			displayName: 'Authorization URL',
			name: 'authUrl',
			type: 'hidden',
			default: `${APP_ORIGIN}/connect/authorize`,
			required: true,
		},
		{
			displayName: 'Access Token URL',
			name: 'accessTokenUrl',
			type: 'hidden',
			default: `${API_BASE_URL}/oauth/token`,
			required: true,
		},
		{
			displayName: 'Client ID',
			name: 'clientId',
			type: 'hidden',
			default: OAUTH_CLIENT_ID,
			required: true,
		},
		{
			// A public client has no secret. The field is only here to hide the one inherited from oAuth2Api.
			displayName: 'Client Secret',
			name: 'clientSecret',
			type: 'hidden',
			typeOptions: { password: true },
			default: '',
		},
		{
			displayName: 'Scope',
			name: 'scope',
			type: 'hidden',
			default: '',
		},
		{
			displayName: 'Auth URI Query Parameters',
			name: 'authQueryParameters',
			type: 'hidden',
			default: '',
		},
		{
			displayName: 'Authentication',
			name: 'authentication',
			type: 'hidden',
			default: 'body',
		},
	];
}
