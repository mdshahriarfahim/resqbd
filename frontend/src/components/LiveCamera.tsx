import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, RotateCcw, Square, Video, X } from "lucide-react";
import { Button } from "@/components/ui/button";

const MAX_VIDEO_SECONDS = 15;

type Props = {
  photo: File | null;
  video: File | null;
  onPhoto: (file: File | null) => void;
  onVideo: (file: File | null) => void;
};

// Live camera only: there is no "choose from gallery" option, so people must capture the scene themselves.
export function LiveCamera({ photo, video, onPhoto, onVideo }: Props) {
  const [mode, setMode] = useState<"photo" | "video" | null>(null);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const liveRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<number | null>(null);

  const photoUrl = useMemo(() => (photo ? URL.createObjectURL(photo) : ""), [photo]);
  const videoUrl = useMemo(() => (video ? URL.createObjectURL(video) : ""), [video]);
  useEffect(() => () => { if (photoUrl) URL.revokeObjectURL(photoUrl); }, [photoUrl]);
  useEffect(() => () => { if (videoUrl) URL.revokeObjectURL(videoUrl); }, [videoUrl]);

  const stopStream = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };
  useEffect(() => stopStream, []);

  const open = async (next: "photo" | "video") => {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Camera is not available here. Open the site on HTTPS or localhost. You can still send the report without a photo.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: next === "video",
      });
      streamRef.current = stream;
      setMode(next);
      requestAnimationFrame(() => {
        if (liveRef.current) {
          liveRef.current.srcObject = stream;
          void liveRef.current.play().catch(() => undefined);
        }
      });
    } catch {
      setError("Camera permission is needed. Allow camera access in the browser. You can still send the report without a photo.");
    }
  };

  const close = () => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") recorderRef.current.stop();
    stopStream();
    setMode(null);
    setRecording(false);
    setSeconds(0);
  };

  const takePhoto = () => {
    const el = liveRef.current;
    if (!el || !el.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = el.videoWidth;
    canvas.height = el.videoHeight;
    canvas.getContext("2d")?.drawImage(el, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (blob) onPhoto(new File([blob], "live-photo.jpg", { type: "image/jpeg" }));
        close();
      },
      "image/jpeg",
      0.85,
    );
  };

  const startRecording = () => {
    const stream = streamRef.current;
    if (!stream || typeof MediaRecorder === "undefined") {
      setError("Video recording is not supported in this browser.");
      return;
    }
    const mime = ["video/webm;codecs=vp8,opus", "video/webm", "video/mp4"].find((m) => MediaRecorder.isTypeSupported(m));
    const recorder = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: 1_500_000 });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
    recorder.onstop = () => {
      const type = recorder.mimeType || "video/webm";
      const ext = type.includes("mp4") ? "mp4" : "webm";
      if (chunks.length) onVideo(new File(chunks, `live-video.${ext}`, { type }));
      stopStream();
      setMode(null);
      setRecording(false);
      setSeconds(0);
    };
    recorderRef.current = recorder;
    recorder.start();
    setRecording(true);
    setSeconds(0);
    timerRef.current = window.setInterval(() => {
      setSeconds((value) => {
        if (value + 1 >= MAX_VIDEO_SECONDS) recorder.stop();
        return value + 1;
      });
    }, 1000);
  };

  const stopRecording = () => recorderRef.current?.stop();

  return (
    <div className="mt-4 rounded-lg border border-dashed border-input bg-muted/40 p-4">
      <p className="text-sm font-semibold">Live evidence</p>
      <p className="mt-1 text-xs text-muted-foreground">
        Take a photo or a short video (up to {MAX_VIDEO_SECONDS} seconds) with your camera now. Gallery uploads are not allowed, so responders see the real scene.
      </p>

      {mode ? (
        <div className="mt-3">
          <video ref={liveRef} autoPlay playsInline muted className="aspect-video w-full rounded-md bg-black object-cover" />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {mode === "photo" && (
              <Button type="button" onClick={takePhoto}><Camera />Capture</Button>
            )}
            {mode === "video" && !recording && (
              <Button type="button" onClick={startRecording}><Video />Start recording</Button>
            )}
            {mode === "video" && recording && (
              <Button type="button" variant="destructive" onClick={stopRecording}><Square />Stop ({MAX_VIDEO_SECONDS - seconds}s)</Button>
            )}
            <Button type="button" variant="ghost" onClick={close}><X />Cancel</Button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => open("photo")}><Camera />{photo ? "Retake photo" : "Take live photo"}</Button>
          <Button type="button" variant="outline" onClick={() => open("video")}><Video />{video ? "Record again" : "Record short video"}</Button>
        </div>
      )}

      {error && <p className="mt-3 text-xs text-destructive">{error}</p>}

      {(photo || video) && !mode && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {photo && (
            <div className="relative">
              <img src={photoUrl} alt="Live photo" className="aspect-video w-full rounded-md object-cover" />
              <Button type="button" size="icon" variant="secondary" className="absolute right-2 top-2 h-7 w-7" onClick={() => onPhoto(null)} aria-label="Remove photo"><X /></Button>
            </div>
          )}
          {video && (
            <div className="relative">
              <video src={videoUrl} controls playsInline className="aspect-video w-full rounded-md bg-black object-cover" />
              <Button type="button" size="icon" variant="secondary" className="absolute right-2 top-2 h-7 w-7" onClick={() => onVideo(null)} aria-label="Remove video"><X /></Button>
            </div>
          )}
        </div>
      )}
      {(photo || video) && !mode && (
        <p className="mt-2 flex items-center gap-1 text-[10px] text-muted-foreground"><RotateCcw className="h-3 w-3" />Use the buttons above to retake.</p>
      )}
    </div>
  );
}