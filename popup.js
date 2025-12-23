// Popup 脚本
document.addEventListener('DOMContentLoaded', async () => {
  // 元素引用
  const statusBadge = document.getElementById('statusBadge');
  const statusDot = document.getElementById('statusDot');
  const statusText = document.getElementById('statusText');
  const permissionStatus = document.getElementById('permissionStatus');
  const notificationCount = document.getElementById('notificationCount');

  // 1. 检查通知权限
  const permission = await Notification.permission;
  if (permission === 'granted') {
    permissionStatus.textContent = '通知权限: ✅';
  } else if (permission === 'denied') {
    permissionStatus.textContent = '通知权限: ❌';
  } else {
    permissionStatus.textContent = '通知权限: ⚠️';
  }
  
  // 2. 获取并显示计数
  chrome.storage.local.get(['notificationCount'], (result) => {
    notificationCount.textContent = result.notificationCount || 0;
  });
  
  // 3. 打开 AI Studio 按钮
  document.getElementById('openAIStudio').addEventListener('click', () => {
    chrome.tabs.create({ url: 'https://aistudio.google.com/apps' });
  });
  
  // 4. 测试通知按钮
  document.getElementById('testNotification').addEventListener('click', () => {
    // 发送消息给 background 播放声音和显示通知
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/logo.png', // 使用新 Logo
      title: '测试提醒',
      message: '任务完成后，你会听到这个声音并看到这条消息。',
      priority: 2,
      requireInteraction: false
    });

    // 尝试播放声音（通过 content script 或 background）
    // 由于 popup 关闭声音会停止，最好让 background 处理，或者这里简单演示
    const audioUrl = chrome.runtime.getURL('notification.mp3');
    const audio = new Audio(audioUrl);
    audio.volume = 0.7;
    audio.play().catch(e => console.error(e));
    
    // 更新计数演示
    chrome.storage.local.get(['notificationCount'], (result) => {
      const count = (result.notificationCount || 0) + 1;
      chrome.storage.local.set({ notificationCount: count });
      notificationCount.textContent = count;
    });
  });
  
  // 5. 检查当前标签页状态
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const currentTab = tabs[0];
    const isAIStudio = currentTab?.url?.includes('aistudio.google.com');
    
    if (isAIStudio) {
      statusText.textContent = '正在监控';
      statusBadge.classList.add('active');
      statusDot.style.backgroundColor = 'var(--success-color)';
    } else {
      statusText.textContent = '未检测到页面';
      statusBadge.classList.remove('active');
      statusDot.style.backgroundColor = 'var(--secondary-text)';
    }
  });
});
