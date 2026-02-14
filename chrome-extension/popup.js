document.addEventListener("DOMContentLoaded", async () => {
  const contentEl = document.getElementById("content");

  // Check for pending data and errors
  const { pendingPost, pendingContact, pendingError, pendingTimestamp } =
    await chrome.storage.local.get([
      "pendingPost",
      "pendingContact",
      "pendingError",
      "pendingTimestamp",
    ]);

  // Only show if data is recent (within 5 minutes)
  const isRecent =
    pendingTimestamp && Date.now() - pendingTimestamp < 5 * 60 * 1000;

  // Show error state if extraction failed
  if (pendingError && isRecent) {
    document.getElementById("empty-state").style.display = "none";
    document.getElementById("error-state").style.display = "block";
    document.getElementById("error-message").textContent = pendingError;
    await chrome.storage.local.remove(["pendingError"]);
    chrome.runtime.sendMessage({ type: "CLEAR_BADGE" });
    return;
  }

  // Handle pending contact
  if (pendingContact && isRecent) {
    chrome.runtime.sendMessage({ type: "CLEAR_BADGE" });
    document.getElementById("empty-state").style.display = "none";
    showContactPreview(contentEl, pendingContact);
    return;
  }

  // Handle pending post
  if (pendingPost && isRecent) {
    chrome.runtime.sendMessage({ type: "CLEAR_BADGE" });
    document.getElementById("empty-state").style.display = "none";
    showPostPreview(contentEl, pendingPost);
    return;
  }

  // Otherwise show empty state (already in HTML)
});

function showPostPreview(contentEl, pendingPost) {
  contentEl.innerHTML += `
    <div class="preview">
      <span class="type-badge post">Post</span>
      <div class="author">${escapeHtml(pendingPost.author_name || "Unknown Author")}</div>
      <div class="text">${escapeHtml(pendingPost.post_text?.slice(0, 200) || "")}</div>
    </div>
    <div class="field">
      <label>Notes (optional)</label>
      <textarea id="notes" rows="3" placeholder="Add your personal notes..."></textarea>
    </div>
    <button class="btn btn-primary" id="save-btn">Save to LinkStash</button>
    <div id="status-container"></div>
  `;

  const saveBtn = document.getElementById("save-btn");
  const notesInput = document.getElementById("notes");
  const statusContainer = document.getElementById("status-container");

  saveBtn.addEventListener("click", async () => {
    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";

    const postData = {
      ...pendingPost,
      notes: notesInput.value.trim(),
    };

    const result = await new Promise((resolve) => {
      chrome.runtime.sendMessage(
        { type: "SAVE_POST", data: postData },
        resolve
      );
    });

    if (result?.success) {
      statusContainer.innerHTML =
        '<div class="status success">Saved successfully!</div>';
      await chrome.storage.local.remove(["pendingPost", "pendingTimestamp"]);
      setTimeout(() => window.close(), 1500);
    } else {
      statusContainer.innerHTML = `<div class="status error">${escapeHtml(result?.error || "Failed to save")}</div>`;
      saveBtn.disabled = false;
      saveBtn.textContent = "Save to LinkStash";
    }
  });
}

function showContactPreview(contentEl, pendingContact) {
  const initials = pendingContact.name
    ? pendingContact.name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "?";

  const photoHtml = pendingContact.profile_photo_url
    ? `<img class="person-photo" src="${escapeHtml(pendingContact.profile_photo_url)}" alt="" />`
    : `<div class="person-photo-placeholder">${escapeHtml(initials)}</div>`;

  contentEl.innerHTML += `
    <div class="preview">
      <span class="type-badge person">Person</span>
      <div class="person-info">
        ${photoHtml}
        <div class="person-details">
          <div class="person-name">${escapeHtml(pendingContact.name || "Unknown")}</div>
          <div class="person-headline">${escapeHtml(pendingContact.headline || "")}</div>
        </div>
      </div>
      <div class="text">${escapeHtml(pendingContact.company ? `${pendingContact.role} at ${pendingContact.company}` : pendingContact.role || "")}</div>
    </div>
    <div class="field">
      <label>Notes (optional)</label>
      <textarea id="notes" rows="3" placeholder="Why is this person interesting? What did you discuss?"></textarea>
    </div>
    <button class="btn btn-primary" id="save-btn">Save Person to LinkStash</button>
    <div id="status-container"></div>
  `;

  const saveBtn = document.getElementById("save-btn");
  const notesInput = document.getElementById("notes");
  const statusContainer = document.getElementById("status-container");

  saveBtn.addEventListener("click", async () => {
    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";

    const contactData = {
      ...pendingContact,
      notes: notesInput.value.trim(),
    };

    const result = await new Promise((resolve) => {
      chrome.runtime.sendMessage(
        { type: "SAVE_CONTACT", data: contactData },
        resolve
      );
    });

    if (result?.success) {
      statusContainer.innerHTML =
        '<div class="status success">Person saved!</div>';
      await chrome.storage.local.remove([
        "pendingContact",
        "pendingTimestamp",
      ]);
      setTimeout(() => window.close(), 1500);
    } else {
      statusContainer.innerHTML = `<div class="status error">${escapeHtml(result?.error || "Failed to save")}</div>`;
      saveBtn.disabled = false;
      saveBtn.textContent = "Save Person to LinkStash";
    }
  });
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
