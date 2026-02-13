// Register context menu on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "save-to-linkstash",
    title: "Save to LinkStash",
    contexts: ["all"],
    documentUrlPatterns: ["https://www.linkedin.com/*"],
  });
});

// Handle context menu click
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== "save-to-linkstash" || !tab?.id) return;

  try {
    // Send message to content script to extract post data
    const response = await chrome.tabs.sendMessage(tab.id, {
      type: "EXTRACT_POST",
    });

    if (response?.success) {
      // Store the extracted data temporarily for the popup
      await chrome.storage.local.set({
        pendingPost: response.data,
        pendingTimestamp: Date.now(),
      });

      // Open the popup by triggering the action
      // Since we can't programmatically open popup, we'll use a notification approach
      // Store data and let user click the extension icon
      chrome.action.setBadgeText({ text: "1" });
      chrome.action.setBadgeBackgroundColor({ color: "#d4a853" });
    } else {
      console.error("Failed to extract post:", response?.error);
    }
  } catch (err) {
    console.error("Error communicating with content script:", err);
  }
});

// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "SAVE_POST") {
    savePost(message.data).then(sendResponse);
    return true; // Keep channel open for async response
  }

  if (message.type === "CLEAR_BADGE") {
    chrome.action.setBadgeText({ text: "" });
    sendResponse({ success: true });
  }
});

async function savePost(postData) {
  try {
    const { apiUrl, apiKey } = await chrome.storage.sync.get([
      "apiUrl",
      "apiKey",
    ]);

    if (!apiUrl) {
      return {
        success: false,
        error: "API URL not configured. Go to extension options.",
      };
    }

    const response = await fetch(`${apiUrl}/api/posts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey || "",
      },
      body: JSON.stringify(postData),
    });

    const data = await response.json();

    if (response.ok) {
      return { success: true, data };
    } else {
      return { success: false, error: data.error || "Failed to save" };
    }
  } catch (err) {
    return { success: false, error: err.message };
  }
}
