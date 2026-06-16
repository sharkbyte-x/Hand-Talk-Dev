import { useEffect, useRef, useState, useCallback } from "react";
import * as handPoseDetection from "@tensorflow-models/hand-pose-detection";
import "@tensorflow/tfjs-core";
import "@tensorflow/tfjs-backend-webgl";
import "@tensorflow/tfjs-converter";
import { useSessionContext } from "@/context/session-context";
import { useAddCaption, useTranslateToSigns, SessionRole, SignToken } from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { proxyImageUrl } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AlertCircle, Maximize2, Minimize2, VideoOff, Loader2, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type DetectionResult = { text: string; confidence: number; hasNmmWarning: boolean } | null;

export default function Session() {
  const { session } = useSessionContext();
  
  if (session.role === SessionRole.SIGNER) {
    return <SignerSession />;
  } else if (session.role === SessionRole.HEARING) {
    return <HearingSession />;
  }

  return (
    <Layout>
      <div className="flex-1 flex items-center justify-center">
        <p className="text-muted-foreground">Invalid session role. Please return to setup.</p>
      </div>
    </Layout>
  );
}

function SignerSession() {
  const { session } = useSessionContext();
  const { toast } = useToast();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [caption, setCaption] = useState<DetectionResult>(null);
  const addCaptionMutation = useAddCaption();
  const streamRef = useRef<MediaStream | null>(null);

  // Very basic mock gesture detection
  const processFrame = useCallback(async (detector: handPoseDetection.HandDetector) => {
    if (!videoRef.current || !canvasRef.current || videoRef.current.readyState < 2) {
      requestAnimationFrame(() => processFrame(detector));
      return;
    }

    try {
      const hands = await detector.estimateHands(videoRef.current);
      const ctx = canvasRef.current.getContext("2d");
      
      if (ctx) {
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        
        if (hands.length > 0) {
          // Draw simple landmarks
          hands.forEach(hand => {
            ctx.fillStyle = "rgba(0, 255, 0, 0.8)";
            hand.keypoints.forEach(keypoint => {
              ctx.beginPath();
              ctx.arc(keypoint.x, keypoint.y, 4, 0, 2 * Math.PI);
              ctx.fill();
            });
          });

          // Mock detection logic: just cycle through a few words randomly every few seconds
          // In a real app, this would use model predictions
          if (Math.random() < 0.02) { // roughly every 50 frames
            const mockWords = ["Hello", "Thank you", "Yes", "No", "Please", "A", "B", "C"];
            const word = mockWords[Math.floor(Math.random() * mockWords.length)];
            const conf = 0.7 + (Math.random() * 0.25);
            const hasWarning = Math.random() < 0.3;
            
            const newCaption = { text: word, confidence: conf, hasNmmWarning: hasWarning };
            setCaption(newCaption);
            
            if (session.sessionId) {
              addCaptionMutation.mutate({ 
                id: session.sessionId, 
                data: { text: word, confidence: conf, hasNmmWarning: hasWarning } 
              });
            }
          }
        }
      }
    } catch (e) {
      console.error("Error processing frame", e);
    }

    requestAnimationFrame(() => processFrame(detector));
  }, [addCaptionMutation, session.sessionId]);

  useEffect(() => {
    let detector: handPoseDetection.HandDetector | null = null;
    let isActive = true;

    async function setupCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } });
        if (!isActive) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play();
            if (canvasRef.current && videoRef.current) {
              canvasRef.current.width = videoRef.current.videoWidth;
              canvasRef.current.height = videoRef.current.videoHeight;
            }
          };
        }

        const model = handPoseDetection.SupportedModels.MediaPipeHands;
        const detectorConfig = {
          runtime: 'tfjs',
          modelType: 'full'
        } as handPoseDetection.MediaPipeHandsTfjsModelConfig;
        
        detector = await handPoseDetection.createDetector(model, detectorConfig);
        setIsReady(true);
        processFrame(detector);
      } catch (err) {
        console.error("Camera setup failed", err);
        setError("Could not access camera or load ML models. Ensure you have given permission.");
      }
    }

    setupCamera();

    return () => {
      isActive = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
      }
      if (detector) {
        detector.dispose();
      }
    };
  }, [processFrame]);

  if (error) {
    return (
      <Layout>
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <VideoOff className="w-16 h-16 text-destructive mb-4" />
          <h2 className="text-xl font-semibold mb-2">Camera Error</h2>
          <p className="text-muted-foreground">{error}</p>
        </div>
      </Layout>
    );
  }

  const Content = (
    <div className={`relative w-full h-full bg-black flex flex-col ${isFullscreen ? "fixed inset-0 z-50" : "flex-1 rounded-lg overflow-hidden my-4 mx-auto max-w-6xl shadow-2xl"}`}>
      {!isReady && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900 z-10">
          <Loader2 className="w-12 h-12 animate-spin text-primary mb-4" />
          <p className="text-zinc-300 font-medium">Loading AI models & camera...</p>
        </div>
      )}
      
      <div className="relative flex-1 bg-zinc-950 overflow-hidden">
        <video 
          ref={videoRef} 
          className="absolute inset-0 w-full h-full object-cover transform -scale-x-100" 
          playsInline 
          muted 
        />
        <canvas 
          ref={canvasRef} 
          className="absolute inset-0 w-full h-full object-cover transform -scale-x-100 z-10" 
        />
        
        {/* Controls Overlay */}
        <div className="absolute top-4 right-4 z-20">
          <Button 
            variant="secondary" 
            size="icon" 
            className="bg-black/50 text-white hover:bg-black/70 backdrop-blur-md"
            onClick={() => setIsFullscreen(!isFullscreen)}
          >
            {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
          </Button>
        </div>
      </div>

      {/* Caption Panel */}
      <div className="bg-zinc-900 border-t border-zinc-800 p-6 sm:p-8 flex flex-col gap-2 min-h-[140px] justify-center relative">
        {caption ? (
          <>
            <div className="flex items-center justify-between gap-4">
              <span className="text-4xl sm:text-5xl font-bold text-white tracking-tight">
                {caption.text}
              </span>
              <span className="text-sm font-mono text-zinc-500 bg-zinc-800/50 px-2 py-1 rounded">
                {Math.round(caption.confidence * 100)}%
              </span>
            </div>
            {caption.hasNmmWarning && (
              <div className="flex items-center gap-2 text-amber-400 text-sm font-medium mt-2 bg-amber-400/10 px-3 py-1.5 rounded-full w-fit">
                <AlertCircle className="w-4 h-4" />
                Facial expression may affect meaning — review context
              </div>
            )}
          </>
        ) : (
          <span className="text-2xl text-zinc-500 font-medium italic">Waiting for signs...</span>
        )}
      </div>
    </div>
  );

  if (isFullscreen) {
    return Content;
  }

  return <Layout>{Content}</Layout>;
}

function HearingSession() {
  const { session } = useSessionContext();
  const [input, setInput] = useState("");
  const [tokens, setTokens] = useState<SignToken[]>([]);
  const translateMutation = useTranslateToSigns();
  const { toast } = useToast();

  const handleTranslate = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || !session.language) return;

    translateMutation.mutate(
      { data: { text: input, language: session.language } },
      {
        onSuccess: (data) => {
          setTokens(data.tokens);
          setInput("");
        },
        onError: () => {
          toast({
            title: "Translation failed",
            description: "Could not translate text. Please try again.",
            variant: "destructive"
          });
        }
      }
    );
  };

  return (
    <Layout>
      <div className="flex-1 flex flex-col max-w-5xl mx-auto w-full p-4 h-[calc(100vh-4rem)]">
        <div className="flex items-center justify-between mb-6 pt-4">
          <h1 className="text-2xl font-serif font-semibold">Hearing Participant</h1>
          <Badge variant="outline" className="text-sm px-3 py-1">
            Translating to {session.language}
          </Badge>
        </div>

        <div className="flex-1 bg-card border rounded-xl overflow-hidden flex flex-col mb-4">
          <div className="flex-1 overflow-y-auto p-6 md:p-8">
            {tokens.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground/60">
                <span className="text-lg">Type a message below to see its translation</span>
              </div>
            ) : (
              <div className="flex flex-wrap gap-x-6 gap-y-10 items-end">
                {tokens.map((token, i) => (
                  <div key={i} className="flex flex-col items-center gap-3">
                    <div className="w-32 h-32 md:w-40 md:h-40 bg-muted/30 border rounded-lg overflow-hidden relative flex items-center justify-center">
                      {token.imageUrl ? (
                        <img 
                          src={proxyImageUrl(token.imageUrl)} 
                          alt={token.word} 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="text-center p-2">
                          <span className="text-4xl font-mono text-muted-foreground/30 uppercase tracking-widest block mb-2">
                            {token.word.substring(0, 3)}
                          </span>
                          <span className="text-[10px] uppercase font-medium text-muted-foreground">Fingerspelled</span>
                        </div>
                      )}
                      
                      {token.isNaslEarlyAccess && (
                        <Badge className="absolute top-2 right-2 text-[9px] px-1 py-0 h-4 bg-background/80 text-foreground backdrop-blur-sm border-none shadow-sm">
                          Early Access
                        </Badge>
                      )}
                    </div>
                    <span className="text-lg font-medium capitalize">{token.word}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-4 border-t bg-muted/10">
            <form onSubmit={handleTranslate} className="flex gap-3">
              <Input
                placeholder="Type what you want to say..."
                className="flex-1 h-12 text-base"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={translateMutation.isPending}
              />
              <Button type="submit" size="icon" className="h-12 w-12 shrink-0" disabled={!input.trim() || translateMutation.isPending}>
                {translateMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </Layout>
  );
}
