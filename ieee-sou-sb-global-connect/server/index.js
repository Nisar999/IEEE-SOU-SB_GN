import cors from 'cors'
import express from 'express'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
app.use(cors())

const PORT = process.env.PORT ? Number(process.env.PORT) : 8787
const DATA_PATH =
  process.env.ALUMNI_JSON_PATH ||
  path.resolve(__dirname, '..', '..', 'alumni_clean.json')

let cache = {
  mtimeMs: 0,
  data: [],
}

function loadAlumniData() {
  try {
    const stat = fs.statSync(DATA_PATH)
    if (stat.mtimeMs === cache.mtimeMs && cache.data.length) return cache.data

    const rawData = fs.readFileSync(DATA_PATH, 'utf8')
    const alumni = JSON.parse(rawData)

    cache = { mtimeMs: stat.mtimeMs, data: alumni }
    return alumni
  } catch (err) {
    console.error(`[server] error reading data: ${err.message}`)
    return []
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, dataPath: DATA_PATH })
})

app.get('/api/alumni', (_req, res) => {
  try {
    const data = loadAlumniData()
    res.json({ alumni: data })
  } catch (err) {
    res.status(500).json({
      error: 'Failed to read alumni data',
      message: err?.message || String(err),
    })
  }
})

app.listen(PORT, () => {
  console.log(`[server] listening on http://localhost:${PORT}`)
  console.log(`[server] using data source: ${DATA_PATH}`)
})

