// AI Studio 任务完成通知 - 后台服务
console.log('🚀 AI Studio Notifier 后台服务已启动');

// 监听来自 content script 的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'TASK_COMPLETED') {
    showNotification(message.data);
    sendResponse({ success: true });
  }
  return true;
});

// 显示通知
function showNotification(data) {
  const notificationId = `aistudio-${Date.now()}`;
  
  chrome.notifications.create(notificationId, {
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: '🎉 AI Studio 任务完成！',
    message: data.message || '你的任务已完成，快去看看结果吧！',
    priority: 2,
    requireInteraction: true  // 保持通知直到用户操作
  });

  // 点击通知时跳转到对应标签页
  chrome.notifications.onClicked.addListener((clickedId) => {
    if (clickedId === notificationId && sender?.tab?.id) {
      chrome.tabs.update(sender.tab.id, { active: true });
      chrome.windows.update(sender.tab.windowId, { focused: true });
    }
  });
}

// 安装时的欢迎提示
chrome.runtime.onInstalled.addListener(() => {
  console.log('✅ AI Studio Notifier 已安装');
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: 'AI Studio Notifier 已安装',
    message: '打开 aistudio.google.com 后，任务完成会自动通知你！',
    priority: 1
  });
});




