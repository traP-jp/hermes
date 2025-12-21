"use client";

import { useState, useTransition, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/button";
import { Input } from "@heroui/input";
import { spinSlot, finalizeSpin } from "@/actions/pteron";
import { SlotResult } from "@/types/pteron";

// シンボルの絵文字マッピング
const SYMBOLS = ["🍒", "🍊", "🍋", "🍌", "🍉", "⭐", "💎", "🎁", "🎰", "👑"];

interface ReelAnimation {
    reel1: number;
    reel2: number;
    reel3: number;
}

export function SlotMachine({ projectBalance: initialProjectBalance }: { projectBalance: number }) {
    const router = useRouter();
    const [betAmount, setBetAmount] = useState<number>(10);
    const [projectBalance, setProjectBalance] = useState(initialProjectBalance);
    const [message, setMessage] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);
    const [isSpinning, startSpinning] = useTransition();
    
    const [animation, setAnimation] = useState<ReelAnimation>({
        reel1: 0,
        reel2: 0,
        reel3: 0,
    });

    const [isAnimating, setIsAnimating] = useState(false);
    const [result, setResult] = useState<SlotResult | null>(null);
    const spinIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const stoppedReelsRef = useRef<boolean[]>([false, false, false]);

    // アニメーションループを開始
    const startAnimation = () => {
        // 既存のインターバルをクリア
        if (spinIntervalRef.current) {
            clearInterval(spinIntervalRef.current);
        }
        stoppedReelsRef.current = [false, false, false];
        setAnimation({ reel1: 0, reel2: 0, reel3: 0 });
        setIsAnimating(true);

        spinIntervalRef.current = setInterval(() => {
            setAnimation((prev) => ({
                reel1: (prev.reel1 + 1) % 10,
                reel2: (prev.reel2 + 1) % 10,
                reel3: (prev.reel3 + 1) % 10,
            }));
        }, 50); // 回転速度調整
    };

    // 特定のリールを停止
    const stopReel = (reelIndex: number, finalSymbol: number) => {
        if (stoppedReelsRef.current[reelIndex]) return;
        stoppedReelsRef.current[reelIndex] = true;

        setAnimation((prev) => ({
            ...prev,
            [`reel${reelIndex + 1}`]: finalSymbol,
        }));
    };

    // スロット実行
    const handleSpin = () => {
        if (betAmount <= 0) {
            setMessage({ type: "error", text: "ベット額は0より大きい値を入力してください" });
            return;
        }

        setMessage(null);
        setResult(null);
        startAnimation();

        startSpinning(async () => {
            const result = await spinSlot(betAmount);

            if (result.success && result.data) {
                const slotResult = result.data;

                // 支払いページのURLが返ってきたら、即座にリダイレクト
                if (slotResult.paymentUrl) {
                    // アニメーションをキャンセル
                    if (spinIntervalRef.current) {
                        clearInterval(spinIntervalRef.current);
                    }
                    setIsAnimating(false);
                    
                    console.log("Redirecting to payment URL:", slotResult.paymentUrl);
                    // ページリダイレクト
                    window.location.href = slotResult.paymentUrl;
                    return;
                }

                // 各リールを順番に停止（演出）
                setTimeout(() => stopReel(0, slotResult.reels[0]), 500);
                setTimeout(() => stopReel(1, slotResult.reels[1]), 1000);
                setTimeout(() => {
                    stopReel(2, slotResult.reels[2]);
                    
                    // アニメーション終了
                    if (spinIntervalRef.current) {
                        clearInterval(spinIntervalRef.current);
                    }

                    setIsAnimating(false);

                    setResult(slotResult);
                    setProjectBalance(slotResult.projectBalanceAfter);

                    // メッセージを表示
                    if (slotResult.matchType === "jackpot") {
                        setMessage({ 
                            type: "success", 
                            text: `🎉 ジャックポット！${slotResult.winAmount}copiaを獲得しました！` 
                        });
                    } else if (slotResult.matchType === "three") {
                        setMessage({ 
                            type: "success", 
                            text: `🎊 3つ揃った！${slotResult.winAmount}copiaを獲得しました！` 
                        });
                    } else if (slotResult.matchType === "two") {
                        setMessage({ 
                            type: "success", 
                            text: `✨ 2つ揃った！${slotResult.winAmount}copiaを獲得しました！` 
                        });
                    } else {
                        const lostAmount = betAmount - slotResult.winAmount;
                        setMessage({ 
                            type: "info", 
                            text: `ハズレ... ${lostAmount}copia失いました` 
                        });
                    }

                    router.refresh();
                }, 1500);
            } else {
                if (spinIntervalRef.current) {
                    clearInterval(spinIntervalRef.current);
                }
                setIsAnimating(false);
                setMessage({ type: "error", text: result.error || "エラーが発生しました" });
            }
        });
    };

    useEffect(() => {
        return () => {
            if (spinIntervalRef.current) {
                clearInterval(spinIntervalRef.current);
            }
        };
    }, []);

    return (
        <div className="w-full max-w-2xl mx-auto p-4 bg-linear-to-b from-purple-900 via-red-900 to-yellow-900 rounded-2xl shadow-2xl">
            {/* ヘッダー */}
            <div className="text-center mb-4">
                <h1 className="text-3xl font-bold text-yellow-300 mb-1 drop-shadow-lg">🎰 HERMES SLOT 🎰</h1>
                <p className="text-white text-sm">あなたの運を試してみてください</p>
            </div>

            {/* 残高表示 */}
            <div className="bg-black bg-opacity-50 rounded-lg p-3 mb-4 border-4 border-yellow-400">
                <p className="text-yellow-300 text-lg font-bold text-center">
                    🏦 プロジェクト残高: <span className="text-xl">{projectBalance}</span> copia
                </p>
            </div>

            {/* リール */}
            <div className="bg-black rounded-lg p-4 mb-4 border-4 border-yellow-400 shadow-inner">
                <div className="flex justify-center gap-4 mb-3">
                    {[0, 1, 2].map((index) => (
                        <div
                            key={index}
                            className="w-20 h-24 bg-linear-to-b from-yellow-200 to-yellow-100 rounded-lg shadow-lg border-4 border-yellow-400 flex items-center justify-center"
                        >
                            <div className="text-5xl font-bold drop-shadow-lg">
                                {SYMBOLS[index === 0 ? animation.reel1 : index === 1 ? animation.reel2 : animation.reel3]}
                            </div>
                        </div>
                    ))}
                </div>

                {/* 結果表示 */}
                {result && (
                    <div className="text-center">
                        <p className="text-xl font-bold">
                            {result.matchType === "jackpot" && "🎉 JACKPOT! 🎉"}
                            {result.matchType === "three" && "✨ THREE MATCH! ✨"}
                            {result.matchType === "two" && "⭐ TWO MATCH! ⭐"}
                            {result.matchType === "none" && "ハズレ..."}
                        </p>
                    </div>
                )}
            </div>

            {/* ベット額入力 */}
            <div className="mb-4">
                <label className="text-white font-bold mb-1 block text-sm">ベット額:</label>
                <div className="flex gap-2">
                    <Input
                        type="number"
                        value={betAmount.toString()}
                        onChange={(e) => setBetAmount(parseInt(e.target.value) || 0)}
                        disabled={isSpinning || isAnimating}
                        className="text-white"
                        classNames={{
                            input: "bg-gray-800 text-yellow-300 font-bold",
                            inputWrapper: "border-2 border-yellow-400",
                        }}
                        placeholder="ベット額"
                    />
                    <Button
                        onPress={handleSpin}
                        isLoading={isSpinning || isAnimating}
                        isDisabled={isSpinning || isAnimating}
                        size="md"
                        className="bg-linear-to-r from-yellow-400 to-red-500 text-black font-bold px-6 hover:shadow-lg"
                    >
                        {isAnimating ? "中..." : "スピン"}
                    </Button>
                </div>
            </div>

            {/* メッセージ */}
            {message && (
                <div className={`p-3 rounded-lg text-center font-bold text-sm mb-3 ${
                    message.type === "error" ? "bg-red-900 text-red-300 border-2 border-red-400" :
                    message.type === "success" ? "bg-green-900 text-green-300 border-2 border-green-400" :
                    "bg-blue-900 text-blue-300 border-2 border-blue-400"
                }`}>
                    {message.text}
                </div>
            )}

            {/* 結果詳細 */}
            {result && (
                <div className="mt-6 bg-black bg-opacity-50 rounded-lg p-4 border-2 border-yellow-300">
                    <div className="text-white space-y-2 text-center">
                        <p>ベット額: <span className="text-yellow-300 font-bold">{result.betAmount}</span> copia</p>
                        <p>配当: <span className="text-green-300 font-bold">{result.winAmount}</span> copia</p>
                        <p>差額: <span className={result.winAmount >= result.betAmount ? "text-green-300" : "text-red-300"}>
                            {result.winAmount >= result.betAmount ? "+" : ""}{result.winAmount - result.betAmount}
                        </span> copia</p>
                    </div>
                    {result.billId && (
                        <div className="mt-3">
                            <Button
                                onPress={async () => {
                                    setMessage(null);
                                    const res = await finalizeSpin(result.billId as string, result.betAmount, result.winAmount);
                                    if (res.success && res.data) {
                                        setProjectBalance(res.data.projectBalanceAfter);
                                        setMessage({ type: "success", text: "支払い確認と配当処理が完了しました" });
                                        router.refresh();
                                    } else {
                                        setMessage({ type: "error", text: res.error || "支払い確認に失敗しました" });
                                    }
                                }}
                                size="sm"
                                className="mt-2 bg-blue-700"
                            >
                                支払い完了を登録
                            </Button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
