"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import AgoraRTC, {
  type IAgoraRTCClient,
  type ICameraVideoTrack,
  type IMicrophoneAudioTrack,
  type IRemoteVideoTrack,
} from "agora-rtc-sdk-ng";
import { Button } from "@/components/ui/button";

const APP_ID = process.env.NEXT_PUBLIC_AGORA_APP_ID ?? "";

export interface AgoraVideoCallProps {
  channel: string;
  token: string;
  uid: number;
  sessionId: string;
  isTherapist?: boolean;
  onEndSession: (transcript: string) => void;
}

export function AgoraVideoCall({
  channel,
  token,
  uid,
  sessionId,
  isTherapist = false,
  onEndSession,
}: AgoraVideoCallProps) {
  const [connectionState, setConnectionState] = useState<
    "connecting" | "connected" | "reconnecting" | "disconnected"
  >("connecting");
  const [error, setError] = useState<string | null>(null);
  const [micMuted, setMicMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [transcript, setTranscript] = useState<string[]>([]);
  const clientRef = useRef<IAgoraRTCClient | null>(null);
  const localVideoRef = useRef<HTMLDivElement>(null);
  const remoteVideoRef = useRef<HTMLDivElement>(null);
  const localAudioTrackRef = useRef<IMicrophoneAudioTrack | null>(null);
  const localVideoTrackRef = useRef<ICameraVideoTrack | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  const addTranscript = useCallback((text: string) => {
    if (!text.trim()) return;
    setTranscript((prev) => [...prev, text.trim()]);
  }, []);

  useEffect(() => {
    if (!APP_ID || !channel || !token) {
      setError("Video not configured");
      setConnectionState("disconnected");
      return;
    }
    const client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
    clientRef.current = client;

    client.on("connection-state-change", (state) => {
      if (state === "CONNECTING") setConnectionState("connecting");
      else if (state === "CONNECTED") setConnectionState("connected");
      else if (state === "RECONNECTING") setConnectionState("reconnecting");
      else if (state === "DISCONNECTED" || state === "FAILED")
        setConnectionState("disconnected");
    });

    const join = async () => {
      setConnectionState("connecting");
      setError(null);
      try {
        await client.join(APP_ID, channel, token, uid);
        const [audioTrack, videoTrack] = await AgoraRTC.createMicrophoneAndCameraTracks(
          { encoderConfig: { bitrateMax: 128 } },
          { encoderConfig: { bitrateMax: 1000, width: 640, height: 480 } }
        );
        localAudioTrackRef.current = audioTrack;
        localVideoTrackRef.current = videoTrack;
        await client.publish([audioTrack, videoTrack]);
        if (localVideoRef.current) {
          videoTrack.play(localVideoRef.current, { fit: "cover" });
        }
        setConnectionState("connected");
        startTranscription();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Failed to join");
        setConnectionState("disconnected");
      }
    };

    const startTranscription = () => {
      if (typeof window === "undefined" || !("SpeechRecognition" in window) && !("webkitSpeechRecognition" in window)) return;
      const SpeechRecognitionAPI = (window as unknown as { SpeechRecognition?: new () => SpeechRecognition; webkitSpeechRecognition?: new () => SpeechRecognition }).SpeechRecognition
        || (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognition }).webkitSpeechRecognition;
      if (!SpeechRecognitionAPI) return;
      const recognition = new SpeechRecognitionAPI();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-NG";
      recognition.onresult = (event: SpeechRecognitionEvent) => {
        const last = event.results.length - 1;
        const text = event.results[last][0].transcript;
        if (event.results[last].isFinal && text) addTranscript(text);
      };
      recognition.start();
      recognitionRef.current = recognition;
    };

    client.on("user-published", async (user, mediaType) => {
      await client.subscribe(user, mediaType);
      if (mediaType === "video" && remoteVideoRef.current) {
        const track = user.videoTrack as IRemoteVideoTrack;
        track?.play(remoteVideoRef.current, { fit: "cover" });
      }
    });

    join();
    return () => {
      recognitionRef.current?.stop();
      localAudioTrackRef.current?.close();
      localVideoTrackRef.current?.close();
      client.leave();
      clientRef.current = null;
    };
  }, [channel, token, uid, addTranscript]);

  const toggleMute = useCallback(() => {
    setMicMuted((m) => {
      localAudioTrackRef.current?.setEnabled(m);
      return !m;
    });
  }, []);

  const toggleCamera = useCallback(() => {
    setCameraOff((c) => {
      localVideoTrackRef.current?.setEnabled(!c);
      return !c;
    });
  }, []);

  const handleEndClick = useCallback(() => setShowEndConfirm(true), []);

  const handleEndConfirm = useCallback(() => {
    setShowEndConfirm(false);
    recognitionRef.current?.stop();
    const fullTranscript = transcript.join(" ").trim() || "(No transcript captured)";
    onEndSession(fullTranscript);
  }, [transcript, onEndSession]);

  if (error && connectionState === "disconnected") {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background p-4">
        <p className="text-destructive mb-4">{error}</p>
        <Button className="min-h-[48px]" onClick={() => window.location.reload()}>
          Rejoin
        </Button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black overflow-hidden">
      {connectionState === "reconnecting" && (
        <div className="absolute top-0 left-0 right-0 z-10 bg-amber-600 text-white py-2 text-center text-sm">
          Reconnecting...
        </div>
      )}
      <div className="flex-1 relative min-h-0">
        <div
          ref={localVideoRef}
          className="absolute inset-0 w-full h-full bg-neutral-900"
          style={{ objectFit: "cover" }}
        />
        <div
          ref={remoteVideoRef}
          className="absolute top-4 right-4 w-32 h-40 rounded-lg overflow-hidden border-2 border-white bg-neutral-800"
          style={{ minWidth: 128, minHeight: 160 }}
        />
      </div>
      <div className="flex items-center justify-center gap-4 py-4 px-4 bg-black/80 shrink-0">
        <Button
          variant="outline"
          size="icon-lg"
          className="min-w-[48px] min-h-[48px] rounded-full"
          onClick={toggleMute}
          aria-label={micMuted ? "Unmute" : "Mute"}
        >
          {micMuted ? "🔇" : "🎤"}
        </Button>
        <Button
          variant="outline"
          size="icon-lg"
          className="min-w-[48px] min-h-[48px] rounded-full"
          onClick={toggleCamera}
          aria-label={cameraOff ? "Camera on" : "Camera off"}
        >
          {cameraOff ? "📷" : "📹"}
        </Button>
        <Button
          variant="destructive"
          className="min-h-[48px] min-w-[120px]"
          onClick={handleEndClick}
        >
          End Session
        </Button>
      </div>
      {showEndConfirm && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/70 p-4">
          <div className="bg-card rounded-lg border p-6 max-w-[375px] w-full">
            <p className="font-semibold mb-2">End this session?</p>
            <p className="text-sm text-muted-foreground mb-4">
              The session will end and your notes will be generated.
            </p>
            <div className="flex gap-2">
              <Button variant="outline" className="min-h-[48px] flex-1" onClick={() => setShowEndConfirm(false)}>
                Cancel
              </Button>
              <Button variant="destructive" className="min-h-[48px] flex-1" onClick={handleEndConfirm}>
                End
              </Button>
            </div>
          </div>
        </div>
      )}
      {connectionState === "connecting" && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/80">
          <div className="h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </div>
      )}
    </div>
  );
}
