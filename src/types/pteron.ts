// Pteron API 型定義

export interface Project {
	id: string;
	name: string;
	balance: number;
}

export interface Transaction {
	id: string;
	amount: number;
	type: "TRANSFER" | "BILL_PAYMENT";
	user_id: string;
	user_name?: string;
	project_id: string;
	description?: string;
	created_at: string;
}

export interface CreateTransactionRequest {
	to_user: string;
	amount: number;
	description?: string;
	request_id?: string;
}

export interface Bill {
	id: string;
	amount: number;
	user_id: string;
	user_name?: string;
	description?: string;
	status: "PENDING" | "COMPLETED" | "REJECTED" | "FAILED";
	created_at: string;
}

export interface CreateBillRequest {
	target_user: string;
	amount: number;
	description?: string;
	success_url: string;
	cancel_url: string;
}

export interface CreateBillResponse {
	bill_id: string;
	payment_url: string;
	expires_at: string;
}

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
