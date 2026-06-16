import { createContext, useContext, useState, ReactNode } from "react";
import { SessionLanguage, SessionRole } from "@workspace/api-client-react";

export type SessionState = {
  role: SessionRole | null;
  language: SessionLanguage | null;
  consentGiven: boolean;
  sessionId: string | null;
};

interface SessionContextType {
  session: SessionState;
  setSession: (state: Partial<SessionState>) => void;
  resetSession: () => void;
}

const defaultState: SessionState = {
  role: null,
  language: null,
  consentGiven: false,
  sessionId: null,
};

const SessionContext = createContext<SessionContextType | undefined>(undefined);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<SessionState>(defaultState);

  const setSession = (newState: Partial<SessionState>) => {
    setSessionState((prev) => ({ ...prev, ...newState }));
  };

  const resetSession = () => setSessionState(defaultState);

  return (
    <SessionContext.Provider value={{ session, setSession, resetSession }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSessionContext() {
  const context = useContext(SessionContext);
  if (context === undefined) {
    throw new Error("useSessionContext must be used within a SessionProvider");
  }
  return context;
}
