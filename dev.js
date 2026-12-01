#!/usr/bin/env node
/**
 * MediAssist AI — Unified Development Stack Runner
 * Cross-platform launcher for both Backend (port 3001) and Frontend (port 5173).
 * Works on macOS, Linux, and Windows without external process managers.
 */
import { spawn } from 'child_process';
import process from 'process';

console.log('====================================================');
console.log('🏥 Starting MediAssist AI Dual-Engine Stack');
console.log('   • Backend API Server:  http://localhost:3001');
console.log('   • Frontend Web Client: http://localhost:5173');
console.log('   • Mode: Relational SQLite Fallback + Smart Triage');
console.log('====================================================\n');

// 1. Launch Backend API Server
const backend = spawn('node', ['server/index.js'], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, PORT: process.env.PORT || '3001' }
});

// 2. Launch Frontend Vite Dev Server
const frontend = spawn('npx', ['vite', '--host'], {
  stdio: 'inherit',
  shell: true
});

// Handle termination signals cleanly
function shutdown(signal) {
  console.log(`\n🛑 Received ${signal}. Shutting down MediAssist AI services...`);
  try {
    if (backend && !backend.killed) backend.kill('SIGTERM');
  } catch (err) {}
  try {
    if (frontend && !frontend.killed) frontend.kill('SIGTERM');
  } catch (err) {}
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

backend.on('error', (err) => {
  console.error('❌ Failed to start Backend Server:', err);
});

frontend.on('error', (err) => {
  console.error('❌ Failed to start Frontend Client:', err);
});
