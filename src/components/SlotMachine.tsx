"use client";

import { useState, useTransition, useRef, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@heroui/button";
import { Input } from "@heroui/input";
import { requestBet, finalizeSpin } from "@/actions/pteron";
import { SlotResult } from "@/types";

// シンボルの絵文字マッピング
const SYMBOLS = ["🍒", "🍊", "🍋", "🍌", "🍉", "⭐", "💎", "🎁", "🎰", "👑"];

// ステップの型定義
type GameStep = "bet" | "spinning" | "result";

interface ReelAnimation {
	reel1: number;
	reel2: number;
	reel3: number;
}

export function SlotMachine({ projectBalance: initialProjectBalance }: { projectBalance: number }) {
	const router = useRouter();
	const searchParams = useSearchParams();

	// ステップ管理
	const [step, setStep] = useState<GameStep>("bet");

	// ゲーム状態
	const [betAmount, setBetAmount] = useState<number>(10);
	const [projectBalance, setProjectBalance] = useState(initialProjectBalance);
	const [result, setResult] = useState<SlotResult | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [isProcessing, startProcessing] = useTransition();

	// アニメーション状態
	const [animation, setAnimation] = useState<ReelAnimation>({
		reel1: 0,
		reel2: 0,
		reel3: 0,
	});
	const spinIntervalRef = useRef<NodeJS.Timeout | null>(null);
	const stoppedReelsRef = useRef<boolean[]>([false, false, false]);
	const processedBillIdRef = useRef<string | null>(null);

	// アニメーションループを開始
	const startAnimation = () => {
		if (spinIntervalRef.current) {
			clearInterval(spinIntervalRef.current);
		}
		stoppedReelsRef.current = [false, false, false];
		setAnimation({ reel1: 0, reel2: 0, reel3: 0 });

		spinIntervalRef.current = setInterval(() => {
			setAnimation(prev => ({
				reel1: (prev.reel1 + 1) % 10,
				reel2: (prev.reel2 + 1) % 10,
				reel3: (prev.reel3 + 1) % 10,
			}));
		}, 50);
	};

	// 特定のリールを停止
	const stopReel = (reelIndex: number, finalSymbol: number) => {
		if (stoppedReelsRef.current[reelIndex]) return;
		stoppedReelsRef.current[reelIndex] = true;

		setAnimation(prev => ({
			...prev,
			[`reel${reelIndex + 1}`]: finalSymbol,
		}));
	};

	// ベットして決済ページへ移動
	const handleBet = () => {
		if (betAmount <= 0) {
			setError("ベット額は0より大きい値を入力してください");
			return;
		}

		setError(null);

		startProcessing(async () => {
			const result = await requestBet(betAmount);

			if (result.success && result.data) {
				const betData = result.data;

				localStorage.setItem(
					`bet_data_${betData.billId}`,
					JSON.stringify({
						billId: betData.billId,
						betAmount: betData.betAmount,
					})
				);

				window.location.href = betData.paymentUrl;
			} else {
				setError(result.error || "エラーが発生しました");
			}
		});
	};

	// もう一度プレイ
	const handlePlayAgain = () => {
		setResult(null);
		setStep("bet");
	};

	// クリーンアップ
	useEffect(() => {
		return () => {
			if (spinIntervalRef.current) {
				clearInterval(spinIntervalRef.current);
			}
		};
	}, []);

	// 決済完了後の処理
	useEffect(() => {
		// Pteronからのリダイレクト: ?billId=XXX&status=success/failed/declined
		const billId = searchParams.get("billId");
		const status = searchParams.get("status");

		if (billId && billId !== processedBillIdRef.current) {
			console.log("Payment redirect received:", { billId, status });
			processedBillIdRef.current = billId;

			const newUrl = window.location.pathname;
			window.history.replaceState({}, "", newUrl);

			// status=success の場合のみスロットを回す
			if (status !== "success") {
				setError(
					status === "declined"
						? "決済がキャンセルされました"
						: "決済に失敗しました"
				);
				return;
			}

			const savedBetData = localStorage.getItem(`bet_data_${billId}`);
			if (savedBetData) {
				const betData = JSON.parse(savedBetData) as { billId: string; betAmount: number };

				// スピン画面に移動
				setStep("spinning");
				startAnimation();

				// 結果を取得
				const processResult = async () => {
					const finalizeResult = await finalizeSpin(billId, betData.betAmount);

					if (finalizeResult.success && finalizeResult.data) {
						const slotData = finalizeResult.data;

						// リールを順番に停止
						setTimeout(() => stopReel(0, slotData.reels[0]), 800);
						setTimeout(() => stopReel(1, slotData.reels[1]), 1400);
						setTimeout(() => {
							stopReel(2, slotData.reels[2]);

							if (spinIntervalRef.current) {
								clearInterval(spinIntervalRef.current);
							}

							// 結果画面に移動
							setTimeout(() => {
								setResult(slotData);
								setProjectBalance(slotData.projectBalanceAfter);
								setStep("result");
								localStorage.removeItem(`bet_data_${billId}`);
								router.refresh();
							}, 500);
						}, 2000);
					} else {
						if (spinIntervalRef.current) {
							clearInterval(spinIntervalRef.current);
						}
						setError(finalizeResult.error || "決済完了処理に失敗しました");
						setStep("bet");
					}
				};

				processResult();
			} else {
				setError("ベット情報が見つかりませんでした。もう一度お試しください。");
			}
		}
	}, [searchParams, router]);

	// リール表示コンポーネント
	const ReelDisplay = ({ showResult = false }: { showResult?: boolean }) => (
		<div className="flex justify-center gap-4">
			{[0, 1, 2].map(index => (
				<div
					key={index}
					className="w-24 h-28 bg-gradient-to-b from-yellow-200 to-yellow-100 rounded-xl shadow-lg border-4 border-yellow-400 flex items-center justify-center"
				>
					<div className="text-6xl font-bold drop-shadow-lg">
						{showResult && result
							? SYMBOLS[result.reels[index]]
							: SYMBOLS[
									index === 0
										? animation.reel1
										: index === 1
											? animation.reel2
											: animation.reel3
								]}
					</div>
				</div>
			))}
		</div>
	);

	return (
		<div className="w-full max-w-2xl mx-auto p-6 bg-gradient-to-b from-purple-900 via-red-900 to-yellow-900 rounded-2xl shadow-2xl min-h-[500px]">
			{/* ヘッダー */}
			<div className="text-center mb-6">
				<h1 className="text-4xl font-bold text-yellow-300 mb-2 drop-shadow-lg">
					🎰 HERMES SLOT 🎰
				</h1>
				<div className="bg-black/50 rounded-lg p-2 inline-block">
					<p className="text-yellow-300 font-bold">
						🏦 残高: <span className="text-2xl">{projectBalance}</span> copia
					</p>
				</div>
			</div>

			{/* === ステップ1: ベット画面 === */}
			{step === "bet" && (
				<div className="space-y-6">
					{/* リール（静止状態） */}
					<div className="bg-black rounded-xl p-6 border-4 border-yellow-400">
						<ReelDisplay />
					</div>

					{/* ベット入力 */}
					<div className="bg-black/50 rounded-xl p-6 border-2 border-yellow-400">
						<h2 className="text-xl font-bold text-yellow-300 mb-4 text-center">
							💰 ベット額を入力
						</h2>
						<div className="flex flex-col gap-4">
							<div className="flex gap-2 justify-center">
								{[10, 50, 100, 500].map(amount => (
									<Button
										key={amount}
										size="sm"
										variant={betAmount === amount ? "solid" : "bordered"}
										className={`${
											betAmount === amount
												? "bg-yellow-500 text-black"
												: "border-yellow-400 text-yellow-300"
										}`}
										onPress={() => setBetAmount(amount)}
									>
										{amount}
									</Button>
								))}
							</div>
							<div className="flex gap-2 items-center justify-center">
								<Input
									type="number"
									value={betAmount.toString()}
									onChange={e => setBetAmount(parseInt(e.target.value) || 0)}
									className="max-w-[150px]"
									classNames={{
										input: "bg-gray-800 text-yellow-300 font-bold text-center text-xl",
										inputWrapper: "border-2 border-yellow-400",
									}}
								/>
								<span className="text-yellow-300 font-bold">copia</span>
							</div>
							<Button
								onPress={handleBet}
								isLoading={isProcessing}
								size="lg"
								className="bg-gradient-to-r from-green-500 to-emerald-600 text-white font-bold text-xl py-6 shadow-lg hover:shadow-xl transition-all"
							>
								💳 ベットして決済へ
							</Button>
						</div>
					</div>

					{/* エラー表示 */}
					{error && (
						<div className="bg-red-900/80 border-2 border-red-400 rounded-lg p-4 text-center">
							<p className="text-red-300 font-bold">{error}</p>
						</div>
					)}
				</div>
			)}

			{/* === ステップ2: スピン中 === */}
			{step === "spinning" && (
				<div className="space-y-6">
					<div className="bg-black rounded-xl p-6 border-4 border-yellow-400">
						<ReelDisplay />
					</div>
					<div className="text-center">
						<p className="text-2xl text-yellow-300 font-bold animate-pulse">
							🎲 スピン中... 🎲
						</p>
					</div>
				</div>
			)}

			{/* === ステップ3: 結果画面 === */}
			{step === "result" && result && (
				<div className="space-y-6">
					{/* 結果リール */}
					<div className="bg-black rounded-xl p-6 border-4 border-yellow-400">
						<ReelDisplay showResult />
					</div>

					{/* 結果表示 */}
					<div
						className={`rounded-xl p-8 text-center border-4 ${
							result.winAmount > 0
								? "bg-gradient-to-b from-green-800 to-green-900 border-green-400"
								: "bg-gradient-to-b from-gray-800 to-gray-900 border-gray-500"
						}`}
					>
						{result.winAmount > 0 ? (
							<>
								<p className="text-5xl mb-4">
									{result.matchType === "jackpot" && "🎉🎊🎉"}
									{result.matchType === "three" && "✨🎊✨"}
									{result.matchType === "two" && "⭐✨⭐"}
								</p>
								<p className="text-3xl font-bold text-green-300 mb-2">
									{result.matchType === "jackpot" && "JACKPOT!!!"}
									{result.matchType === "three" && "3つ揃った！"}
									{result.matchType === "two" && "2つ揃った！"}
								</p>
								<p className="text-5xl font-bold text-yellow-300 mb-4">
									+{result.winAmount} copia
								</p>
								<p className="text-lg text-green-200">
									利益:{" "}
									<span className="font-bold">
										+{result.winAmount - result.betAmount}
									</span>{" "}
									copia
								</p>
							</>
						) : (
							<>
								<p className="text-5xl mb-4">😢</p>
								<p className="text-3xl font-bold text-gray-300 mb-2">ハズレ...</p>
								<p className="text-4xl font-bold text-red-400 mb-4">
									-{result.betAmount} copia
								</p>
							</>
						)}
					</div>

					{/* 詳細 */}
					<div className="bg-black/50 rounded-lg p-4 border border-yellow-400/50">
						<div className="flex justify-around text-center">
							<div>
								<p className="text-gray-400 text-sm">ベット額</p>
								<p className="text-yellow-300 font-bold text-xl">
									{result.betAmount}
								</p>
							</div>
							<div>
								<p className="text-gray-400 text-sm">配当</p>
								<p className="text-green-300 font-bold text-xl">
									{result.winAmount}
								</p>
							</div>
							<div>
								<p className="text-gray-400 text-sm">収支</p>
								<p
									className={`font-bold text-xl ${result.winAmount >= result.betAmount ? "text-green-400" : "text-red-400"}`}
								>
									{result.winAmount >= result.betAmount ? "+" : ""}
									{result.winAmount - result.betAmount}
								</p>
							</div>
						</div>
					</div>

					{/* もう一度プレイ */}
					<Button
						onPress={handlePlayAgain}
						size="lg"
						className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 text-black font-bold text-xl py-6 shadow-lg"
					>
						🔄 もう一度プレイ
					</Button>
				</div>
			)}
		</div>
	);
}
