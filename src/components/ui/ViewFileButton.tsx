"use client";

import { useState } from "react";

// Opens a private file through a link that expires. The tab is opened on the
// click itself, because phones block tabs opened after a wait.
export default function ViewFileButton({ getUrl, label = "View" }: { getUrl: () => Promise<string>; label?: string }) {
  const [loading, setLoading] = useState(false);

  async function handleView() {
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;
    setLoading(true);
    try {
      const url = await getUrl();
      if (tab) tab.location.href = url;
      else window.location.href = url;
    } catch {
      tab?.close();
      alert("Could not open the file.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button onClick={handleView} disabled={loading} className="btn btn-ghost" style={{ padding: "4px 10px", fontSize: 12 }}>
      {loading ? "Opening..." : label}
    </button>
  );
}
