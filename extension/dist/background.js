chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === "ASG_GET_STATUS") {
        void getStatus().then(sendResponse);
        return true;
    }
    if (message.type === "ASG_REFRESH_POLICY") {
        void refreshPolicy().then(sendResponse);
        return true;
    }
    if (message.type === "ASG_LOG_EVENT") {
        void logEvent(message.payload).then(sendResponse);
        return true;
    }
    return false;
});
async function getStatus() {
    const settings = await chrome.storage.local.get(null);
    return {
        connected: Boolean(settings.baseUrl && settings.token),
        baseUrl: settings.baseUrl,
        policyFetchedAt: settings.policyFetchedAt,
    };
}
async function refreshPolicy() {
    const settings = await chrome.storage.local.get(null);
    if (!settings.baseUrl || !settings.token) {
        return { ok: false, error: "Extension is not connected." };
    }
    const response = await fetch(`${settings.baseUrl.replace(/\/$/, "")}/api/extension/policy`, {
        headers: {
            authorization: `Bearer ${settings.token}`,
        },
    });
    if (!response.ok) {
        return { ok: false, error: `Policy request failed with ${response.status}.` };
    }
    const policy = await response.json();
    const policyFetchedAt = new Date().toISOString();
    await chrome.storage.local.set({ policy, policyFetchedAt });
    return { ok: true, policyFetchedAt };
}
async function logEvent(payload) {
    const settings = await chrome.storage.local.get(null);
    if (!settings.baseUrl || !settings.token) {
        return { ok: false, error: "Extension is not connected." };
    }
    const response = await fetch(`${settings.baseUrl.replace(/\/$/, "")}/api/extension/events`, {
        method: "POST",
        headers: {
            authorization: `Bearer ${settings.token}`,
            "content-type": "application/json",
        },
        body: JSON.stringify(payload),
    });
    if (!response.ok) {
        return { ok: false, error: `Event logging failed with ${response.status}.` };
    }
    return { ok: true };
}
export {};
