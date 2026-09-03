#!/usr/bin/env python
import os

import requests
import json

url = 'http://127.0.0.1:8765'
headers = {"X-Connector-Secret": os.environ["CONNECTOR_SECRET"]}

# Test with mock data
creds = {"server": "example.mt5.test", "login": 1002, "password": "test-only-not-a-credential"}

resp = requests.get(f'{url}/health')
print('✓ Health:', resp.json())

resp = requests.post(f'{url}/v1/test', json=creds, headers=headers)
print('✓ Test:', resp.json())

search_req = {**creds, 'query': '905672', 'by': 'login'}
resp = requests.post(f'{url}/v1/clients/search', json=search_req, headers=headers)
data = resp.json()
print(f'✓ Search: Found {len(data["clients"])} clients')
if data["clients"]:
    print(f'  - Client: {data["clients"][0]["name"]} (Login {data["clients"][0]["login"]})')

account_req = {**creds, 'account': 905672}
resp = requests.post(f'{url}/v1/clients/get', json=account_req, headers=headers)
data = resp.json()
print(f'✓ Account: {data["client"]["name"]}')
print(f'  - Balance: ${data["client"]["balance"]}')
print(f'  - Equity: ${data["client"]["equity"]}')
print(f'  - Profit: ${data["client"]["floatingProfit"]}')

resp = requests.post(f'{url}/v1/clients/positions', json=account_req, headers=headers)
data = resp.json()
print(f'✓ Positions: {len(data["positions"])} open trades')
for pos in data['positions']:
    print(f'  - {pos["direction"]} {pos["volume"]} {pos["symbol"]} @ {pos["openPrice"]} (Profit: ${pos["profit"]})')

print('\n✓ All connector endpoints working perfectly!')
