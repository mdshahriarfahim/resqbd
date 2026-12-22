import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { io, type Socket } from "socket.io-client";
import { toast } from "sonner";
import { api, getSocketUrl, type User } from "./api";
import { playChime } from "./alerts";

type AuthCtx = {
  user: User | null;
  token: string | null;
  ready: boolean;
  connected: boolean;
  socket: Socket | null;
  login: (identifier: string, password: string) => Promise<User>;
  logout: () => void;
};

const Ctx = createContext<AuthCtx>(null as any);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [connected, setConnected] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  const sockRef = useRef<Socket | null>(null);

  useEffect(() => {
    const tk = localStorage.getItem("resq_token");
    const u = localStorage.getItem("resq_user");
    if (tk && u) {
      setToken(tk);
      setUser(JSON.parse(u));
      api<{ user: User }>("/auth/me", { token: tk })
        .then((d) => {
          setUser(d.user);
          localStorage.setItem("resq_user", JSON.stringify(d.user));
        })
        .catch((e) => {
          if (e.status === 401) logout();
        });
    }
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sockRef.current?.disconnect();
    if (!token) {
      setSocket(null);
      setConnected(false);
      return;
    }
    const s = io(getSocketUrl(), { auth: { token }, transports: ["websocket", "polling"] });
    sockRef.current = s;
    setSocket(s);
    s.on("connect", () => setConnected(true));
    s.on("disconnect", () => setConnected(false));
    s.on("connect_error", () => setConnected(false));
    const refresh = () => qc.invalidateQueries();
    s.on("incident:created", (p: any) => {
      toast.warning(`New incident ${p?.incident?.trackingId ?? p?.trackingId ?? ""}`);
      refresh();
    });
    s.on("incident:updated", refresh);
    s.on("assignment:updated", refresh);
    // a responder moved or changed availability: refresh only the map markers
    s.on("volunteer:updated", () => {
      qc.invalidateQueries({ queryKey: ["map-page-responders"] });
      qc.invalidateQueries({ queryKey: ["map-vol"] });
    });
    s.on("notification:new", (n: any) => {
      const item = n?.notification ?? n;
      toast(item?.title ?? "Notification", { description: item?.message });
      playChime();
      refresh();
    });
    return () => {
      s.disconnect();
    };
  }, [token, qc]);

  const login = useCallback(
    async (identifier: string, password: string) => {
      const d = await api<{ user: User; token: string }>("/auth/login", {
        method: "POST",
        body: { identifier, password },
        token: null,
      });
      localStorage.setItem("resq_token", d.token);
      localStorage.setItem("resq_user", JSON.stringify(d.user));
      qc.clear();
      setToken(d.token);
      setUser(d.user);
      return d.user;
    },
    [qc],
  );

  const logout = useCallback(() => {
    localStorage.removeItem("resq_token");
    localStorage.removeItem("resq_user");
    qc.clear();
    setToken(null);
    setUser(null);
  }, [qc]);

  return (
    <Ctx.Provider value={{ user, token, ready, connected, socket, login, logout }}>{children}</Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);

export const homeFor = (role: string) =>
  role === "ADMIN" ? "/admin" : role === "VOLUNTEER" ? "/volunteer" : "/citizen";