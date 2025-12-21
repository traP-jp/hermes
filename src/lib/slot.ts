// スロット関連のユーティリティ関数

const SLOT_CONFIG = {
	// 配当テーブル（掛け算）
	TWO_MATCH_MULTIPLIER: 2, // 2つ揃ったときの倍率
	THREE_MATCH_MULTIPLIER: 5, // 3つ揃ったときの倍率
	JACKPOT_SYMBOL: 0, // 特別シンボルのID
	JACKPOT_MULTIPLIER: 100, // ジャックポット倍率
} as const;

/**
 * ベット額と勝敗から配当を計算
 */
export function calculateWinAmount(
	betAmount: number,
	matchType: "none" | "two" | "three" | "jackpot"
): number {
	switch (matchType) {
		case "jackpot":
			return betAmount * SLOT_CONFIG.JACKPOT_MULTIPLIER;
		case "three":
			return betAmount * SLOT_CONFIG.THREE_MATCH_MULTIPLIER;
		case "two":
			return betAmount * SLOT_CONFIG.TWO_MATCH_MULTIPLIER;
		case "none":
		default:
			return 0;
	}
}
