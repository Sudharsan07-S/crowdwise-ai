import {
  DeleteCommand,
  GetCommand,
  PutCommand,
  ScanCommand,
  UpdateCommand,
} from '@aws-sdk/lib-dynamodb'
import { config } from '../config/env.js'
import { createDynamoDocClient } from '../services/awsService.js'

let docClient = null

function client() {
  if (!docClient) {
    docClient = createDynamoDocClient()
  }
  return docClient
}

function tableName(base) {
  return `${config.aws.dynamoPrefix}${base}`
}

async function scanAll(table) {
  const res = await client().send(new ScanCommand({ TableName: tableName(table) }))
  return res.Items ?? []
}

export const dynamoStore = {
  providerName: 'dynamodb',

  async init() {
    client()
  },

  async createUser(user) {
    await client().send(new PutCommand({ TableName: tableName('users'), Item: user }))
    return user
  },

  async findUserByEmail(email) {
    const items = await scanAll('users')
    return items.find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? null
  },

  async findUserById(id) {
    const res = await client().send(new GetCommand({ TableName: tableName('users'), Key: { id } }))
    return res.Item ?? null
  },

  async listUsers() {
    const items = await scanAll('users')
    return items
      .map(({ password_hash: _pw, ...safe }) => safe)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
  },

  async updateUserRole(id, role) {
    const res = await client().send(
      new UpdateCommand({
        TableName: tableName('users'),
        Key: { id },
        UpdateExpression: 'SET #r = :role',
        ExpressionAttributeNames: { '#r': 'role' },
        ExpressionAttributeValues: { ':role': role },
        ReturnValues: 'ALL_NEW',
      }),
    )
    if (!res.Attributes) return null
    const { password_hash: _pw, ...safe } = res.Attributes
    return safe
  },

  async createEvent(ev) {
    await client().send(new PutCommand({ TableName: tableName('events'), Item: ev }))
    return ev
  },

  async listEvents() {
    const items = await scanAll('events')
    return items.sort((a, b) => b.created_at.localeCompare(a.created_at))
  },

  async findEventById(id) {
    const res = await client().send(new GetCommand({ TableName: tableName('events'), Key: { id } }))
    return res.Item ?? null
  },

  async updateEvent(id, fields) {
    const existing = await this.findEventById(id)
    if (!existing) return null
    const updated = { ...existing, ...fields }
    await client().send(new PutCommand({ TableName: tableName('events'), Item: updated }))
    return updated
  },

  async deleteEvent(id) {
    await client().send(new DeleteCommand({ TableName: tableName('events'), Key: { id } }))
    return true
  },

  async createZone(zone) {
    await client().send(new PutCommand({ TableName: tableName('zones'), Item: zone }))
    return zone
  },

  async listZonesByEvent(eventId) {
    const items = await scanAll('zones')
    return items
      .filter((z) => z.event_id === eventId)
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
  },

  async findZoneById(id) {
    const res = await client().send(new GetCommand({ TableName: tableName('zones'), Key: { id } }))
    return res.Item ?? null
  },

  async createQueueRecord(rec) {
    await client().send(new PutCommand({ TableName: tableName('queue_records'), Item: rec }))
    return rec
  },

  async listQueueRecordsByEvent(eventId) {
    const items = await scanAll('queue_records')
    return items
      .filter((q) => q.event_id === eventId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
  },

  async listAllQueueRecords() {
    const items = await scanAll('queue_records')
    return items.sort((a, b) => b.created_at.localeCompare(a.created_at))
  },

  async createPrediction(pred) {
    await client().send(new PutCommand({ TableName: tableName('predictions'), Item: pred }))
    return pred
  },

  async listPredictionsByEvent(eventId) {
    const items = await scanAll('predictions')
    return items
      .filter((p) => p.event_id === eventId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 25)
  },

  async createCheckin(checkin) {
    await client().send(new PutCommand({ TableName: tableName('checkins'), Item: checkin }))
    return checkin
  },

  async listCheckinsByEvent(eventId) {
    const items = await scanAll('checkins')
    return items
      .filter((c) => c.event_id === eventId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 30)
  },

  async getCounts() {
    const [users, events, zones, queueRecords, predictions, checkins] = await Promise.all([
      scanAll('users'),
      scanAll('events'),
      scanAll('zones'),
      scanAll('queue_records'),
      scanAll('predictions'),
      scanAll('checkins'),
    ])
    return {
      users: users.length,
      events: events.length,
      zones: zones.length,
      queueRecords: queueRecords.length,
      predictions: predictions.length,
      checkins: checkins.length,
    }
  },
}
