import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';

const app = express();

app.use(cors());
app.use(express.json());

const itemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 }
  },
  { _id: false }
);

const dailyRecordSchema = new mongoose.Schema(
  {
    date: { type: String, required: true, unique: true },
    items: { type: [itemSchema], default: [] }
  },
  { timestamps: true }
);

const DailyRecord = mongoose.model('DailyRecord', dailyRecordSchema);

// Check whether this server and MongoDB are connected.
app.get('/api/health', (req, res) => {
  res.json({
    server: 'running',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'not connected'
  });
});

// Load all saved days.
app.get('/api/entries', async (req, res) => {
  try {
    const records = await DailyRecord.find().sort({ date: -1 });
    res.json(records);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Could not load entries.' });
  }
});

// Save a day, or update it if that date already exists.
app.put('/api/entries/:date', async (req, res) => {
  try {
    if (!Array.isArray(req.body.items)) {
      return res.status(400).json({ message: 'Items must be a list.' });
    }

    const items = req.body.items
      .filter(item => item.name && String(item.name).trim())
      .map(item => ({
        name: String(item.name).trim(),
        amount: Number(item.amount) || 0
      }));

    const record = await DailyRecord.findOneAndUpdate(
      { date: req.params.date },
      { date: req.params.date, items },
      { returnDocument: 'after', upsert: true, runValidators: true }
    );

    res.json(record);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Could not save this day.' });
  }
});

const port = process.env.PORT || 5000;

async function startServer() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB connected');
    app.listen(port, () => {
      console.log(`Nakshatra API listening on http://localhost:${port}`);
    });
  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  }
}

startServer();