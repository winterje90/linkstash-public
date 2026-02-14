// Register context menus on install
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "save-to-linkstash",
    title: "Save to LinkStash",
    contexts: ["all"],
    documentUrlPatterns: ["https://www.linkedin.com/*"],
  });

  chrome.contextMenus.create({
    id: "save-person-to-linkstash",
    title: "Save Person to LinkStash",
    contexts: ["all"],
    documentUrlPatterns: ["https://www.linkedin.com/in/*"],
  });
});

// Handle context menu click
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab?.id) return;

  if (info.menuItemId === "save-person-to-linkstash") {
    await handleSavePerson(tab);
  } else if (info.menuItemId === "save-to-linkstash") {
    await handleSavePost(info, tab);
  }
});

// ── Save Person Flow ──

async function handleSavePerson(tab) {
  try {
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractProfileData,
    });

    const response = result.result;

    if (response?.success) {
      await chrome.storage.local.set({
        pendingContact: response.data,
        pendingTimestamp: Date.now(),
      });
      await chrome.storage.local.remove(["pendingPost", "pendingError"]);
      chrome.action.setBadgeText({ text: "1" });
      chrome.action.setBadgeBackgroundColor({ color: "#d4a853" });
    } else {
      const errorMsg = response?.error || "Failed to extract profile data";
      console.error("Profile extraction failed:", errorMsg);
      await storeError(errorMsg);
    }
  } catch (err) {
    console.error("Profile extraction injection failed:", err);
    await storeError(`Injection failed: ${err.message}`);
  }
}

function extractProfileData() {
  try {
    const url = window.location.href.split("?")[0]; // Clean profile URL

    // Name - from the main profile heading
    let name = "";
    const nameEl =
      document.querySelector("h1.text-heading-xlarge") ||
      document.querySelector('[data-testid="profile-name"]') ||
      document.querySelector(".pv-top-card h1") ||
      document.querySelector("h1");
    if (nameEl) {
      name = nameEl.textContent.trim();
    }

    if (!name) {
      return { success: false, error: "Could not find person's name. Make sure you're on a LinkedIn profile page." };
    }

    // Headline
    let headline = "";
    const headlineEl =
      document.querySelector(".text-body-medium.break-words") ||
      document.querySelector('[data-testid="profile-headline"]') ||
      document.querySelector(".pv-top-card .text-body-medium");
    if (headlineEl) {
      headline = headlineEl.textContent.trim();
    }

    // Profile photo
    let profilePhotoUrl = "";
    const photoEl =
      document.querySelector(".pv-top-card-profile-picture__image--show") ||
      document.querySelector('img.pv-top-card-profile-picture__image') ||
      document.querySelector('.pv-top-card__photo img') ||
      document.querySelector('[data-testid="profile-photo"] img');
    if (photoEl) {
      profilePhotoUrl = photoEl.src || "";
    }

    // Location
    let location = "";
    const locationEl =
      document.querySelector(".text-body-small.inline.t-black--light.break-words") ||
      document.querySelector('[data-testid="profile-location"]') ||
      document.querySelector(".pv-top-card--list-bullet .text-body-small");
    if (locationEl) {
      location = locationEl.textContent.trim();
    }

    // About section
    let about = "";
    const aboutSection =
      document.querySelector("#about ~ .display-flex .pv-shared-text-with-see-more span.visually-hidden") ||
      document.querySelector('[data-testid="about-section"] span') ||
      document.querySelector("#about + div + div .inline-show-more-text span[aria-hidden='true']");
    if (aboutSection) {
      about = aboutSection.textContent.trim();
    }
    // Fallback: try the about section container
    if (!about) {
      const aboutContainer = document.getElementById("about");
      if (aboutContainer) {
        const parent = aboutContainer.closest("section");
        if (parent) {
          const textSpan = parent.querySelector("span.visually-hidden") ||
            parent.querySelector("span[aria-hidden='true']") ||
            parent.querySelector(".inline-show-more-text span");
          if (textSpan) {
            about = textSpan.textContent.trim();
          }
        }
      }
    }

    // Experience / Work History
    const workHistory = [];
    let currentCompany = "";
    let currentRole = "";

    // Find experience section
    const expSection = document.getElementById("experience");
    if (expSection) {
      const section = expSection.closest("section");
      if (section) {
        // Each experience entry is an li.artdeco-list__item inside the section's ul
        const items = section.querySelectorAll("ul > li.artdeco-list__item");

        for (const item of items) {
          // Check if this is a grouped entry (multiple roles at same company)
          // Grouped entries have nested li.artdeco-list__item inside them
          const nestedItems = item.querySelectorAll("li.artdeco-list__item");

          if (nestedItems.length > 0) {
            // Grouped: company name is in the top-level hoverable-link-text
            const companyEl = item.querySelector(":scope > div .hoverable-link-text.t-bold span[aria-hidden='true']");
            const companyName = companyEl ? companyEl.textContent.trim() : "";

            for (const sub of nestedItems) {
              const roleEl = sub.querySelector(".hoverable-link-text.t-bold span[aria-hidden='true']");
              const roleTitle = roleEl ? roleEl.textContent.trim() : "";
              const dateEl = sub.querySelector(".pvs-entity__caption-wrapper[aria-hidden='true']") ||
                sub.querySelector("span.t-14.t-normal.t-black--light span[aria-hidden='true']");
              const dateRange = dateEl ? dateEl.textContent.trim() : "";

              if (roleTitle) {
                workHistory.push({
                  company_name: companyName,
                  role_title: roleTitle,
                  date_range: dateRange,
                  order: workHistory.length,
                });

                if (workHistory.length === 1) {
                  currentCompany = companyName;
                  currentRole = roleTitle;
                }
              }
            }
          } else {
            // Single role entry
            // Role title: inside .hoverable-link-text.t-bold span[aria-hidden='true']
            const roleEl = item.querySelector(".hoverable-link-text.t-bold span[aria-hidden='true']");
            const roleTitle = roleEl ? roleEl.textContent.trim() : "";

            // Company name: in span.t-14.t-normal (not .t-black--light) > span[aria-hidden='true']
            // This is the first span.t-14.t-normal that is NOT inside the company logo link
            let companyName = "";
            const companySpans = item.querySelectorAll("span.t-14.t-normal:not(.t-black--light) > span[aria-hidden='true']");
            for (const s of companySpans) {
              const text = s.textContent.trim();
              // Skip if it matches the role title (the role appears in bold, company doesn't)
              if (text && text !== roleTitle) {
                companyName = text;
                break;
              }
            }

            // Date range: in .pvs-entity__caption-wrapper or first .t-black--light span
            const dateEl = item.querySelector(".pvs-entity__caption-wrapper[aria-hidden='true']") ||
              item.querySelector("span.t-14.t-normal.t-black--light span[aria-hidden='true']");
            const dateRange = dateEl ? dateEl.textContent.trim() : "";

            if (roleTitle) {
              workHistory.push({
                company_name: companyName,
                role_title: roleTitle,
                date_range: dateRange,
                order: workHistory.length,
              });

              if (workHistory.length === 1) {
                currentCompany = companyName;
                currentRole = roleTitle;
              }
            }
          }
        }
      }
    }

    return {
      success: true,
      data: {
        linkedin_url: url,
        name,
        headline,
        profile_photo_url: profilePhotoUrl,
        company: currentCompany,
        role: currentRole,
        location,
        about,
        work_history: workHistory,
      },
    };
  } catch (err) {
    return { success: false, error: `Extraction error: ${err.message}` };
  }
}

// ── Save Post Flow (existing) ──

async function handleSavePost(info, tab) {
  let response = null;
  let contentScriptReachable = false;

  try {
    response = await chrome.tabs.sendMessage(tab.id, {
      type: "EXTRACT_POST",
    });
    contentScriptReachable = true;
  } catch (err) {
    console.warn("Content script not reachable, will use inline fallback:", err.message);
  }

  // Fallback: run extraction inline
  if (!contentScriptReachable) {
    try {
      const [result] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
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
    await chrome.storage.local.remove(["pendingContact", "pendingError"]);
    chrome.action.setBadgeText({ text: "1" });
    chrome.action.setBadgeBackgroundColor({ color: "#d4a853" });
  } else {
    const errorMsg = response?.error || "Unknown extraction error";
    console.error("Failed to extract post:", errorMsg);
    await storeError(errorMsg);
  }
}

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
    return true;
  }

  if (message.type === "SAVE_CONTACT") {
    saveContact(message.data).then(sendResponse);
    return true;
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

async function saveContact(contactData) {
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

    const response = await fetch(`${apiUrl}/api/contacts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey || "",
      },
      body: JSON.stringify(contactData),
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
