// Track the last right-clicked element for accurate post detection
let lastRightClickedElement = null;

document.addEventListener("contextmenu", (e) => {
  lastRightClickedElement = e.target;
});

// Listen for messages from background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "EXTRACT_POST") {
    try {
      const data = extractPostData();
      sendResponse({ success: true, data });
    } catch (err) {
      sendResponse({ success: false, error: err.message });
    }
  }
  return true;
});

// Find the post container by walking up from an element until we find
// an ancestor that contains both feed-commentary and feed-actor-image
function findPostContainer(startEl) {
  let el = startEl;
  while (el && el !== document.body) {
    if (
      el.querySelector &&
      el.querySelector('[data-view-name="feed-commentary"]') &&
      el.querySelector('[data-view-name="feed-actor-image"]')
    ) {
      return el;
    }
    el = el.parentElement;
  }
  return null;
}

// Legacy selectors for older LinkedIn DOM versions
const legacyPostSelectors = [
  ".feed-shared-update-v2",
  "[data-urn*='activity']",
  ".occludable-update",
  ".feed-shared-update",
  "[data-id*='urn:li:activity']",
];

function findPostLegacy(startEl) {
  for (const selector of legacyPostSelectors) {
    const closest = startEl.closest(selector);
    if (closest) return closest;
  }
  return null;
}

function extractPostData() {
  let postElement = null;

  // First priority: use the actual right-clicked element
  if (lastRightClickedElement) {
    postElement = findPostContainer(lastRightClickedElement);
    if (!postElement) {
      postElement = findPostLegacy(lastRightClickedElement);
    }
  }

  // Second priority: check :hover elements
  if (!postElement) {
    const hoveredElements = document.querySelectorAll(":hover");
    for (const el of hoveredElements) {
      postElement = findPostContainer(el);
      if (!postElement) postElement = findPostLegacy(el);
      if (postElement) break;
    }
  }

  // Fallback: find the first visible post by looking for visible commentary elements
  if (!postElement) {
    const commentaries = document.querySelectorAll('[data-view-name="feed-commentary"]');
    for (const commentary of commentaries) {
      const rect = commentary.getBoundingClientRect();
      if (rect.top >= 0 && rect.top < window.innerHeight) {
        postElement = findPostContainer(commentary);
        if (postElement) break;
      }
    }
  }

  // Legacy fallback for older DOM
  if (!postElement) {
    for (const selector of legacyPostSelectors) {
      const posts = document.querySelectorAll(selector);
      for (const post of posts) {
        const rect = post.getBoundingClientRect();
        if (rect.top >= 0 && rect.top < window.innerHeight) {
          postElement = post;
          break;
        }
      }
      if (postElement) break;
    }
  }

  if (!postElement) {
    throw new Error("Could not find a LinkedIn post. Try right-clicking directly on a post.");
  }

  return {
    linkedin_url: extractPostUrl(postElement),
    author_name: extractAuthorName(postElement),
    post_text: extractPostText(postElement),
    links: extractLinks(postElement),
  };
}

function extractAuthorName(postElement) {
  // New DOM: find the actor image link, then its sibling link contains author info
  const actorImage = postElement.querySelector('[data-view-name="feed-actor-image"]');
  if (actorImage) {
    // The next sibling <a> after the actor image link contains the author details
    const actorInfo = actorImage.nextElementSibling;
    if (actorInfo?.tagName === "A") {
      const firstP = actorInfo.querySelector("p");
      if (firstP) {
        // Get direct text, excluding nested connection degree spans
        let name = "";
        for (const node of firstP.childNodes) {
          if (node.nodeType === Node.TEXT_NODE) {
            name += node.textContent;
          } else if (node.tagName === "SPAN" && !node.textContent.includes("1st") && !node.textContent.includes("2nd") && !node.textContent.includes("3rd")) {
            // Skip connection degree indicators but keep other spans
          }
        }
        name = name.trim();
        if (name) return name;

        // Fallback: just use full text and clean up
        const fullText = firstP.textContent.trim();
        const cleaned = fullText.replace(/\s*[·•]\s*(1st|2nd|3rd|Follower).*$/i, "").trim();
        if (cleaned) return cleaned;
      }
    }
  }

  // Legacy selectors
  const legacySelectors = [
    ".feed-shared-actor__name .visually-hidden",
    ".feed-shared-actor__name",
    ".update-components-actor__name .visually-hidden",
    ".update-components-actor__name",
    'span[dir="ltr"] > span[aria-hidden="true"]',
    ".update-components-actor__title .visually-hidden",
    ".update-components-actor__title",
  ];
  for (const selector of legacySelectors) {
    const el = postElement.querySelector(selector);
    if (el?.textContent?.trim()) {
      return el.textContent.trim();
    }
  }

  return "Unknown Author";
}

// Convert an element's innerHTML to text, preserving <br> as newlines
function getTextWithBreaks(el) {
  const clone = el.cloneNode(true);
  // Replace <br> with newline markers before extracting text
  for (const br of clone.querySelectorAll("br")) {
    br.replaceWith("\n");
  }
  return clone.textContent.trim();
}

function extractPostText(postElement) {
  // New DOM: use data-view-name="feed-commentary" or data-testid="expandable-text-box"
  const commentary = postElement.querySelector('[data-view-name="feed-commentary"]');
  if (commentary) {
    const text = getTextWithBreaks(commentary);
    if (text) return text;
  }

  const expandable = postElement.querySelector('[data-testid="expandable-text-box"]');
  if (expandable) {
    const text = getTextWithBreaks(expandable);
    if (text) return text;
  }

  // Legacy selectors
  const legacySelectors = [
    ".feed-shared-update-v2__description .break-words",
    ".feed-shared-text",
    ".update-components-text",
    ".feed-shared-update-v2__commentary .break-words",
    ".feed-shared-inline-show-more-text",
    ".update-components-text__text-view",
  ];
  for (const selector of legacySelectors) {
    const el = postElement.querySelector(selector);
    if (el) {
      const text = getTextWithBreaks(el);
      if (text) return text;
    }
  }

  return "";
}

function extractLinks(postElement) {
  const links = [];
  const anchors = postElement.querySelectorAll("a[href]");

  for (const anchor of anchors) {
    const href = anchor.href;
    if (
      href &&
      !href.includes("linkedin.com/feed") &&
      !href.includes("linkedin.com/in/") &&
      !href.includes("linkedin.com/company/") &&
      !href.includes("#") &&
      !href.startsWith("javascript:")
    ) {
      links.push(href);
    }
  }

  return [...new Set(links)];
}

function extractPostUrl(postElement) {
  // Try direct link selectors first
  const linkSelectors = [
    'a[href*="/feed/update/"]',
    'a[href*="activity-"]',
    'a[href*="ugcPost"]',
  ];
  for (const selector of linkSelectors) {
    const el = postElement.querySelector(selector);
    if (el?.href) {
      return el.href.split("?")[0];
    }
  }

  // Legacy data attributes
  const urn =
    postElement.getAttribute("data-urn") ||
    postElement.getAttribute("data-id");
  if (urn) {
    return `https://www.linkedin.com/feed/update/${urn}`;
  }

  // Try to extract activity URN from tracking data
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
            return `https://www.linkedin.com/feed/update/${match[0]}`;
          }
        }
      }
    } catch (e) {
      // Ignore parse errors
    }
  }

  return window.location.href;
}
