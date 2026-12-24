<script setup>
import { computed, onMounted, reactive, ref } from 'vue';

const activeTab = ref('dashboard');
const stats = ref({});
const records = ref([]);
const chain = ref([]);
const nodes = ref([]);
const keyword = ref('');
const message = ref('');
const form = reactive({ productId: '', productName: '', event: '种植', location: '', operator: '' });
const eventOptions = ['种植', '采收', '检测', '仓储', '运输', '上架'];

const filteredRecords = computed(() => {
  const key = keyword.value.trim().toLowerCase();
  if (!key) return records.value;
  return records.value.filter(item => [item.productId, item.productName, item.event, item.location, item.operator]
    .some(value => String(value).toLowerCase().includes(key)));
});

async function loadData() {
  const [statsRes, recordsRes, chainRes, nodesRes] = await Promise.all([
    fetch('/api/stats'), fetch('/api/records'), fetch('/api/chain'), fetch('/api/nodes')
  ]);
  stats.value = await statsRes.json();
  records.value = (await recordsRes.json()).records;
  chain.value = (await chainRes.json()).chain;
  nodes.value = (await nodesRes.json()).nodes;
}

async function submitRecord() {
  message.value = '';
  try {
    const response = await fetch('/api/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || '提交失败');
    message.value = `上链成功，区块高度：${result.block.index}`;
    form.productId = '';
    form.productName = '';
    form.location = '';
    form.operator = '';
    await loadData();
  } catch (error) {
    message.value = error.message;
  }
}

function shortHash(hash) {
  return hash ? `${hash.slice(0, 10)}...${hash.slice(-8)}` : '-';
}

function formatTime(value) {
  return new Date(value).toLocaleString('zh-CN', { hour12: false });
}

onMounted(loadData);
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <div class="brand">
        <div class="brand-mark">链</div>
        <div>
          <h1>链上农场</h1>
          <p>农产品溯源系统</p>
        </div>
      </div>
      <nav>
        <button v-for="item in [
          { key: 'dashboard', label: '溯源总览', icon: '◈' },
          { key: 'records', label: '链上记录', icon: '▤' },
          { key: 'chain', label: '区块链浏览器', icon: '⛓' },
          { key: 'nodes', label: '节点监控', icon: '◉' }
        ]" :key="item.key" :class="{ active: activeTab === item.key }" @click="activeTab = item.key">
          <span>{{ item.icon }}</span>{{ item.label }}
        </button>
      </nav>
      <div class="sidebar-footer">
        <span class="status-dot"></span>
        区块链网络运行中
      </div>
    </aside>

    <main class="main-content">
      <header class="topbar">
        <div>
          <p class="eyebrow">BLOCKCHAIN TRACEABILITY</p>
          <h2>{{ { dashboard: '溯源总览', records: '链上记录', chain: '区块链浏览器', nodes: '节点监控' }[activeTab] }}</h2>
        </div>
        <div class="network-pill">SHA-256 · PoW · {{ stats.difficulty || 3 }} 位难度</div>
      </header>

      <section v-if="activeTab === 'dashboard'" class="page">
        <div class="stats-grid">
          <article class="stat-card"><span>区块高度</span><strong>{{ stats.blockHeight || 0 }}</strong><small>Chain Height</small></article>
          <article class="stat-card"><span>溯源记录</span><strong>{{ stats.recordCount || 0 }}</strong><small>Trace Records</small></article>
          <article class="stat-card"><span>产品批次</span><strong>{{ stats.productCount || 0 }}</strong><small>Product Batches</small></article>
          <article class="stat-card" :class="{ warning: !stats.valid }"><span>链完整性</span><strong>{{ stats.valid ? '正常' : '异常' }}</strong><small>Chain Integrity</small></article>
        </div>

        <div class="dashboard-grid">
          <section class="panel">
            <div class="panel-heading"><h3>新增溯源记录</h3><span>数据将写入区块链</span></div>
            <form class="record-form" @submit.prevent="submitRecord">
              <label>产品编号<input v-model="form.productId" placeholder="如 AGRI-2026-003" required /></label>
              <label>产品名称<input v-model="form.productName" placeholder="如 有机番茄" required /></label>
              <label>溯源环节
                <select v-model="form.event"><option v-for="event in eventOptions" :key="event">{{ event }}</option></select>
              </label>
              <label>当前位置<input v-model="form.location" placeholder="如 广州冷链仓" required /></label>
              <label>责任人<input v-model="form.operator" placeholder="如 张同学" required /></label>
              <button class="primary-btn" type="submit">确认上链</button>
            </form>
            <p v-if="message" class="form-message">{{ message }}</p>
          </section>

          <section class="panel">
            <div class="panel-heading"><h3>最新链上记录</h3><button class="text-btn" @click="activeTab = 'records'">查看全部 →</button></div>
            <div class="timeline">
              <article v-for="item in records.slice(0, 5)" :key="item.blockIndex" class="timeline-item">
                <div class="timeline-dot"></div>
                <div class="timeline-content">
                  <div><strong>{{ item.productName }}</strong><span class="tag">{{ item.event }}</span></div>
                  <p>{{ item.productId }} · {{ item.location }}</p>
                  <small>#{{ item.blockIndex }} · {{ formatTime(item.recordedAt) }} · {{ item.operator }}</small>
                </div>
              </article>
            </div>
          </section>
        </div>
      </section>

      <section v-else-if="activeTab === 'records'" class="page">
        <div class="panel">
          <div class="panel-heading">
            <h3>产品溯源记录</h3>
            <input v-model="keyword" class="search-input" placeholder="搜索产品编号、名称、地点或责任人" />
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>区块</th><th>产品编号</th><th>产品名称</th><th>环节</th><th>位置</th><th>责任人</th><th>时间</th></tr></thead>
              <tbody>
                <tr v-for="item in filteredRecords" :key="item.blockIndex">
                  <td>#{{ item.blockIndex }}</td><td>{{ item.productId }}</td><td>{{ item.productName }}</td>
                  <td><span class="tag">{{ item.event }}</span></td><td>{{ item.location }}</td><td>{{ item.operator }}</td>
                  <td>{{ formatTime(item.recordedAt) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section v-else-if="activeTab === 'chain'" class="page">
        <div class="panel">
          <div class="panel-heading"><h3>区块链账本</h3><span>共 {{ chain.length }} 个区块</span></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>高度</th><th>时间</th><th>类型</th><th>当前哈希</th><th>前一区块哈希</th><th>Nonce</th></tr></thead>
              <tbody>
                <tr v-for="block in [...chain].reverse()" :key="block.index">
                  <td>#{{ block.index }}</td><td>{{ formatTime(block.timestamp) }}</td>
                  <td>{{ block.data.type === 'genesis' ? '创世区块' : '溯源记录' }}</td>
                  <td><code>{{ shortHash(block.hash) }}</code></td><td><code>{{ shortHash(block.previousHash) }}</code></td><td>{{ block.nonce }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section v-else class="page">
        <div class="node-grid">
          <article v-for="node in nodes" :key="node.id" class="node-card">
            <div class="node-title"><span class="status-dot"></span><h3>{{ node.name }}</h3></div>
            <p>{{ node.id }}</p>
            <div class="node-metrics"><span>区块高度<strong>{{ node.height }}</strong></span><span>网络延迟<strong>{{ node.latency }} ms</strong></span></div>
            <small>最近同步：{{ formatTime(node.syncedAt) }}</small>
          </article>
        </div>
      </section>
    </main>
  </div>
</template>
