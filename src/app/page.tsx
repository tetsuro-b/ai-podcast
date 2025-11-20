"use client";

import { useRecorder } from "@/hooks/useRecorder";
import { useState, useEffect } from "react";
import styles from "./page.module.css";
import AudioVisualizer from "./components/AudioVisualizer";
import AudioCutter from "./components/AudioCutter";

export default function Home() {
    const { isRecording, startRecording, stopRecording, audioBlob, error, clearAudio, stream } = useRecorder();
    const [audioUrl, setAudioUrl] = useState<string | null>(null);
    const [aiResponse, setAiResponse] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);

    useEffect(() => {
        if (audioBlob) {
            const url = URL.createObjectURL(audioBlob);
            setAudioUrl(url);
            return () => URL.revokeObjectURL(url);
        } else {
            setAudioUrl(null);
        }
    }, [audioBlob]);

    const processWithAI = async () => {
        if (!audioBlob) return;

        setIsProcessing(true);
        setAiResponse(null);

        try {
            const formData = new FormData();
            formData.append("audio", audioBlob);

            const res = await fetch("/api/chat", {
                method: "POST",
                body: formData,
            });

            const data = await res.json();
            if (data.text) {
                setAiResponse(data.text);
            } else {
                console.error("No response text from AI");
            }
        } catch (err) {
            console.error("Error processing with AI:", err);
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <main className={styles.container}>
            <header className={styles.header}>
                <h1 className={styles.title}>AI Podcast Studio</h1>
                <p className={styles.subtitle}>Record your voice and chat with an AI personality.</p>
            </header>

            <div className={styles.card}>
                <div className={styles.content}>
                    {/* Status Display */}
                    <div className={`${styles.statusCircleOuter} ${isRecording ? styles.recordingOuter : ""}`}>
                        <div className={`${styles.statusCircleInner} ${isRecording ? styles.recordingInner : ""}`}>
                            {isRecording ? (
                                <div className={styles.stopIcon} />
                            ) : (
                                <div className={styles.playIcon} />
                            )}
                        </div>
                    </div>

                    {/* Visualizer */}
                    {isRecording && stream && (
                        <div className="w-full my-4">
                            <AudioVisualizer stream={stream} isRecording={isRecording} />
                        </div>
                    )}

                    <div className={styles.statusText}>
                        <h2 className={styles.statusTitle}>
                            {isRecording ? "Recording..." : audioBlob ? "Recording Complete" : "Ready to Record"}
                        </h2>
                        <p className={styles.statusSubtitle}>
                            {error ? <span className={styles.errorText}>{error}</span> : "Click the button to start/stop"}
                        </p>
                    </div>

                    {/* Controls */}
                    <div className={styles.controls}>
                        {!isRecording && !audioBlob && (
                            <button
                                onClick={startRecording}
                                className={`${styles.button} ${styles.primaryButton}`}
                            >
                                Start Recording
                            </button>
                        )}

                        {isRecording && (
                            <button
                                onClick={stopRecording}
                                className={`${styles.button} ${styles.dangerButton}`}
                            >
                                Stop Recording
                            </button>
                        )}

                        {audioBlob && (
                            <div className={styles.controls}>
                                <button
                                    onClick={clearAudio}
                                    className={`${styles.button} ${styles.secondaryButton}`}
                                    disabled={isProcessing}
                                >
                                    Discard
                                </button>
                                <button
                                    onClick={processWithAI}
                                    className={`${styles.button} ${styles.successButton}`}
                                    disabled={isProcessing}
                                >
                                    {isProcessing ? "Processing..." : "Process with AI"}
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Audio Player */}
                    {audioUrl && (
                        <div className={styles.audioPlayer}>
                            <audio controls src={audioUrl} style={{ width: "100%" }} />
                        </div>
                    )}

                    {/* AI Response */}
                    {aiResponse && (
                        <div className="mt-8 p-4 bg-white/10 rounded-lg border border-white/10 w-full">
                            <h3 className="text-lg font-semibold mb-2 text-blue-400">AI Co-host:</h3>
                            <p className="text-gray-200 leading-relaxed">{aiResponse}</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Audio Cutter Integration */}
            <div className="mt-8 w-full max-w-lg">
                <AudioCutter />
            </div>
        </main>
    );
}
