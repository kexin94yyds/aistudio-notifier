// AI Studio 任务完成通知 - 内容脚本
console.log('🔍 AI Studio Notifier 已注入页面');

// 配置
const CONFIG = {
  checkInterval: 1000,  // 检查间隔 (毫秒)
  debug: true
};

// 状态
let isMonitoring = false;
let lastTaskState = null;
let taskStartTime = null;

// 日志函数
function log(...args) {
  if (CONFIG.debug) {
    console.log('🤖 [AI Studio Notifier]', ...args);
  }
}

// 检测任务状态的多种方式
function detectTaskState() {
  const state = {
    isRunning: false,
    isCompleted: false,
    runTime: null,
    thinkTime: null,
    hasResult: false,
    statusText: ''
  };

  // 方式1: 检测 "Ran for X" 文本 (任务完成标志)
  const pageText = document.body.innerText;
  const ranForMatch = pageText.match(/Ran for (\d+)s/);
  if (ranForMatch) {
    state.isCompleted = true;
    state.runTime = parseInt(ranForMatch[1]);
  }

  // 方式2: 检测 "Thought for X seconds" 文本
  const thoughtMatch = pageText.match(/Thought for (\d+) seconds/);
  if (thoughtMatch) {
    state.thinkTime = parseInt(thoughtMatch[1]);
  }

  // 方式3: 检测加载/运行中状态
  const spinners = document.querySelectorAll('[role="progressbar"], .loading, .spinner');
  const runningTexts = ['Running', '正在运行', 'Generating', '生成中', 'Thinking', '思考中'];
  
  for (const text of runningTexts) {
    if (pageText.includes(text)) {
      state.isRunning = true;
      state.statusText = text;
      break;
    }
  }

  // 方式4: 检测结果区域
  const resultAreas = document.querySelectorAll('[data-test="response"], .response, .output, .result');
  if (resultAreas.length > 0) {
    state.hasResult = true;
  }

  // 方式5: 检测 MutationObserver 触发的特定元素
  const codeBlocks = document.querySelectorAll('pre, code');
  const videoElements = document.querySelectorAll('video');
  const imageElements = document.querySelectorAll('img[src*="generated"], img[src*="output"]');
  
  if (codeBlocks.length > 0 || videoElements.length > 0 || imageElements.length > 0) {
    state.hasResult = true;
  }

  return state;
}

// 发送通知
function sendNotification(message) {
  log('📢 发送通知:', message);
  
  // 发送到 background script
  chrome.runtime.sendMessage({
    type: 'TASK_COMPLETED',
    data: {
      message: message,
      url: window.location.href,
      timestamp: Date.now()
    }
  });

  // 同时尝试使用 Web Notification API (备用)
  if (Notification.permission === 'granted') {
    new Notification('🎉 AI Studio 任务完成！', {
      body: message,
      icon: 'https://www.gstatic.com/lamda/images/gemini_sparkle_v002_d4735304ff6292a690345.svg',
      requireInteraction: true
    });
  }

  // 播放提示音
  playSound();
}

// 播放提示音
function playSound() {
  try {
    // 使用扩展自带的 MP3 文件
    const audioUrl = chrome.runtime.getURL('notification.mp3');
    const audio = new Audio(audioUrl);
    audio.volume = 0.7;
    audio.play().catch((e) => {
      log('播放声音失败:', e);
    });
  } catch (e) {
    log('播放声音失败:', e);
  }
}

// 主监控循环
function startMonitoring() {
  if (isMonitoring) return;
  isMonitoring = true;
  log('🚀 开始监控任务状态...');

  // 请求通知权限
  if (Notification.permission === 'default') {
    Notification.requestPermission();
  }

  let previousState = null;

  const checkState = () => {
    if (!isMonitoring) return;

    const currentState = detectTaskState();
    
    // 检测状态变化
    if (previousState) {
      // 从运行中变为完成
      if (previousState.isRunning && !currentState.isRunning && currentState.isCompleted) {
        const duration = currentState.runTime ? `运行了 ${currentState.runTime} 秒` : '';
        sendNotification(`任务已完成！${duration}`);
      }
      
      // 检测到新的结果
      if (!previousState.hasResult && currentState.hasResult && currentState.isCompleted) {
        sendNotification('检测到新的生成结果！');
      }
    }

    // 第一次检测到正在运行的任务
    if (!previousState?.isRunning && currentState.isRunning) {
      log('📍 检测到任务开始运行:', currentState.statusText);
      taskStartTime = Date.now();
    }

    previousState = { ...currentState };
    
    // 继续下一次检查
    setTimeout(checkState, CONFIG.checkInterval);
  };

  checkState();
}

// 使用 MutationObserver 监控 DOM 变化
function setupMutationObserver() {
  const observer = new MutationObserver((mutations) => {
    // 检测关键变化
    for (const mutation of mutations) {
      if (mutation.type === 'childList' || mutation.type === 'characterData') {
        // 有 DOM 变化，可能任务状态改变了
        // 这里不立即检查，让主循环处理
      }
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true
  });

  log('👀 MutationObserver 已设置');
}

// 初始化
function init() {
  log('🎬 初始化 AI Studio Notifier...');
  
  // 等待页面完全加载
  if (document.readyState === 'complete') {
    startMonitoring();
    setupMutationObserver();
  } else {
    window.addEventListener('load', () => {
      startMonitoring();
      setupMutationObserver();
    });
  }

  // 注入浮动状态指示器
  injectStatusIndicator();
}

// 注入浮动状态指示器
function injectStatusIndicator() {
  const indicator = document.createElement('div');
  indicator.id = 'aistudio-notifier-indicator';
  indicator.innerHTML = `
    <style>
      #aistudio-notifier-indicator {
        position: fixed;
        bottom: 20px;
        left: 20px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 8px 16px;
        border-radius: 20px;
        font-size: 12px;
        font-family: -apple-system, BlinkMacSystemFont, sans-serif;
        box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
        z-index: 999999;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 8px;
        transition: all 0.3s ease;
      }
      #aistudio-notifier-indicator:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(102, 126, 234, 0.6);
      }
      #aistudio-notifier-indicator .pulse {
        width: 8px;
        height: 8px;
        background: #4ade80;
        border-radius: 50%;
        animation: pulse 2s ease-in-out infinite;
      }
      @keyframes pulse {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.5; transform: scale(1.2); }
      }
    </style>
    <div class="pulse"></div>
    <span>通知监控中...</span>
  `;
  
  document.body.appendChild(indicator);
  
  // 点击显示状态
  indicator.addEventListener('click', () => {
    const state = detectTaskState();
    alert(`当前状态:\n运行中: ${state.isRunning}\n已完成: ${state.isCompleted}\n运行时间: ${state.runTime || '未知'}s\n思考时间: ${state.thinkTime || '未知'}s`);
  });
  
  log('✅ 状态指示器已注入');
}

// 启动
init();

