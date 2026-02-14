document.addEventListener("DOMContentLoaded", async () => {
  const contentEl = document.getElementById("content");

  // Check for pending post data and errors
  const { pendingPost, pendingError, pendingTimestamp } = await chrome.storage.local.get([
    "pendingPost",
    "pendingError",
    "pendingTimestamp",
  ]);

  // Only show if data is recent (within 5 minutes)
  const isRecent = pendingTimestamp && Date.now() - pendingTimestamp < 5 * 60 * 1000;

  // Show error state if extraction failed
  if (pendingError && isRecent) {
    document.getElementById("empty-state").style.display = "none";
    document.getElementById("error-state").style.display = "block";
    document.getElementById("error-message").textContent = pendingError;
    // Clear error and badge after displaying
    await chrome.storage.local.remove(["pendingError"]);
    chrome.runtime.sendMessage({ type: "CLEAR_BADGE" });
    return;
  }

  if (!pendingPost || !isRecent) {
    return; // Show empty state (already in HTML)
  }

  // Clear badge only when we have a valid post to display
  chrome.runtime.sendMessage({ type: "CLEAR_BADGE" });

  // Hide empty state and show the save form
  document.getElementById("empty-state").style.display = "none";

  contentEl.innerHTML += `
    <div class="preview">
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
      chrome.runtime.sendMessage({ type: "SAVE_POST", data: postData }, resolve);
    });

    if (result?.success) {
      statusContainer.innerHTML = '<div class="status success">Saved successfully!</div>';
      // Clear pending data
      await chrome.storage.local.remove(["pendingPost", "pendingTimestamp"]);
      // Close popup after a moment
      setTimeout(() => window.close(), 1500);
    } else {
      statusContainer.innerHTML = `<div class="status error">${escapeHtml(result?.error || "Failed to save")}</div>`;
      saveBtn.disabled = false;
      saveBtn.textContent = "Save to LinkStash";
    }
  });
});

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
