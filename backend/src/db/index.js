import { config } from '../config/env.js'
import { dynamoStore } from './dynamoStore.js'
import { sqliteStore } from './sqliteStore.js'

export const store = config.dbProvider === 'dynamodb' ? dynamoStore : sqliteStore
