type RuntimeResponse = {
  connected?: boolean;
  baseUrl?: string;
  policyFetchedAt?: string;
  ok?: boolean;
  error?: string;
};

declare const chrome: {
  runtime: {
    sendMessage(message: Record<string, unknown>, callback?: (response?: RuntimeResponse) => void): void;
  };
};

const statusElement = document.querySelector<HTMLParagraphElement>("#status");
const refreshButton = document.querySelector<HTMLButtonElement>("#refreshPolicy");

chrome.runtime.sendMessage({ type: "ASG_GET_STATUS" }, (response) => {
  renderStatus(response);
});

refreshButton?.addEventListener("click", () => {
  if (statusElement) {
    statusElement.textContent = "Refreshing policy...";
  }

  chrome.runtime.sendMessage({ type: "ASG_REFRESH_POLICY" }, (response) => {
    if (!response?.ok) {
      if (statusElement) {
        statusElement.textContent = response?.error ?? "Unable to refresh policy.";
      }
      return;
    }

    chrome.runtime.sendMessage({ type: "ASG_GET_STATUS" }, renderStatus);
  });
});

function renderStatus(response?: RuntimeResponse) {
  if (!statusElement) {
    return;
  }

  if (!response?.connected) {
    statusElement.textContent = "Not connected. Open Settings to add your MFA-issued extension token.";
    return;
  }

  const fetched = response.policyFetchedAt
    ? new Date(response.policyFetchedAt).toLocaleString()
    : "not yet fetched";
  statusElement.textContent = `Connected to ${response.baseUrl}. Policy last refreshed: ${fetched}.`;
}

export {};
