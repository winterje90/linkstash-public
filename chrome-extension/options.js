document.addEventListener("DOMContentLoaded", async () => {
  const apiUrlInput = document.getElementById("api-url");
  const apiKeyInput = document.getElementById("api-key");
  const saveBtn = document.getElementById("save-btn");
  const statusEl = document.getElementById("status");

  // Load saved settings
  const { apiUrl, apiKey } = await chrome.storage.sync.get([
    "apiUrl",
    "apiKey",
  ]);
  if (apiUrl) apiUrlInput.value = apiUrl;
  if (apiKey) apiKeyInput.value = apiKey;

  saveBtn.addEventListener("click", async () => {
    const url = apiUrlInput.value.trim().replace(/\/+$/, ""); // Remove trailing slash

    await chrome.storage.sync.set({
      apiUrl: url,
      apiKey: apiKeyInput.value.trim(),
    });

    statusEl.classList.add("show");
    setTimeout(() => statusEl.classList.remove("show"), 2000);
  });
});
