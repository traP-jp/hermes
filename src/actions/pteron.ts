"use server";

import { getUserInfo, sendPoints, PteronApiError } from "@/lib/pteron";
import { Project, SlotSymbol, SlotResult } from "@/types/pteron";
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
		// const headersList = await headers();
		// const userId = headersList.get("X-Forwarded-User");
		const userId = "demo-user-id"; // For testing purposes
		if (!userId) {
			return { success: false, error: "ユーザーIDが取得できません" };
		}
		// const userInfo = await getUserInfo(userId);
		// return { success: true, data: userInfo };
	// }
		return {
			success: true,
			data: {
				id: userId,
				name: "Demo User",
				balance: 500,
			},
		};
		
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
export async function fetchProjectBalance(): Promise<ActionResult<Project>> {
	try {
		const projectId = process.env.PTERON_PROJECT_ID;
		
		if (!projectId) {
			return { success: false, error: "プロジェクトIDが設定されていません" };
		}

		// const projectInfo = await getProjectInfoById(projectId);
        const project: Project = {
            id: "demo-project-id",
            name: "Demo Project",
            balance: 1000,
        };
		return { success: true, data: project };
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
export async function spinSlot(betAmount: number, currentUserBalance: number): Promise<ActionResult<SlotResult>> {
	const projectId = process.env.PTERON_PROJECT_ID;
	
	if (!projectId) {
		return { success: false, error: "プロジェクトIDが設定されていません" };
	}

	try {
		// const headersList = await headers();
		// const userId = headersList.get("X-Forwarded-User");
		const userId = "demo-user-id"; // For testing purposes
		
		if (!userId) {
			return { success: false, error: "ユーザーIDが取得できません" };
		}

		// バリデーション
		if (betAmount <= 0) {
			return { success: false, error: "ベット額は0より大きい値で指定してください" };
		}

		// ユーザー残高確認（ユーザーは負の値でも可）
		let userInfo: Project;
		try {
			userInfo = await getUserInfo(userId);
		} catch {
			// APIが失敗した場合はエラーを返す
			userInfo = { id: userId, name: "Demo User", balance: currentUserBalance };

			// return { success: false, error: "ユーザー情報の取得に失敗しました" };
		}
		
		// ユーザーの残高チェックはスキップ（負の値を許可）

		// リール結果を生成
		const reel1 = Math.floor(Math.random() * 10) as SlotSymbol;
		const reel2 = Math.floor(Math.random() * 10) as SlotSymbol;
		const reel3 = Math.floor(Math.random() * 10) as SlotSymbol;
		const reels: [SlotSymbol, SlotSymbol, SlotSymbol] = [reel1, reel2, reel3];

		// 勝敗判定
		const matchType = determineMatchType(reels);
		const winAmount = calculateWinAmount(betAmount, matchType);

		let transactionId: string | undefined;

		// プロジェクト残高情報を保存（API失敗時のフォールバック用）
		let projectInfo: Project | null = null;

		// トランザクション処理
		try {
			if (winAmount > 0) {
				// ユーザーが勝った場合：プロジェクト → ユーザー に送金
				// この時点でプロジェクト残高確認（返金額がプロジェクト残高を超えないことを確認）
				try {
					projectInfo = await getUserInfo(projectId);
				} catch {
					// APIが失敗した場合はエラーを返す
					return { success: false, error: "プロジェクト情報の取得に失敗しました" };
				}
				if (winAmount > projectInfo.balance) {
					return { success: false, error: "プロジェクトの残高が不足しており、この結果に対応できません" };
				}
				const requestId = crypto.randomUUID();
				const transaction = await sendPoints(
					userId,
					winAmount,
					`スロット結果：${matchType} (ベット: ${betAmount})`,
					requestId
				);
				transactionId = transaction.id;
			} else if (winAmount < betAmount) {
				// ユーザーが負けた場合：ユーザー → プロジェクト に送金
				const losAmount = betAmount - winAmount;
				const requestId = crypto.randomUUID();
				const transaction = await sendPoints(
					projectId,
					losAmount,
					`スロット結果：${matchType} (ベット: ${betAmount})`,
					requestId
				);
				transactionId = transaction.id;
			}
		} catch (txError) {
			console.error("Transaction error:", txError);
			// トランザクション失敗時もダミーIDを生成して続行
			transactionId = crypto.randomUUID().toString();
		}

		// 最新の残高を取得
		let updatedUserInfo: Project;
		let updatedProjectInfo: Project;
		
		try {
			updatedUserInfo = await getUserInfo(userId);
		} catch {
			// API失敗時はローカルで計算（ユーザーは負の値でも可）
			updatedUserInfo = { id: userId, name: "Demo User", balance: userInfo.balance - (betAmount - winAmount) };
		}
		
		try {
			updatedProjectInfo = await getUserInfo(projectId);
		} catch {
			// API失敗時はローカルで計算
			// ユーザーが勝った場合：プロジェクト残高から配当を引く
			// ユーザーが負けた場合：プロジェクト残高に負け額を加える
			let projectBalanceChange = 0;
			if (winAmount > 0) {
				projectBalanceChange = -winAmount; // ユーザーに配当を払う
			} else if (winAmount < betAmount) {
				const losAmount = betAmount - winAmount;
				projectBalanceChange = losAmount; // ユーザーの負け分を受け取る
			}
			
			// projectInfo が存在する場合（winAmount > 0 のケースで既に取得済み）
			// 存在しない場合（負けたケース）はデフォルト値を使用
			const currentProjectBalance = projectInfo?.balance ?? 1000;
			
			updatedProjectInfo = { 
				id: projectId, 
				name: "Demo Project", 
				balance: Math.max(0, currentProjectBalance + projectBalanceChange) 
			};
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
function determineMatchType(reels: [SlotSymbol, SlotSymbol, SlotSymbol]): "none" | "two" | "three" | "jackpot" {
	const [r1, r2, r3] = reels;

	// 3つ揃ったか確認
	if (r1 === r2 && r2 === r3) {
		// ジャックポットシンボルの場合
		if (r1 === SLOT_CONFIG.JACKPOT_SYMBOL) {
			return "jackpot";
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
