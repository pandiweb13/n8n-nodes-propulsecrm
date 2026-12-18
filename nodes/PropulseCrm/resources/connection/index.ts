import type { INodeProperties } from 'n8n-workflow';

const showOnlyForConnection = {
	resource: ['connection'],
};

export const connectionDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: showOnlyForConnection,
		},
		options: [
			{
				name: 'Get',
				value: 'get',
				action: 'Get the connection details',
				description: 'Check the connection and get the company name, permissions and monthly limit',
				routing: {
					request: {
						method: 'GET',
						url: '/me',
					},
				},
			},
		],
		default: 'get',
	},
];
