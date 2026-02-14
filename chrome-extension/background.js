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

  let response = null;
  let contentScriptReachable = false;

  try {
    response = await chrome.tabs.sendMessage(tab.id, {
      type: "EXTRACT_POST",
    });
    contentScriptReachable = true;
  } catch (err) {
    // "Could not establish connection" = no content script listening
    console.warn("Content script not reachable, will use inline fallback:", err.message);
  }

  // Fallback: run extraction inline (avoids duplicate content.js listeners)
  if (!contentScriptReachable) {
    try {
      const [result] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          // Find a visible post by locating visible feed-commentary elements
          // then walking up to find the container with both commentary and actor
          let postElement = null;

          const commentaries = document.querySelectorAll('[data-view-name="feed-commentary"]');
          for (const commentary of commentaries) {
            const rect = commentary.getBoundingClientRect();
            if (rect.top >= 0 && rect.top < window.innerHeight) {
              let el = commentary;
              while (el && el !== document.body) {
                if (el.querySelector('[data-view-name="feed-actor-image"]')) {
                  postElement = el;
                  break;
                }
                el = el.parentElement;
              }
              if (postElement) break;
            }
          }

          if (!postElement) {
            return { success: false, error: "Could not find a LinkedIn post. Try right-clicking directly on a post." };
          }

          // Extract author from actor info link (sibling of actor image link)
          let authorName = "Unknown Author";
          const actorImage = postElement.querySelector('[data-view-name="feed-actor-image"]');
          if (actorImage) {
            const actorInfo = actorImage.nextElementSibling;
            if (actorInfo?.tagName === "A") {
              const firstP = actorInfo.querySelector("p");
              if (firstP) {
                const cleaned = firstP.textContent.trim().replace(/\s*[·•]\s*(1st|2nd|3rd|Follower).*$/i, "").trim();
                if (cleaned) authorName = cleaned;
              }
            }
          }

          // Extract text, preserving <br> as newlines
          function getTextWithBreaks(el) {
            const clone = el.cloneNode(true);
            for (const br of clone.querySelectorAll("br")) {
              br.replaceWith("\n");
            }
            return clone.textContent.trim();
          }

          let postText = "";
          const commentary2 = postElement.querySelector('[data-view-name="feed-commentary"]');
          if (commentary2) {
            postText = getTextWithBreaks(commentary2);
          }
          if (!postText) {
            const expandable = postElement.querySelector('[data-testid="expandable-text-box"]');
            if (expandable) postText = getTextWithBreaks(expandable);
          }

          // Extract post URL from tracking data or fallback
          let linkedinUrl = window.location.href;
          const tracked = postElement.querySelectorAll("[data-view-tracking-scope]");
          for (const el of tracked) {
            try {
              const scope = JSON.parse(el.getAttribute("data-view-tracking-scope"));
              for (const item of scope) {
                const data = item?.breadcrumb?.content?.data;
                if (data && Array.isArray(data)) {
                  const str = String.fromCharCode(...data);
                  const match = str.match(/urn:li:activity:(\d+)/);
                  if (match) {
                    linkedinUrl = "https://www.linkedin.com/feed/update/" + match[0];
                    break;
                  }
                }
              }
            } catch (e) {}
            if (linkedinUrl !== window.location.href) break;
          }

          return {
            success: true,
            data: {
              linkedin_url: linkedinUrl,
              author_name: authorName,
              post_text: postText,
              links: [],
            },
          };
        },
      });
      response = result.result;
    } catch (injectionErr) {
      console.error("Fallback injection failed:", injectionErr);
      await storeError(`Injection failed: ${injectionErr.message}`);
      return;
    }
  }

  if (response?.success) {
    await chrome.storage.local.set({
      pendingPost: response.data,
      pendingTimestamp: Date.now(),
    });
    // Clear any previous error
    await chrome.storage.local.remove(["pendingError"]);
    chrome.action.setBadgeText({ text: "1" });
    chrome.action.setBadgeBackgroundColor({ color: "#d4a853" });
  } else {
    const errorMsg = response?.error || "Unknown extraction error";
    console.error("Failed to extract post:", errorMsg);
    await storeError(errorMsg);
  }
});

async function storeError(errorMsg) {
  await chrome.storage.local.set({
    pendingError: errorMsg,
    pendingTimestamp: Date.now(),
  });
  chrome.action.setBadgeText({ text: "!" });
  chrome.action.setBadgeBackgroundColor({ color: "#e74c3c" });
}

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
