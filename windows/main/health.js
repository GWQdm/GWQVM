'use strict';
// 一键检测与自动修复：检查 QEMU 内核、固件、TPM、磁盘工具、数据目录、配置完整性、残留进程、端口与音频后端
const fs = require('fs');
const path = require('path');
const net = require('net');
const { execFile } = require('child_process');

function run(exe, args, timeoutMs) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => { if (!done) { done = true; resolve(v); } };
    const timer = setTimeout(() => finish({ code: -1, out: '', err: 'timeout' }), timeoutMs);
    try {
      execFile(exe, args, { timeout: timeoutMs, windowsHide: true }, (err, stdout, stderr) => {
        clearTimeout(timer);
        finish({ code: err ? (err.code === undefined ? -1 : err.code) : 0, out: String(stdout || ''), err: String(stderr || '') });
      });
    } catch (e) { clearTimeout(timer); finish({ code: -1, out: '', err: e.message }); }
  });
}

function item(id, label, ok, detail, fixable) {
  return { id, label, ok: !!ok, detail: String(detail || ''), fixable: !!fixable };
}

function portFree(p) {
  return new Promise((resolve) => {
    const srv = net.createServer();
    srv.once('error', () => resolve(false));
    srv.once('listening', () => srv.close(() => resolve(true)));
    srv.listen(p, '127.0.0.1');
  });
}

async function staleQemu(userData) {
  const ps = `Get-CimInstance Win32_Process -Filter "Name like 'qemu%'" -ErrorAction SilentlyContinue | ForEach-Object { "$($_.ProcessId)::$($_.Name)::$($_.CommandLine)" }`;
  const r = await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], 15000);
  const lines = (r.out || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const mine = lines.filter((l) => userData && l.toLowerCase().includes(String(userData).toLowerCase()));
  return { all: lines, mine };
}

async function runChecks(ctx) {
  const items = [];

  // 1) QEMU 内核
  items.push(item('qemu', 'QEMU 内核', !!ctx.qemuPath, ctx.qemuPath || '未检测到 QEMU：请在「虚拟化引擎」中检测或手动指定路径', false));

  // 2) qemu-img
  const img = ctx.qemuPath ? path.join(path.dirname(ctx.qemuPath), 'qemu-img.exe') : null;
  items.push(item('qemu-img', 'qemu-img 磁盘工具', !!(img && fs.existsSync(img)), img && fs.existsSync(img) ? img : '缺失：无法创建/转换虚拟磁盘', false));

  // 3) UEFI 固件
  let fw = null;
  try { fw = ctx.qemuPath ? ctx.findFirmware(ctx.qemuPath) : null; } catch (e) {}
  const fwOk = !!(fw && fw.code && fs.existsSync(fw.code) && (!fw.vars || fs.existsSync(fw.vars)));
  items.push(item('firmware', 'UEFI 固件（OVMF）', fwOk,
    fwOk ? (path.basename(fw.code) + (fw.vars ? ' + ' + path.basename(fw.vars) : '')) : '未找到 edk2 固件：UEFI 模式不可用（可改用传统 BIOS，或补装 QEMU 固件文件）',
    false));

  // 3.1) 安全启动（Secure Boot）：secure 固件 + 已并入微软证书的 vars 缺一不可
  let sbFw = null;
  try { sbFw = ctx.qemuPath ? ctx.findFirmware(ctx.qemuPath, { secureBoot: true }) : null; } catch (e) {}
  const sbOk = !!(sbFw && sbFw.secureBoot && sbFw.vars && fs.existsSync(sbFw.vars));
  items.push(item('secureboot', '安全启动（Secure Boot）', sbOk,
    sbOk
      ? (path.basename(sbFw.code) + ' + 微软签名库（PK/KEK/db 已内置，Standard Mode）')
      : '缺少安全启动固件：需要 gwq-ovmf-secboot-code.fd（EDK2 secure）与已并入微软证书的 vars，未就绪时勾选安全启动只会跑成普通 UEFI',
    false));

  // 4~10) 耗时探测全部并行：Windows 上启动一次 qemu.exe 常要 1~4 秒（DLL 加载 + 杀软扫描），
  // 串行跑多个探测会让「一键检测」看起来像点了没反应（实测串行 11.6 秒）。
  const soft = (fn, fallback, ms) => {
    let timer = null;
    return Promise.race([
      Promise.resolve().then(fn).catch(() => fallback),
      new Promise((res) => { timer = setTimeout(() => res(fallback), ms); }),
    ]).then((v) => { if (timer) clearTimeout(timer); return v; }, (v) => { if (timer) clearTimeout(timer); return fallback; });
  };

  const [tpmInfo, audioRes, vncOk, stale, netOk, free] = await Promise.all([
    // TPM 2.0（内置 QEMU 前端 + 内置 IBM TPM 2.0 模拟器）
    soft(async () => {
      if (ctx.qemuPath && ctx.tpmReady) return await ctx.tpmReady(ctx.qemuPath);
      const srv = ctx.qemuPath && ctx.findTpmServer ? ctx.findTpmServer(ctx.qemuPath) : null;
      const dev = ctx.qemuPath && ctx.hasTpmSupport ? await ctx.hasTpmSupport(ctx.qemuPath) : false;
      return { ok: !!(srv && dev), reason: !srv ? 'no-server' : (dev ? 'ok' : 'no-device'), server: srv };
    }, { ok: false, reason: 'timeout', server: null }, 6000),
    // 音频后端
    soft(async () => {
      if (!ctx.qemuPath) return { ok: true, detail: '检测跳过' };
      const r = await run(ctx.qemuPath, ['-audiodev', 'help'], 3500);
      const txt = ((r.out || '') + (r.err || '')).toLowerCase();
      const ok = txt.includes('dsound') || txt.includes('sdl') || txt.includes('wasapi');
      return { ok, detail: ok ? '可用' : '未检测到可用音频后端（虚拟机会自动关闭音频运行）' };
    }, { ok: true, detail: '探测超时，已按可用处理（不影响运行）' }, 4500),
    // 显示后端（VNC）
    soft(async () => (ctx.qemuPath && ctx.hasVncSupport) ? await ctx.hasVncSupport(ctx.qemuPath) : true, true, 4500),
    // 残留 QEMU 进程
    soft(async () => staleQemu(ctx.userData), { all: [], mine: [] }, 6000),
    // 网卡后端：引擎是否编译了 slirp（-netdev user）
    soft(async () => {
      if (!ctx.qemuPath) return false;
      const r = await run(ctx.qemuPath, ['-netdev', 'help'], 4000);
      const txt = String((r.out || '') + (r.err || ''));
      return /(^|\n)\s*user\s*($|\n)/i.test(txt);
    }, true, 4500),
    // 关键端口
    soft(async () => {
      const out = [];
      for (const p of [5900, 6100, 45000]) out.push(await portFree(p));
      return out;
    }, [true, true, true], 3000),
  ]);

  let tpmDetail;
  if (tpmInfo.ok) tpmDetail = '就绪：内置 IBM TPM 2.0 模拟器 + 带 tpm-crb 的 QEMU（' + (tpmInfo.server ? path.basename(tpmInfo.server) : 'tpm_server.exe') + '）';
  else if (tpmInfo.reason === 'no-device') tpmDetail = '当前 QEMU 构建缺少 tpm-crb：官方 Windows QEMU 在编译期禁用了 TPM，请使用随软件内置的 GWQVM 版 QEMU';
  else if (tpmInfo.reason === 'no-server') tpmDetail = '内置 TPM 2.0 模拟器缺失（引擎目录 tpm/tpm_server.exe）：请重新安装 GWQVM 或修复引擎文件';
  else if (tpmInfo.reason === 'timeout') tpmDetail = '探测超时：引擎响应过慢（可能被杀毒软件拦截），可点「自动修复」重试';
  else tpmDetail = '未检测到 QEMU，无法判断 TPM 状态';
  items.push(item('tpm', 'TPM 2.0（安全芯片）', tpmInfo.ok, tpmDetail, false));

  // 5) CPU 虚拟化
  const virt = ctx.sysInfo && ctx.sysInfo.cpuVirt;
  items.push(item('cpu', 'CPU 虚拟化', virt === true,
    virt === true ? '已开启（WHPX 可用）' : '未开启或未知：将使用 TCG 软件模拟（较慢，Win11 需 CPU 模型 max）', false));

  // 6) 数据目录可写
  let dirOk = true, dirDetail = ctx.dataDir;
  const probeDir = path.join(ctx.dataDir, '.gwq-probe');
  try {
    fs.mkdirSync(probeDir, { recursive: true });
    fs.writeFileSync(path.join(probeDir, 't.txt'), 'ok');
    fs.rmSync(probeDir, { recursive: true, force: true });
  } catch (e) { dirOk = false; dirDetail = '不可写：' + e.message; }
  items.push(item('datadir', '数据目录可写', dirOk, dirDetail, !dirOk));

  // 7) 虚拟机配置完整性
  let vmsOk = true, vmsDetail = '未启用严格校验';
  if (typeof ctx.loadVmsStrict === 'function') {
    try { vmsDetail = ctx.loadVmsStrict().length + ' 台虚拟机'; } catch (e) { vmsOk = false; vmsDetail = e.message; }
  }
  const bak = path.join(ctx.userData, 'machines.json.bak');
  items.push(item('vms', '虚拟机配置完整性', vmsOk, vmsDetail, !vmsOk && fs.existsSync(bak)));

  // 8) 残留 QEMU 进程
  items.push(item('stale', '残留 QEMU 进程', stale.mine.length === 0,
    stale.mine.length ? `发现 ${stale.mine.length} 个属于本软件的残留进程（可能锁定磁盘）` : '无残留',
    stale.mine.length > 0));

  // 9) 关键端口
  const ports = [5900, 6100, 45000];
  items.push(item('ports', '关键端口可用', free.every(Boolean),
    ports.map((p, i) => p + (free[i] ? '✓' : '✗')).join('  '), false));

  // 10) 音频后端
  items.push(item('audio', '音频后端', audioRes.ok, audioRes.detail, false));

  // 10.5) 网卡后端（NAT 上网）
  items.push(item('net', '网卡后端（NAT 上网）', !!netOk,
    netOk ? '支持 -netdev user，虚拟机可直接访问网络'
      : '当前引擎未编译 slirp：启动时会自动跳过虚拟网卡，虚拟机内没有网络（需换带 slirp 的引擎，或用 tap 桥接）',
    false));

  // 12) 显示后端（VNC）
  items.push(item('vnc', '显示后端（VNC）', vncOk,
    vncOk ? 'VNC（含 WebSocket）可用' : '当前 QEMU 未编译 VNC 后端：无法内嵌画面（虚拟机可无显示运行）', false));

  // 11) 日志目录
  const logDir = path.join(ctx.userData, 'logs');
  let logOk = true;
  try { fs.mkdirSync(logDir, { recursive: true }); } catch (e) { logOk = false; }
  items.push(item('logs', '日志目录', logOk, logDir, !logOk));

  return { items, summary: { total: items.length, failed: items.filter((i) => !i.ok).length, fixable: items.filter((i) => !i.ok && i.fixable).length } };
}

async function applyFixes(ctx, checks) {
  const done = [];
  const failed = [];
  for (const it of checks) {
    if (it.ok || !it.fixable) continue;
    try {
      if (it.id === 'datadir') {
        fs.mkdirSync(ctx.dataDir, { recursive: true });
        done.push('已重建数据目录');
      } else if (it.id === 'vms') {
        const bak = path.join(ctx.userData, 'machines.json.bak');
        const target = path.join(ctx.userData, 'machines.json');
        if (!fs.existsSync(bak)) throw new Error('没有可用备份');
        // 二次确认：只有当前文件确实无法解析时才用备份覆盖，避免误伤正常配置
        let broken = false;
        try { JSON.parse(fs.readFileSync(target, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { broken = true; }
        if (!broken) throw new Error('当前配置可正常解析，无需恢复');
        fs.copyFileSync(bak, target);
        done.push('已从 machines.json.bak 恢复虚拟机配置');
      } else if (it.id === 'stale') {
        const stale = await staleQemu(ctx.userData);
        let killed = 0;
        for (const line of stale.mine) {
          const pid = parseInt(line.split('::')[0], 10);
          if (!pid) continue;
          const r = await run('taskkill', ['/PID', String(pid), '/F'], 8000);
          if (r.code === 0) killed++;
        }
        done.push(`已结束 ${killed} 个残留 QEMU 进程`);
      } else if (it.id === 'tpm') {
        // TPM 2.0 随应用内置（引擎 tpm/tpm_server.exe），无需在线部署
      } else if (it.id === 'logs') {
        fs.mkdirSync(path.join(ctx.userData, 'logs'), { recursive: true });
        done.push('已创建日志目录');
      }
    } catch (e) {
      failed.push(it.label + '：' + e.message);
    }
  }
  return { done, failed };
}

module.exports = { runChecks, applyFixes };
