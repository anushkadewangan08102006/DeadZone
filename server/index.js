import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'

const app = express()
const port = process.env.PORT || 3001
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',').map(s => s.trim()).filter(Boolean)
app.use(cors({ origin(origin, cb) { if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) return cb(null, true); cb(new Error('Origin not allowed by CORS')) } }))
app.use(express.json({ limit: '10kb' }))
const scoreSchema = new mongoose.Schema({ guestId: { type: String, required: true, unique: true, minlength: 8, maxlength: 100 }, highScore: { type: Number, required: true, min: 0 }, updatedAt: { type: Date, default: Date.now } }, { versionKey: false })
const Score = mongoose.model('Score', scoreSchema)
let dbReady = false

app.get('/api/health', (_req, res) => res.json({ status: 'ok', database: dbReady ? 'connected' : 'unavailable' }))
app.post('/api/scores', async (req, res) => {
  const { guestId, score } = req.body || {}
  if (typeof guestId !== 'string' || guestId.length < 8 || guestId.length > 100 || !Number.isSafeInteger(score) || score < 0 || score > 100000000) return res.status(400).json({ error: 'Provide a valid guestId and non-negative integer score.' })
  if (!dbReady) return res.status(503).json({ error: 'Score storage is temporarily unavailable.' })
  try {
    const result = await Score.findOneAndUpdate({ guestId }, { $max: { highScore: score }, $set: { updatedAt: new Date() }, $setOnInsert: { guestId } }, { upsert: true, new: true, runValidators: true })
    res.json({ guestId: result.guestId, highScore: result.highScore })
  } catch (error) { console.error('Score save failed:', error.message); res.status(500).json({ error: 'Could not save score.' }) }
})
app.use((err, _req, res, _next) => { if (err.message?.includes('CORS')) return res.status(403).json({ error: 'Origin not allowed.' }); console.error(err); res.status(500).json({ error: 'Server error.' }) })

if (process.env.MONGODB_URI) {
  mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 }).then(() => { dbReady = true; console.log('MongoDB connected') }).catch(err => console.error('MongoDB connection failed; score API will return 503:', err.message))
} else console.warn('MONGODB_URI is not set; score API is running in storage-unavailable mode.')
app.listen(port, () => console.log(`DEADZONE API listening on ${port}`))
