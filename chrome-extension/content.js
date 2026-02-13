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

function extractPostData() {
  // Try to find the focused/right-clicked post element
  // LinkedIn uses various container classes for posts
  const postSelectors = [
    ".feed-shared-update-v2",
    "[data-urn*='activity']",
    ".occludable-update",
    ".feed-shared-update",
  ];

  let postElement = null;

  // Try to find the post closest to the right-click target
  // We use the last hovered element as a heuristic
  const hoveredElements = document.querySelectorAll(":hover");
  for (const el of hoveredElements) {
    for (const selector of postSelectors) {
      const closest = el.closest(selector);
      if (closest) {
        postElement = closest;
        break;
      }
    }
    if (postElement) break;
  }

  // Fallback: find the first visible post in the feed
  if (!postElement) {
    for (const selector of postSelectors) {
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

  // Extract author name
  const authorName = extractAuthorName(postElement);

  // Extract post text
  const postText = extractPostText(postElement);

  // Extract links
  const links = extractLinks(postElement);

  // Extract post URL
  const linkedinUrl = extractPostUrl(postElement);

  return {
    linkedin_url: linkedinUrl,
    author_name: authorName,
    post_text: postText,
    links: links,
  };
}

function extractAuthorName(postElement) {
  const selectors = [
    ".feed-shared-actor__name .visually-hidden",
    ".feed-shared-actor__name",
    ".update-components-actor__name .visually-hidden",
    ".update-components-actor__name",
    'span[dir="ltr"] > span[aria-hidden="true"]',
  ];

  for (const selector of selectors) {
    const el = postElement.querySelector(selector);
    if (el?.textContent?.trim()) {
      return el.textContent.trim();
    }
  }

  return "Unknown Author";
}

function extractPostText(postElement) {
  const selectors = [
    ".feed-shared-update-v2__description .break-words",
    ".feed-shared-text",
    ".update-components-text",
    '[data-test-id="main-feed-activity-content__commentary"]',
    ".feed-shared-update-v2__commentary .break-words",
  ];

  for (const selector of selectors) {
    const el = postElement.querySelector(selector);
    if (el?.textContent?.trim()) {
      return el.textContent.trim();
    }
  }

  // Broader fallback: look for any substantial text block
  const textBlocks = postElement.querySelectorAll(".break-words, .white-space-pre-wrap");
  for (const block of textBlocks) {
    const text = block.textContent?.trim();
    if (text && text.length > 50) {
      return text;
    }
  }

  return "";
}

function extractLinks(postElement) {
  const links = [];
  const anchors = postElement.querySelectorAll("a[href]");

  for (const anchor of anchors) {
    const href = anchor.href;
    // Skip LinkedIn internal navigation links
    if (
      href &&
      !href.includes("linkedin.com/feed") &&
      !href.includes("linkedin.com/in/") &&
      !href.includes("#") &&
      !href.startsWith("javascript:")
    ) {
      links.push(href);
    }
  }

  return [...new Set(links)]; // Deduplicate
}

function extractPostUrl(postElement) {
  // Try to find the post's permalink
  const selectors = [
    'a[href*="/feed/update/"]',
    'a[href*="activity-"]',
    ".feed-shared-actor__sub-description a",
  ];

  for (const selector of selectors) {
    const el = postElement.querySelector(selector);
    if (el?.href) {
      return el.href.split("?")[0]; // Remove query params
    }
  }

  // Fallback: try data attributes
  const urn =
    postElement.getAttribute("data-urn") ||
    postElement.getAttribute("data-id");
  if (urn) {
    return `https://www.linkedin.com/feed/update/${urn}`;
  }

  // Last resort: use current page URL
  return window.location.href;
}
