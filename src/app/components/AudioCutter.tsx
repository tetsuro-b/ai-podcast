"use client";

import { useState, useRef, useEffect } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

export default function AudioCutter() {
    const [loaded, setLoaded] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState('FFmpegをロードしていません');
    const [audioFile, setAudioFile] = useState<File | null>(null);
    const [resultUrl, setResultUrl] = useState<string | null>(null);

    // FFmpegインスタンスは再レンダリング間で保持するためuseRefを使う
    const ffmpegRef = useRef<FFmpeg>(new FFmpeg());

    const load = async () => {
        setIsLoading(true);
        // Use local files as recommended for stability
        const baseURL = window.location.origin + '/ffmpeg';
        const ffmpeg = ffmpegRef.current;

        ffmpeg.on('log', ({ message }) => {
            console.log(message); // デバッグ用
        });

        try {
            // コアファイルのロード
            await ffmpeg.load({
                coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
                wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
            });

            setLoaded(true);
            setMessage('準備完了: ファイルを選択してください');
        } catch (error) {
            console.error(error);
            setMessage('ロードに失敗しました');
        } finally {
            setIsLoading(false);
        }
    };

    const processAudio = async () => {
        if (!audioFile || !loaded) return;

        const ffmpeg = ffmpegRef.current;
        setIsLoading(true);
        setMessage('無音をカット中...');

        try {
            // 1. ファイルを仮想FSに書き込み
            await ffmpeg.writeFile('input.mp3', await fetchFile(audioFile));

            // 2. silenceremoveフィルタを実行
            // -30dB以下の音が0.5秒以上続いたらカットする設定
            await ffmpeg.exec([
                '-i', 'input.mp3',
                '-af', 'silenceremove=stop_periods=-1:stop_duration=0.5:stop_threshold=-30dB',
                'output.mp3'
            ]);

            // 3. 結果ファイルを読み込み
            const data = await ffmpeg.readFile('output.mp3');

            // 4. URL生成
            // TypeScriptではreadFileの戻り値の型推論が弱いためキャストが必要な場合があります
            const buffer = data as Uint8Array;
            const url = URL.createObjectURL(new Blob([(buffer.buffer as any)], { type: 'audio/mp3' }));

            setResultUrl(url);
            setMessage('完了しました！');
        } catch (error) {
            console.error(error);
            setMessage('処理中にエラーが発生しました');
        } finally {
            setIsLoading(false);
        }
    };

    // 初回マウント時にロードする場合 (任意)
    useEffect(() => {
        load();
    }, []);

    return (
        <div className="p-6 max-w-lg mx-auto border rounded-lg shadow-md bg-white text-gray-800">
            <h2 className="text-xl font-bold mb-4">🎙️ 会話の間カットツール</h2>

            <div className="mb-4 text-sm font-mono bg-gray-100 p-2 rounded">
                Status: {isLoading ? <span className="text-blue-600 animate-pulse">処理中...</span> : message}
            </div>

            {/* ファイル選択 */}
            <div className="mb-4">
                <input
                    type="file"
                    accept="audio/*"
                    onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
            </div>

            {/* 実行ボタン */}
            {loaded && (
                <button
                    onClick={processAudio}
                    disabled={!audioFile || isLoading}
                    className="w-full bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700 disabled:bg-gray-400 transition-colors"
                >
                    {isLoading ? '処理中...' : '間をカットして変換'}
                </button>
            )}

            {/* 結果プレイヤー */}
            {resultUrl && (
                <div className="mt-6">
                    <p className="mb-2 font-semibold">生成された音声:</p>
                    <audio controls src={resultUrl} className="w-full" />
                    <a
                        href={resultUrl}
                        download="edited-audio.mp3"
                        className="block text-center mt-2 text-blue-600 hover:underline"
                    >
                        ダウンロード
                    </a>
                </div>
            )}
        </div>
    );
}
