import { config } from '../config/env.js'

async function callMl(path, options = {}) {
  let response
  try {
    response = await fetch(`${config.mlServiceUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    })
  } catch (err) {
    throw new Error(
      `Python ML Prediction Service is unreachable at ${config.mlServiceUrl}. Start it with: uvicorn app:app --host 127.0.0.1 --port 8000 (${err.message})`,
    )
  }

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`ML service error (${response.status}): ${text}`)
  }
  return response.json()
}

export async function getMlHealth() {
  try {
    return await callMl('/health')
  } catch (err) {
    return {
      status: 'unreachable',
      error: err.message,
      model_loaded: false,
    }
  }
}

export async function predictSingle(payload) {
  return callMl('/predict', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function forecast24Hours(payload) {
  return callMl('/forecast-24h', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function retrainMlModel(records) {
  return callMl('/retrain', {
    method: 'POST',
    body: JSON.stringify({ records }),
  })
}
