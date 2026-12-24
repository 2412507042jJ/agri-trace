const express = require('express');
const cors = require('cors');
const blockchain = require('./blockchain');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'agri-trace', time: new Date().toISOString() });
});

app.get('/api/stats', (req, res) => {
  res.json(blockchain.getStats());
});

app.get('/api/records', (req, res) => {
  res.json({ records: blockchain.searchRecords(req.query.keyword) });
});

app.post('/api/records', (req, res) => {
  try {
    const block = blockchain.addRecord(req.body);
    res.status(201).json({ block, stats: blockchain.getStats() });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get('/api/chain', (req, res) => {
  res.json({ chain: blockchain.chain, valid: blockchain.isValid() });
});

app.get('/api/nodes', (req, res) => {
  const stats = blockchain.getStats();
  res.json({
    nodes: [
      { id: 'node-agri-01', name: '三亚基地节点', status: 'online', height: stats.blockHeight, latency: 24, syncedAt: new Date().toISOString() },
      { id: 'node-agri-02', name: '质检中心节点', status: 'online', height: stats.blockHeight, latency: 31, syncedAt: new Date().toISOString() },
      { id: 'node-agri-03', name: '冷链仓储节点', status: 'online', height: stats.blockHeight, latency: 18, syncedAt: new Date().toISOString() }
    ]
  });
});

app.listen(PORT, () => {
  console.log(`Agri Trace backend running at http://localhost:${PORT}`);
});
