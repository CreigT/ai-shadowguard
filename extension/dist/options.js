const baseUrlInput = document.querySelector("#baseUrl");
const tokenInput = document.querySelector("#token");
const saveButton = document.querySelector("#save");
const clearButton = document.querySelector("#clear");
const messageElement = document.querySelector("#message");
const policyLink = document.querySelector("#policyLink");
void loadSettings();
saveButton?.addEventListener("click", () => {
    void saveSettings();
});
clearButton?.addEventListener("click", () => {
    void chrome.storage.local.remove(["baseUrl", "token", "policy", "policyFetchedAt"]).then(() => {
        showMessage("Disconnected.");
        if (tokenInput) {
            tokenInput.value = "";
        }
    });
});
async function loadSettings() {
    const settings = await chrome.storage.local.get(null);
    if (baseUrlInput) {
        baseUrlInput.value = settings.baseUrl ?? "";
    }
    if (policyLink && settings.baseUrl) {
        policyLink.href = `${settings.baseUrl.replace(/\/$/, "")}/policies`;
    }
}
async function saveSettings() {
    const baseUrl = baseUrlInput?.value.trim().replace(/\/$/, "");
    const token = tokenInput?.value.trim();
    if (!baseUrl || !token) {
        showMessage("Enter both SaaS URL and extension token.");
        return;
    }
    await chrome.storage.local.set({ baseUrl, token });
    showMessage("Connection saved. Fetching policy...");
    chrome.runtime.sendMessage({ type: "ASG_REFRESH_POLICY" }, (response) => {
        if (!response?.ok) {
            showMessage(response?.error ?? "Saved, but policy fetch failed.");
            return;
        }
        if (policyLink) {
            policyLink.href = `${baseUrl}/policies`;
        }
        showMessage("Connected and policy synced.");
    });
}
function showMessage(message) {
    if (messageElement) {
        messageElement.textContent = message;
    }
}
export {};
