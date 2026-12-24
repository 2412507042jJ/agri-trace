# 链上农场 · 区块链农产品溯源系统

> 平时作业一：区块链 + Node.js 后端 + Vue 3 前端。

## 功能

- 农产品溯源信息上链，包含种植、采收、检测、仓储、运输、上架等环节。
- 自研轻量级区块链：SHA-256 哈希、工作量证明、前后区块校验。
- 区块链浏览器：查看区块高度、哈希、前一区块哈希和链上记录。
- 节点监控：查看节点状态、区块高度和最近同步时间。
- 产品卡片组与关键词查询。
- 数据持久化到 `backend/data/chain.json`，重启不丢失。

## 技术栈

- 区块链：Node.js `crypto`，Proof of Work
- 后端：Node.js + Express
- 前端：Vue 3 + Vite
- 通信：REST API + Fetch

## 本地启动

```bash
npm install
npm run dev
```

- 前端：http://localhost:5173
- 后端：http://localhost:3001

首次启动会自动写入演示数据，便于展示完整溯源流程。

## 构建

```bash
npm run build
```

## 目录结构

```text
assignment1-agri-trace
├── backend
│   ├── blockchain.js
│   ├── server.js
│   └── data/chain.json          # 运行时自动生成
├── frontend
│   ├── index.html
│   ├── vite.config.js
│   └── src
│       ├── App.vue
│       ├── main.js
│       └── style.css
└── package.json
```

## 说明

本项目为课程平时作业实现，遵循“区块链 + 后端 + Vue 前端”的技术要求。区块链数据保存在本地 JSON 文件中，未连接真实公链。
