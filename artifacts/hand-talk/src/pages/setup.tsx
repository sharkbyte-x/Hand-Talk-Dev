import { useLocation } from "wouter";
import { useSessionContext } from "@/context/session-context";
import { SessionLanguage, SessionRole, useCreateSession } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Video, Keyboard, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Setup() {
  const [, setLocation] = useLocation();
  const { session, setSession } = useSessionContext();
  const { toast } = useToast();
  
  const createSessionMutation = useCreateSession();

  const handleStart = (role: SessionRole, language: SessionLanguage) => {
    createSessionMutation.mutate(
      { data: { role, language, consentGiven: session.consentGiven } },
      {
        onSuccess: (data) => {
          setSession({
            role: data.role,
            language: data.language,
            sessionId: data.id,
          });
          setLocation("/session");
        },
        onError: () => {
          toast({
            title: "Error starting session",
            description: "Could not connect to the server. Please try again.",
            variant: "destructive"
          });
        }
      }
    );
  };

  const isPending = createSessionMutation.isPending;

  return (
    <Layout>
      <div className="flex-1 flex flex-col items-center justify-center p-6 w-full max-w-4xl mx-auto">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-serif font-bold mb-3">Choose your role</h1>
          <p className="text-muted-foreground text-lg">How will you be participating in this conversation?</p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 w-full">
          {/* Signer Card */}
          <Card className="relative overflow-hidden flex flex-col hover:border-primary/50 transition-colors">
            <CardHeader className="pb-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-4">
                <Video className="w-6 h-6" />
              </div>
              <CardTitle className="text-2xl">Signer</CardTitle>
              <CardDescription className="text-base">
                Use your camera to sign. We will translate your signs into text for others to read.
              </CardDescription>
            </CardHeader>
            <CardContent className="mt-auto pt-6 flex flex-col gap-3">
              <Button 
                variant="outline" 
                size="lg" 
                disabled={isPending}
                className="w-full justify-between h-14 text-base"
                onClick={() => handleStart(SessionRole.SIGNER, SessionLanguage.ASL)}
              >
                <span>Sign in ASL</span>
                <span className="text-xs text-muted-foreground">Standard</span>
              </Button>
              <Button 
                variant="outline" 
                size="lg" 
                disabled={isPending}
                className="w-full justify-between h-14 text-base border-primary/20 hover:border-primary/50"
                onClick={() => handleStart(SessionRole.SIGNER, SessionLanguage.NASL)}
              >
                <div className="flex items-center gap-2">
                  <span>Sign in NASL</span>
                  <Badge variant="secondary" className="bg-primary/10 text-primary hover:bg-primary/20 font-normal">Early Access</Badge>
                </div>
              </Button>
            </CardContent>
          </Card>

          {/* Hearing Card */}
          <Card className="relative overflow-hidden flex flex-col hover:border-primary/50 transition-colors">
            <CardHeader className="pb-4">
              <div className="w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center text-secondary mb-4">
                <Keyboard className="w-6 h-6" />
              </div>
              <CardTitle className="text-2xl">Hearing Participant</CardTitle>
              <CardDescription className="text-base">
                Type your responses. We will show you the corresponding signs to help you communicate.
              </CardDescription>
            </CardHeader>
            <CardContent className="mt-auto pt-6 flex flex-col gap-3">
              <Button 
                variant="outline" 
                size="lg" 
                disabled={isPending}
                className="w-full justify-between h-14 text-base"
                onClick={() => handleStart(SessionRole.HEARING, SessionLanguage.ASL)}
              >
                <span>Translate to ASL</span>
                <span className="text-xs text-muted-foreground">Standard</span>
              </Button>
              <Button 
                variant="outline" 
                size="lg" 
                disabled={isPending}
                className="w-full justify-between h-14 text-base border-secondary/20 hover:border-secondary/50"
                onClick={() => handleStart(SessionRole.HEARING, SessionLanguage.NASL)}
              >
                <div className="flex items-center gap-2">
                  <span>Translate to NASL</span>
                  <Badge variant="secondary" className="bg-secondary/10 text-secondary hover:bg-secondary/20 font-normal">Early Access</Badge>
                </div>
              </Button>
            </CardContent>
          </Card>
        </div>
        
        {isPending && (
          <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-50 backdrop-blur-sm">
            <div className="flex flex-col items-center gap-4 bg-card p-6 rounded-xl border shadow-lg">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="font-medium">Starting session...</p>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
