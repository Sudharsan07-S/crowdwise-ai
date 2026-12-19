import { CreateTableCommand, DynamoDBClient, ListTablesCommand } from '@aws-sdk/client-dynamodb'
import { config } from '../config/env.js'

const TABLES = ['users', 'events', 'zones', 'queue_records', 'predictions', 'checkins']

async function run() {
  const clientConfig = { region: config.aws.region }
  if (config.aws.dynamoEndpoint) {
    clientConfig.endpoint = config.aws.dynamoEndpoint
  }
  if (config.aws.accessKeyId && config.aws.secretAccessKey) {
    clientConfig.credentials = {
      accessKeyId: config.aws.accessKeyId,
      secretAccessKey: config.aws.secretAccessKey,
    }
  }

  const client = new DynamoDBClient(clientConfig)
  const existing = await client.send(new ListTablesCommand({}))
  const existingNames = new Set(existing.TableNames ?? [])

  for (const base of TABLES) {
    const tableName = `${config.aws.dynamoPrefix}${base}`
    if (existingNames.has(tableName)) {
      console.log(`Table already exists: ${tableName}`)
      continue
    }

    await client.send(
      new CreateTableCommand({
        TableName: tableName,
        AttributeDefinitions: [{ AttributeName: 'id', AttributeType: 'S' }],
        KeySchema: [{ AttributeName: 'id', KeyType: 'HASH' }],
        BillingMode: 'PAY_PER_REQUEST',
      }),
    )
    console.log(`Created DynamoDB table: ${tableName}`)
  }
}

run().catch((err) => {
  console.error('Failed to initialize DynamoDB tables:', err.message)
  process.exit(1)
})
