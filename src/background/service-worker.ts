const MENU_ID = "plainpage-simplify-selection";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_ID,
    title: "Simplify selection with PlainPage",
    contexts: ["selection"],
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== MENU_ID || !tab?.id) return;

  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"],
    });
    await chrome.tabs.sendMessage(tab.id, {
      type: "SIMPLIFY_SELECTION",
      text: info.selectionText ?? "",
    });
  } catch {
    // Restricted browser pages (chrome://, Web Store) cannot be scripted.
  }
});
