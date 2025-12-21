"use server";

import { getUserInfo, sendPoints, createBill, PteronApiError, getProjectInfo } from "@/lib/pteron";
import { Project, Transaction, CreateBillResponse } from "@/types/pteron";
import { revalidatePath } from "next/cache";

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
 * ユーザーの残高を取得（traQ IDを使用）
 */
export async function fetchUserBalance(): Promise<ActionResult<Project>> {
	try {
		const project = await getProjectInfo();
		return { success: true, data: project };
	} catch (error) {
		console.error("fetchUserBalance error:", error);
		if (error instanceof PteronApiError) {
			return { success: false, error: `API Error (${error.statusCode}): ${error.message}` };
		}
		if (error instanceof Error) {
			return { success: false, error: error.message };
		}
		return { success: false, error: "ユーザー残高の取得に失敗しました" };
	}
}

/**
 * プロジェクトの残高を取得（プロジェクト IDを使用）
 */
export async function givePoints(): Promise<ActionResult<Transaction>> {
	const targetUserId = process.env.PTERON_TARGET_USER_ID;

	if (!targetUserId) {
		return { success: false, error: "送金先ユーザーが設定されていません" };
	}

	try {
		const requestId = crypto.randomUUID();
		const transaction = await sendPoints(
			targetUserId,
			10,
			"ポイント獲得ボタンから送金",
			requestId
		);

		// ページを再検証して最新のデータを表示
		revalidatePath("/");

		return { success: true, data: transaction };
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
 * @param betAmount ユーザーがかけるcopia
 * @param currentUserBalance ユーザーの現在の残高
 */
export async function requestPoints(): Promise<ActionResult<CreateBillResponse>> {
	const targetUserId = process.env.PTERON_PROJECT_ID;

	if (!targetUserId) {
		return { success: false, error: "ユーザーが設定されていません" };
	}

	try {
		const bill = await createBill(
			targetUserId,
			10,
			`${baseUrl}/?payment=success`,
			`${baseUrl}/?payment=cancel`,
			"ポイント送金ボタンから請求"
		);

		return { success: true, data: bill };
	} catch (error) {
		if (error instanceof PteronApiError) {
			if (error.statusCode === 400) {
				return { success: false, error: "ユーザーが見つからないか金額が不正です" };
			}
		} catch (txError) {
			console.error("Transaction error:", txError);
			// トランザクション失敗時もダミーIDを生成して続行
			transactionId = crypto.randomUUID().toString();
		}

/**
 * ユーザーの残高を取得（traQ IDを使用）
 */
export async function fetchUserBalance(): Promise<ActionResult<Project>> {
	try {
		const headersList = await headers();
		const userId = headersList.get("X-Forwarded-User");

		if (!userId) {
			return { success: false, error: "ユーザーIDが取得できません" };
		}

		// ページを再検証
		revalidatePath("/");

		return {
			success: true,
			data: {
				reels,
				matchType,
				betAmount,
				winAmount,
				userBalanceAfter: updatedUserInfo.balance,
				projectBalanceAfter: updatedProjectInfo.balance,
				transactionId,
			},
		};
	} catch (error) {
		if (error instanceof PteronApiError) {
			return { success: false, error: `API Error (${error.statusCode}): ${error.message}` };
		}
		if (error instanceof Error) {
			return { success: false, error: error.message };
		}
		return { success: false, error: "スロット処理に失敗しました" };
	}
}

/**
 * リールの結果から勝敗を判定
 */
export async function fetchProjectBalance(): Promise<ActionResult<Project>> {
	try {
		const projectId = process.env.PTERON_PROJECT_ID;

		if (!projectId) {
			return { success: false, error: "プロジェクトIDが設定されていません" };
		}

		const projectInfo = await getProjectInfo();
		return { success: true, data: projectInfo };
	} catch (error) {
		console.error("fetchProjectBalance error:", error);
		if (error instanceof PteronApiError) {
			return { success: false, error: `API Error (${error.statusCode}): ${error.message}` };
		}
		return "three";
	}

	// 2つ揃ったか確認
	if (r1 === r2 || r2 === r3 || r1 === r3) {
		return "two";
	}

	return "none";
}

/**
 * ベット額と勝敗から配当を計算
 */
function calculateWinAmount(betAmount: number, matchType: "none" | "two" | "three" | "jackpot"): number {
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
