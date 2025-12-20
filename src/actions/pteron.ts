"use server";

import { getUserInfo, sendPoints, createBill, PteronApiError } from "@/lib/pteron";
import { Project, Transaction, CreateBillResponse } from "@/types/pteron";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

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
		//  const project = await getProjectInfo();
        const project:Project = {
            id: "demo-project-id",
            name: "Demo Project",
            balance: 1000,}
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
	const targetUserId = process.env.PTERON_PROJECT_ID;
	
	if (!targetUserId) {
		return { success: false, error: "ユーザーが設定されていません" };
	}

	// 現在のURLを取得してコールバックURLを構築
	const headersList = await headers();
	const host = headersList.get("host") || "localhost:3000";
	const protocol = headersList.get("x-forwarded-proto") || "http";
	const baseUrl = `${protocol}://${host}`;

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
			return { success: false, error: error.message };
		}
		return { success: false, error: "請求の作成に失敗しました" };
	}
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

		const userInfo = await getUserInfo(userId);
		return { success: true, data: userInfo };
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
