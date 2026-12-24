const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data', 'chain.json');

class Blockchain {
  constructor() {
    this.difficulty = 3;
    this.chain = [];
    this.load();
  }

  createGenesisBlock() {
    const block = {
      index: 0,
      timestamp: new Date().toISOString(),
      data: { type: 'genesis', message: '链上农场创世区块' },
      previousHash: '0',
      nonce: 0,
      hash: ''
    };
    block.hash = this.calculateHash(block);
    return block;
  }

  calculateHash(block) {
    return crypto.createHash('sha256').update(JSON.stringify({
      index: block.index,
      timestamp: block.timestamp,
      data: block.data,
      previousHash: block.previousHash,
      nonce: block.nonce
    })).digest('hex');
  }

  proofOfWork(block) {
    block.nonce = 0;
    while (true) {
      block.hash = this.calculateHash(block);
      if (block.hash.startsWith('0'.repeat(this.difficulty))) return block;
      block.nonce += 1;
    }
  }

  addBlock(data) {
    const previousBlock = this.chain[this.chain.length - 1];
    const block = {
      index: previousBlock.index + 1,
      timestamp: new Date().toISOString(),
      data,
      previousHash: previousBlock.hash,
      nonce: 0,
      hash: ''
    };
    this.proofOfWork(block);
    this.chain.push(block);
    this.save();
    return block;
  }

  addRecord(record) {
    const required = ['productId', 'productName', 'event', 'location', 'operator'];
    for (const field of required) {
      if (!record[field] || !String(record[field]).trim()) {
        throw new Error(`缺少必填字段：${field}`);
      }
    }
    return this.addBlock({
      type: 'trace_record',
      ...record,
      recordedAt: new Date().toISOString()
    });
  }

  getRecords() {
    return this.chain.slice(1).map(block => ({
      blockIndex: block.index,
      blockHash: block.hash,
      ...block.data
    })).reverse();
  }

  searchRecords(keyword) {
    const key = String(keyword || '').trim().toLowerCase();
    if (!key) return this.getRecords();
    return this.getRecords().filter(item => [
      item.productId, item.productName, item.event, item.location, item.operator
    ].some(value => String(value).toLowerCase().includes(key)));
  }

  isValid() {
    for (let i = 1; i < this.chain.length; i += 1) {
      const current = this.chain[i];
      const previous = this.chain[i - 1];
      if (current.previousHash !== previous.hash) return false;
      if (current.hash !== this.calculateHash(current)) return false;
      if (!current.hash.startsWith('0'.repeat(this.difficulty))) return false;
    }
    return true;
  }

  getStats() {
    const records = this.getRecords();
    return {
      blockHeight: this.chain.length,
      recordCount: records.length,
      productCount: new Set(records.map(item => item.productId)).size,
      valid: this.isValid(),
      difficulty: this.difficulty,
      lastHash: this.chain[this.chain.length - 1].hash
    };
  }

  save() {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(this.chain, null, 2), 'utf8');
  }

  load() {
    if (fs.existsSync(DATA_FILE)) {
      this.chain = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      return;
    }
    this.chain = [this.createGenesisBlock()];
    const now = Date.now();
    const demoRecords = [
      { productId: 'AGRI-2026-001', productName: '有机菠菜', event: '种植', location: '海南三亚基地', operator: '张农户', offset: 0 },
      { productId: 'AGRI-2026-001', productName: '有机菠菜', event: '检测', location: '三亚质检中心', operator: '李检测员', offset: 1 },
      { productId: 'AGRI-2026-001', productName: '有机菠菜', event: '运输', location: '海口冷链仓', operator: '王司机', offset: 2 },
      { productId: 'AGRI-2026-002', productName: '富硒大米', event: '采收', location: '黑龙江五常基地', operator: '赵农户', offset: 3 }
    ];
    demoRecords.forEach(item => {
      const block = {
        index: this.chain.length,
        timestamp: new Date(now + item.offset * 3600000).toISOString(),
        data: { type: 'trace_record', productId: item.productId, productName: item.productName, event: item.event, location: item.location, operator: item.operator, recordedAt: new Date(now + item.offset * 3600000).toISOString() },
        previousHash: this.chain[this.chain.length - 1].hash,
        nonce: 0,
        hash: ''
      };
      this.proofOfWork(block);
      this.chain.push(block);
    });
    this.save();
  }
}

module.exports = new Blockchain();
