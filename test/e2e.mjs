const endpoint = process.env.GRAPHQL_URL ?? 'http://localhost:3000/graphql';

async function gql(query) {
  let lastError;

  for (let attempt = 0; attempt < 30; attempt += 1) {
    let response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ query }),
      });
    } catch (error) {
      lastError = error;
      if (attempt === 29) break;
      await new Promise((resolve) => setTimeout(resolve, 1000));
      continue;
    }

    const body = await response.json();
    if (!response.ok || body.errors) {
      throw new Error(JSON.stringify(body.errors ?? body));
    }

    return body.data;
  }

  throw lastError;
}

async function expectGraphqlError(query, expectedMessage) {
  try {
    await gql(query);
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes(expectedMessage)) {
      throw error;
    }
    return;
  }

  throw new Error(`Expected GraphQL error containing: ${expectedMessage}`);
}

const results = {};
for (const name of ['Alice', 'Bob', 'Charlie']) {
  const data = await gql(`
    query {
      user(name: "${name}") {
        name
        accounts {
          id
          currency
          balance
          available
          transactions { amount createdAt }
        }
        monthlyStats { currency month income expense count }
      }
    }
  `);

  if (data.user?.name !== name || data.user.accounts.length === 0) {
    throw new Error(`Query.user failed for ${name}`);
  }
  results[name] = data.user;
}

if (results.Alice.accounts.length !== 4) {
  throw new Error('Alice query did not return the expected accounts');
}
if (
  results.Alice.accounts[0].balance !== 5723.68 ||
  results.Alice.accounts[0].available !== 5423.68
) {
  throw new Error('Unexpected Alice account 101 balance or available amount');
}
if (
  !results.Alice.monthlyStats.some(
    (stat) => stat.currency === 'EUR' && stat.month === '2026-02',
  )
) {
  throw new Error('Monthly statistics are not grouped by currency');
}

const missingUser = await gql('query { user(name: "Unknown") { id } }');
if (missingUser.user !== null) {
  throw new Error('An unknown user should return null');
}

await expectGraphqlError(
  'mutation { deposit(accountId: 104, amount: 0.001) { id } }',
  'Amount must be positive',
);
await expectGraphqlError(
  'mutation { deposit(accountId: 104, amount: 0.0000000001) { id } }',
  'Amount must be positive',
);
await expectGraphqlError(
  'mutation { deposit(accountId: 104, amount: 1.0000000001) { id } }',
  'Amount must be positive',
);
await expectGraphqlError(
  'mutation { deposit(accountId: 999999, amount: 0.01) { id } }',
  'Account not found',
);

console.log('QUERY_RESULTS_BEGIN');
console.log(JSON.stringify(results, null, 2));
console.log('QUERY_RESULTS_END');

const testAccount = results.Alice.accounts.find((account) => account.id === 104);
if (!testAccount) throw new Error('Test account 104 was not found');

const difference = Math.round((1 - testAccount.balance) * 100) / 100;
if (difference > 0) {
  await gql(`mutation { deposit(accountId: 104, amount: ${difference}) { id } }`);
} else if (difference < 0) {
  await gql(
    `mutation { withdraw(accountId: 104, amount: ${Math.abs(difference)}) { id } }`,
  );
}

const attempts = await Promise.all(
  Array.from({ length: 20 }, async () => {
    try {
      const data = await gql(
        'mutation { withdraw(accountId: 104, amount: 0.10) { id } }',
      );
      return data.withdraw !== null;
    } catch {
      return false;
    }
  }),
);

const succeeded = attempts.filter(Boolean).length;
if (succeeded !== 10) {
  throw new Error(`Expected 10 concurrent withdrawals to succeed, got ${succeeded}`);
}

await expectGraphqlError(
  'mutation { withdraw(accountId: 104, amount: 0.01) { id } }',
  'Insufficient available funds',
);
await expectGraphqlError(
  'mutation { transfer(fromAccountId: 101, toAccountId: 103, amount: 0.01) { id } }',
  'Currency mismatch',
);

const transfer = await gql(`
  mutation {
    transfer(fromAccountId: 101, toAccountId: 201, amount: 0.01) {
      id
      amount
      status
    }
  }
`);
if (transfer.transfer?.status !== 'COMPLETED') {
  throw new Error('Transfer mutation did not complete');
}

const reverseTransfer = await gql(`
  mutation {
    transfer(fromAccountId: 201, toAccountId: 101, amount: 0.01) {
      id
      status
    }
  }
`);
if (reverseTransfer.transfer?.status !== 'COMPLETED') {
  throw new Error('Reverse transfer did not complete');
}

console.log('GraphQL queries, validation, transfers and concurrent withdrawals passed.');
