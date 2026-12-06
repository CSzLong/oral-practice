import { SQL_JS_CONFIG } from '../config/constants.js';

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve(src);
    script.onerror = () => reject(new Error(`加载失败: ${src}`));
    document.head.appendChild(script);
  });
}

export async function resolveSqlJs() {
  if (typeof globalThis.initSqlJs === 'function') {
    return {
      initFn: globalThis.initSqlJs,
      base: SQL_JS_CONFIG.LOCAL_BASE,
      mode: '本地离线',
    };
  }

  try {
    await loadScript(`${SQL_JS_CONFIG.LOCAL_BASE}sql-wasm.js`);
    if (typeof globalThis.initSqlJs === 'function') {
      return {
        initFn: globalThis.initSqlJs,
        base: SQL_JS_CONFIG.LOCAL_BASE,
        mode: '本地离线',
      };
    }
  } catch {
    // Fallback to CDN when online
  }

  if (navigator.onLine) {
    await loadScript(`${SQL_JS_CONFIG.CDN_BASE}sql-wasm.js`);
    if (typeof globalThis.initSqlJs === 'function') {
      return {
        initFn: globalThis.initSqlJs,
        base: SQL_JS_CONFIG.CDN_BASE,
        mode: '在线备用',
      };
    }
  }

  throw new Error('离线状态下未找到本地引擎文件（sql-wasm.js / sql-wasm.wasm）');
}
