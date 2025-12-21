import { SVGProps } from "react";

export type IconSvgProps = SVGProps<SVGSVGElement> & {
	size?: number;
};

// スロット関連の型定義
export type SlotSymbol = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9; // 10種類のシンボル

export interface SlotResult {
	reels: [SlotSymbol, SlotSymbol, SlotSymbol]; // 3リールの結果
	matchType: "none" | "two" | "three" | "jackpot"; // none: 当選なし, two: 2つ揃う, three: 3つ揃う, jackpot: 特別シンボル3つ
	betAmount: number;
	winAmount: number;
	userBalanceAfter: number;
	projectBalanceAfter: number;
	transactionId?: string;
	billId?: string;
	paymentUrl?: string;
}

export interface PteronError {
	message: string;
}

export interface PaginatedResponse<T> {
	items: T[];
	next_cursor?: string;
}
