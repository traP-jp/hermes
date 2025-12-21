"use server";

import { getUserInfo, sendPoints, createBill, PteronApiError, getProjectInfo, getProjectInfoById } from "@/lib/pteron";
import { Project, Transaction, CreateBillResponse, SlotResult } from "@/types/pteron";
import { revalidatePath, revalidateTag } from "next/cache";
import { headers } from "next/headers";

// スロット設定
const SLOT_CONFIG = {
	// 配当テーブル（掛け算）
	TWO_MATCH_MULTIPLIER: 2, // 2つ揃ったときの倍率
	THREE_MATCH_MULTIPLIER: 5, // 3つ揃ったときの倍率
	JACKPOT_SYMBOL: 0, // 特別シンボルのID
	JACKPOT_MULTIPLIER: 100, // ジャックポット倍率
} as const;

export interface ActionResult<T> {
	success: boolean;
	data?: T;
	error?: string;
}

/**
 * プロジェクト（自分）の情報を取得
 */
export async function fetchProjectInfo(): Promise<ActionResult<Project>> {
	try {
		const project = await getProjectInfo();

		return { success: true, data: project };
	} catch (error) {
		console.error("fetchProjectInfo error:", error);
		if (error instanceof PteronApiError) {
			return { success: false, error: `API Error (${error.statusCode}): ${error.message}` };
		}
		if (error instanceof Error) {
			return { success: false, error: error.message };
		}
		return { success: false, error: "プロジェクト情報の取得に失敗しました" };
	}
}

/**
 * 環境変数で指定されたユーザーに10ポイントを送金
 */
export async function givePoints(): Promise<ActionResult<Transaction>> {
	try {
		// リクエストユーザーの traP ID を取得（ヘッダーまたは環境変数から）
		const headersList = await headers();
		const toUser = headersList.get("X-Forwarded-User") || process.env.PTERON_USER_ID;

		if (!toUser) {
			return { success: false, error: "ユーザー情報が取得できません" };
		}

		const requestId = crypto.randomUUID();
		const transaction = await sendPoints(toUser, 10, "ポイント獲得ボタンから送金", requestId);

		// ページを再検証して最新のデータを表示
		revalidatePath("/");

		return { success: true, data: transaction };
	} catch (error) {
		if (error instanceof PteronApiError) {
			if (error.statusCode === 400) {
				return { success: false, error: "残高不足またはユーザーが見つかりません" };
			}
			if (error.statusCode === 409) {
				return { success: false, error: "重複したリクエストです" };
			}
			return { success: false, error: error.message };
		}
		return { success: false, error: "ポイント送金に失敗しました" };
	}
}

/**
 * ユーザーに10ポイントの請求を作成（ユーザーがプロジェクトに送金）
 */
export async function requestPoints(): Promise<ActionResult<CreateBillResponse>> {
	// 現在のURLを取得してコールバックURLを構築
	const headersList = await headers();
	const host = headersList.get("host") || "localhost:3000";
	const protocol = headersList.get("x-forwarded-proto") || "http";
	const baseUrl = `${protocol}://${host}`;

	// リクエストユーザーの traP ID を取得（ヘッダーまたは環境変数から）
	const targetUser = headersList.get("X-Forwarded-User") || process.env.PTERON_USER_ID;

	if (!targetUser) {
		return { success: false, error: "ユーザー情報が取得できません" };
	}

	try {
		const bill = await createBill(
			targetUser,
			10,
			`${baseUrl}/`, // 支払い完了時の戻り先
			`${baseUrl}/`, // キャンセル時の戻り先
			"ポイント送金ボタンから請求"
		);

		return { success: true, data: bill };
	} catch (error) {
		if (error instanceof PteronApiError) {
			if (error.statusCode === 400) {
				return { success: false, error: "ユーザーが見つからないか金額が不正です" };
			}
			return { success: false, error: error.message };
		}
		return { success: false, error: "請求の作成に失敗しました" };
	}
}

/**
 * プロジェクトの残高を取得（プロジェクト IDを使用）
 */
export async function fetchProjectBalance(): Promise<ActionResult<Project>> {
	try {
		const projectId = process.env.PTERON_PROJECT_ID;

		if (!projectId) {
			return { success: false, error: "プロジェクトIDが設定されていません" };
		}

		const projectInfo = await getProjectInfoById(projectId);

		return { success: true, data: projectInfo };
	} catch (error) {
		console.error("fetchProjectBalance error:", error);
		if (error instanceof PteronApiError) {
			return { success: false, error: `API Error (${error.statusCode}): ${error.message}` };
		}
		if (error instanceof Error) {
			return { success: false, error: error.message };
		}
		return { success: false, error: "プロジェクト残高の取得に失敗しました" };
	}
}

/**
 * スロットを回す
 */
export async function spinSlot(betAmount: number): Promise<ActionResult<SlotResult>> {
	try {
		const headersList = await headers();
		const userId = headersList.get("X-Forwarded-User") || "unknown";

		// ユーザー情報とプロジェクト情報を取得
		const userInfo = await getUserInfo(userId);
		const projectInfo = await getProjectInfo();

		// スロット結果をシミュレート
		const reel1 = Math.floor(Math.random() * 10) as 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
		const reel2 = Math.floor(Math.random() * 10) as 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
		const reel3 = Math.floor(Math.random() * 10) as 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

		// 勝敗を判定
		let matchType: "none" | "two" | "three" | "jackpot" = "none";
		if (reel1 === reel2 && reel2 === reel3 && reel1 === SLOT_CONFIG.JACKPOT_SYMBOL) {
			matchType = "jackpot";
		} else if (reel1 === reel2 && reel2 === reel3) {
			matchType = "three";
		} else if (reel1 === reel2 || reel2 === reel3 || reel1 === reel3) {
			matchType = "two";
		}

		// 配当を計算
		let winAmount = 0;
		switch (matchType) {
			case "jackpot":
				winAmount = betAmount * SLOT_CONFIG.JACKPOT_MULTIPLIER;
				break;
			case "three":
				winAmount = betAmount * SLOT_CONFIG.THREE_MATCH_MULTIPLIER;
				break;
			case "two":
				winAmount = betAmount * SLOT_CONFIG.TWO_MATCH_MULTIPLIER;
				break;
			case "none":
			default:
				winAmount = 0;
		}

		// ユーザーが負けた場合、プロジェクトの残高がマイナスにならないようにする
		const userLoss = betAmount - winAmount;
		const actualUserLoss = Math.min(Math.max(userLoss, 0), projectInfo.balance);
		const actualReturnAmount = betAmount - actualUserLoss;

		// 余裕があればページを再検証
		revalidatePath("/");
		revalidateTag("project-balance");

		// 最新のプロジェクト残高を再取得
		const updatedProjectInfo = await getProjectInfo();

		return {
			success: true,
			data: {
				reels: [reel1, reel2, reel3],
				matchType,
				betAmount,
				winAmount: winAmount,
				userBalanceAfter: userInfo.balance - betAmount + actualReturnAmount,
				projectBalanceAfter: updatedProjectInfo.balance,
			},
		};
	} catch (error) {
		console.error("spinSlot error:", error);
		if (error instanceof PteronApiError) {
			return { success: false, error: `API Error (${error.statusCode}): ${error.message}` };
		}
		if (error instanceof Error) {
			return { success: false, error: error.message };
		}
		return { success: false, error: "スロット処理に失敗しました" };
	}
}
