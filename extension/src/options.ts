type ExtensionSettings = {
  baseUrl?: string;
  token?: string;
  policy?: { activePolicies?: Array<{ id: string }> };
};

declare const chrome: {
  storage: {
    local: {
      get(keys?: string[] | Record<string, unknown> | null): Promise<ExtensionSettings>;
      set(items: ExtensionSettings): Promise<void>;
      remove(keys: string[]): Promise<void>;
    };
  };
  runtime: {
    sendMessage(message: Record<string, unknown>, callback?: (response?: { ok?: boolean; error?: string }) => void): void;
  };
};

const baseUrlInput = document.querySelector<HTMLInputElement>("#baseUrl");
const tokenInput = document.querySelector<HTMLInputElement>("#token");
const saveButton = document.querySelector<HTMLButtonElement>("#save");
const clearButton = document.querySelector<HTMLButtonElement>("#clear");
const messageElement = document.querySelector<HTMLParagraphElement>("#message");
const policyLink = document.querySelector<HTMLAnchorElement>("#policyLink");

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

function showMessage(message: string) {
  if (messageElement) {
    messageElement.textContent = message;
  }
}

export {};
