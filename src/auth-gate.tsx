import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, apiGet } from "./api";
import { messageOf } from "./lib";
import { devToken, getSession, signInFinished, signOut, startSignIn, subscribeSession } from "./session";

function Screen({ children }: { children: ReactNode }) {
  return (
    <main className="login">
      <div className="panel form">
        <div>
          <h1>Lumen</h1>
          <p className="lead">Trang quản trị</p>
        </div>
        {children}
      </div>
    </main>
  );
}

function SignIn({ failed }: { failed: boolean }) {
  const [error, setError] = useState(failed ? "Đăng nhập không thành công. Hãy thử lại." : "");
  const [busy, setBusy] = useState(false);

  async function open() {
    setBusy(true);
    setError("");
    try {
      await startSignIn();
    } catch {
      setBusy(false);
      setError("Không mở được đăng nhập Google. Kiểm tra API đang chạy với AUTH_MODE=google.");
    }
  }

  return (
    <>
      <button type="button" disabled={busy} onClick={open}>
        Đăng nhập bằng Google
      </button>
      {error && <p className="error">{error}</p>}
    </>
  );
}

/** Shows the admin app only to a signed-in account the API accepts as an admin. */
export function AuthGate({ children }: { children: (email: string | null) => ReactNode }) {
  const client = useQueryClient();
  const session = useSyncExternalStore(subscribeSession, getSession);
  const [start, setStart] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    void signInFinished.then((ok) => setStart(ok ? "ready" : "failed"));
  }, []);

  const token = session?.token;
  useEffect(() => {
    if (!token) client.clear();
  }, [client, token]);

  // The API decides who is an admin; the app only asks.
  const access = useQuery({
    queryKey: ["admin", "access", session?.email, token?.slice(0, 8)],
    queryFn: () => apiGet<unknown>("/admin/overview").then(() => true),
    enabled: Boolean(token) && !devToken,
    staleTime: Infinity,
    retry: (count, error) => !(error instanceof ApiError) && count < 2,
  });

  if (devToken) return children(null);
  if (start === "loading") {
    return (
      <Screen>
        <p className="muted">Đang tải…</p>
      </Screen>
    );
  }
  if (!session) {
    return (
      <Screen>
        <SignIn failed={start === "failed"} />
      </Screen>
    );
  }
  if (access.data) return children(session.email);
  if (access.isError) {
    return (
      <Screen>
        <p className="error">
          {access.error instanceof ApiError && access.error.status === 401
            ? "Phiên đăng nhập đã hết hạn."
            : messageOf(access.error)}
        </p>
        <p className="muted">Đang đăng nhập: {session.email}</p>
        <div className="row">
          <button type="button" className="outline" onClick={() => access.refetch()}>
            Thử lại
          </button>
          <button type="button" onClick={signOut}>
            Đăng nhập lại
          </button>
        </div>
      </Screen>
    );
  }
  return (
    <Screen>
      <p className="muted">Đang kiểm tra quyền…</p>
    </Screen>
  );
}
