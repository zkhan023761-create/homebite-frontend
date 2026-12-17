import { useEffect, useState } from "react";

export function MobileAuthCallbackPage() {
  const [targetUrl, setTargetUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const searchParams = new URLSearchParams(window.location.search);

    const idToken = hashParams.get("id_token") || searchParams.get("id_token");
    const err = hashParams.get("error") || searchParams.get("error");
    const rawState = hashParams.get("state") || searchParams.get("state");

    if (!rawState) {
      setErrorMsg("Missing mobile redirect state.");
      return;
    }

    let returnUrl = "";
    try {
      const parsed = JSON.parse(rawState) as { r?: string };
      returnUrl = parsed.r || "";
    } catch {
      returnUrl = rawState;
    }

    if (!/^(exp|exps|homebite):\/\//i.test(returnUrl)) {
      setErrorMsg("Invalid mobile redirect scheme.");
      return;
    }

    const out = new URLSearchParams();
    if (idToken) out.set("id_token", idToken);
    if (err) out.set("error", err);

    const sep = returnUrl.includes("?") ? "&" : "?";
    const finalUrl = `${returnUrl}${sep}${out.toString()}`;
    setTargetUrl(finalUrl);
    window.location.replace(finalUrl);
  }, []);

  return (
    <div className="min-h-screen bg-[#FFFDF8] flex items-center justify-center p-6">
      <div className="max-w-sm w-full rounded-2xl border border-[#EAE3D5] bg-white p-6 text-center shadow-sm space-y-4">
        <h1 className="text-xl font-bold text-[#1B263B]">Returning to HomeBite App…</h1>
        {errorMsg ? (
          <p className="text-sm text-[#D32F2F]">{errorMsg}</p>
        ) : (
          <p className="text-xs text-[#647084]">
            Completing Google Sign-In. If the app does not open automatically, tap below.
          </p>
        )}
        {targetUrl && (
          <a
            href={targetUrl}
            className="inline-flex items-center justify-center rounded-xl bg-[#1B263B] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Open HomeBite App
          </a>
        )}
      </div>
    </div>
  );
}
