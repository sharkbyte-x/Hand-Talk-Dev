import { useGetStats } from "@workspace/api-client-react";
import { Link, useLocation } from "wouter";
import { useSessionContext } from "@/context/session-context";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";

export default function Home() {
  const { data: stats, isLoading } = useGetStats();
  const { session } = useSessionContext();
  const [, setLocation] = useLocation();

  const handleStart = () => {
    if (!session.consentGiven) {
      setLocation("/consent");
    } else if (!session.role || !session.language) {
      setLocation("/setup");
    } else {
      setLocation("/session");
    }
  };

  return (
    <Layout>
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-2xl mx-auto w-full">
        <h1 className="text-4xl md:text-5xl font-serif font-bold text-foreground mb-6">
          Bridge the silent divide
        </h1>
        <p className="text-lg text-muted-foreground mb-12 max-w-xl">
          A quiet, purposeful tool for people who sign. Hand Talk bridges ASL and NASL communication in real-time, working alongside your video calls to ensure everyone is understood.
        </p>

        <Button size="lg" className="w-full sm:w-auto text-lg px-8 h-14" onClick={handleStart}>
          Start Session
        </Button>

        <div className="mt-24 grid grid-cols-2 md:grid-cols-4 gap-8 w-full border-t pt-12">
          <div className="flex flex-col gap-2">
            <span className="text-3xl font-mono text-primary font-bold">
              {isLoading ? "-" : stats?.totalSessions ?? 0}
            </span>
            <span className="text-sm text-muted-foreground uppercase tracking-wider">Sessions</span>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-3xl font-mono text-primary font-bold">
              {isLoading ? "-" : stats?.totalCaptions ?? 0}
            </span>
            <span className="text-sm text-muted-foreground uppercase tracking-wider">Captions</span>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-3xl font-mono text-primary font-bold">
              {isLoading ? "-" : stats?.aslSignsInLibrary ?? 0}
            </span>
            <span className="text-sm text-muted-foreground uppercase tracking-wider">ASL Signs</span>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-3xl font-mono text-primary font-bold">
              {isLoading ? "-" : stats?.naslSignsInLibrary ?? 0}
            </span>
            <span className="text-sm text-muted-foreground uppercase tracking-wider">NASL Signs</span>
          </div>
        </div>
      </div>
    </Layout>
  );
}
