import { useState } from "react";
import { useLocation } from "wouter";
import { useSessionContext } from "@/context/session-context";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield, AlertTriangle } from "lucide-react";

export default function Consent() {
  const [, setLocation] = useLocation();
  const { setSession } = useSessionContext();
  const [agreed, setAgreed] = useState(false);

  const handleConfirm = () => {
    if (!agreed) return;
    setSession({ consentGiven: true });
    setLocation("/setup");
  };

  return (
    <Layout>
      <div className="flex-1 flex items-center justify-center p-6 w-full max-w-2xl mx-auto">
        <Card className="w-full">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl font-serif">
              <Shield className="w-6 h-6 text-primary" />
              Privacy & Consent
            </CardTitle>
            <CardDescription className="text-base">
              Before we start the session, please review how Hand Talk handles your data and privacy.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Camera Access & Local Processing</h3>
              <p className="text-muted-foreground leading-relaxed">
                When you choose the Signer role, this app uses your webcam to detect hand movements and gestures. 
                <strong className="text-foreground ml-1">
                  All processing happens locally on your device. Zero video data is sent to our servers.
                </strong> 
                The only data transmitted is the text translation itself.
              </p>

              <h3 className="font-semibold text-lg flex items-center gap-2 mt-6">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                NASL Cultural Sensitivity
              </h3>
              <p className="text-muted-foreground leading-relaxed">
                North American Sign Language (NASL) data is provided under an early-access program with deep respect for the contributing communities. By using this service, you agree to respect the cultural context of these signs and acknowledge that interpretations are works in progress.
              </p>
            </div>

            <div className="flex items-start space-x-3 bg-muted/50 p-4 rounded-md border border-border/50 mt-8">
              <Checkbox 
                id="consent-checkbox" 
                checked={agreed}
                onCheckedChange={(checked) => setAgreed(checked as boolean)}
                className="mt-1"
              />
              <label 
                htmlFor="consent-checkbox" 
                className="text-sm font-medium leading-relaxed peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
              >
                I understand that video processing is local, and I agree to the privacy and cultural sensitivity terms outlined above.
              </label>
            </div>
          </CardContent>
          <CardFooter className="flex justify-end pt-4">
            <Button 
              size="lg" 
              disabled={!agreed} 
              onClick={handleConfirm}
              className="px-8"
            >
              Confirm & Continue
            </Button>
          </CardFooter>
        </Card>
      </div>
    </Layout>
  );
}
