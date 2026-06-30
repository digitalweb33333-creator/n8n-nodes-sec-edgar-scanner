import { IExecuteFunctions, INodeProperties } from 'n8n-workflow';

// Helper functions for parameter extraction
function getFixedCollectionParam(
	context: IExecuteFunctions,
	paramName: string,
	itemIndex: number,
	optionName: string,
	transformType: 'passthrough' | 'mapValues',
): Record<string, any> {
	const param = context.getNodeParameter(paramName, itemIndex, {}) as { [key: string]: any[] };
	if (!param?.[optionName]?.length) return {};

	let result = param[optionName];
	if (transformType === 'mapValues') {
		result = result.map((item: any) => item.value);
	}
	return { [paramName]: result };
}

function getJsonParam(context: IExecuteFunctions, paramName: string, itemIndex: number): Record<string, any> {
	try {
		const rawValue = context.getNodeParameter(paramName, itemIndex);
		if (typeof rawValue === 'string' && rawValue.trim() === '') {
			return {};
		}
		return { [paramName]: typeof rawValue === 'string' ? JSON.parse(rawValue) : rawValue };
	} catch (error) {
		throw new Error(`Invalid JSON in parameter "${paramName}": ${(error as Error).message}`);
	}
}

function getOptionalParam(context: IExecuteFunctions, paramName: string, itemIndex: number): Record<string, any> {
	const value = context.getNodeParameter(paramName, itemIndex);
	return value !== undefined && value !== null && value !== '' ? { [paramName]: value } : {};
}

export function buildActorInput(
	context: IExecuteFunctions,
	itemIndex: number,
	defaultInput: Record<string, any>,
): Record<string, any> {
	return {
		...defaultInput,
		// Company (ticker / name / CIK) (query)
		...getOptionalParam(context, 'query', itemIndex),
		// Multiple companies (optional) (queries)
		...getFixedCollectionParam(context, 'queries', itemIndex, 'values', 'mapValues'),
		// Filing types (optional) (filing_types)
		...getFixedCollectionParam(context, 'filing_types', itemIndex, 'values', 'mapValues'),
		// Date window (days) (window_days)
		window_days: context.getNodeParameter('window_days', itemIndex),
		// Include insider transactions (Form 3/4/5) (include_insider)
		include_insider: context.getNodeParameter('include_insider', itemIndex),
		// Include company facts (include_facts)
		include_facts: context.getNodeParameter('include_facts', itemIndex),
		// Max results (cost cap) (max_items)
		max_items: context.getNodeParameter('max_items', itemIndex),
	};
}

const authenticationProperties: INodeProperties[] = [
	{
		displayName: 'Authentication',
		name: 'authentication',
		type: 'options',
		options: [
			{
				name: 'API Key',
				value: 'apifyApi',
			},
			{
				name: 'OAuth2',
				value: 'apifyOAuth2Api',
			},
		],
		default: 'apifyApi',
		description: 'Choose which authentication method to use',
	},
];

export const actorProperties: INodeProperties[] = [
  {
    "displayName": "Company (ticker / name / CIK)",
    "name": "query",
    "description": "Ticker (e.g. AAPL), company name (e.g. Apple Inc) or CIK (e.g. 320193).",
    "required": false,
    "default": "AAPL",
    "type": "string"
  },
  {
    "displayName": "Multiple companies (optional)",
    "name": "queries",
    "description": "Optional list of tickers/names/CIKs to scan in one run. Overrides 'query' when set.",
    "required": false,
    "default": {},
    "type": "fixedCollection",
    "typeOptions": {
      "multipleValues": true
    },
    "options": [
      {
        "name": "values",
        "displayName": "Values",
        "values": [
          {
            "displayName": "Value",
            "name": "value",
            "type": "string",
            "default": ""
          }
        ]
      }
    ]
  },
  {
    "displayName": "Filing types (optional)",
    "name": "filing_types",
    "description": "Filter filings by form type, e.g. 10-K, 10-Q, 8-K, S-1. Empty = all filing types. Insider forms (3/4/5) are controlled by 'include_insider'.",
    "required": false,
    "default": {},
    "type": "fixedCollection",
    "typeOptions": {
      "multipleValues": true
    },
    "options": [
      {
        "name": "values",
        "displayName": "Values",
        "values": [
          {
            "displayName": "Value",
            "name": "value",
            "type": "string",
            "default": ""
          }
        ]
      }
    ]
  },
  {
    "displayName": "Date window (days)",
    "name": "window_days",
    "description": "Only filings from the last N days.",
    "required": false,
    "default": 90,
    "type": "number",
    "typeOptions": {
      "minValue": 1,
      "maxValue": 3650
    }
  },
  {
    "displayName": "Include insider transactions (Form 3/4/5)",
    "name": "include_insider",
    "description": "Include insider trading filings (Form 3, 4, 5).",
    "required": false,
    "default": true,
    "type": "boolean"
  },
  {
    "displayName": "Include company facts",
    "name": "include_facts",
    "description": "Include a company-facts record (name, CIK, SIC/industry, address, state of incorporation).",
    "required": false,
    "default": true,
    "type": "boolean"
  },
  {
    "displayName": "Max results (cost cap)",
    "name": "max_items",
    "description": "Maximum records returned/charged per run.",
    "required": false,
    "default": 50,
    "type": "number",
    "typeOptions": {
      "minValue": 1,
      "maxValue": 1000
    }
  }
];

export const properties: INodeProperties[] = [...actorProperties, ...authenticationProperties];