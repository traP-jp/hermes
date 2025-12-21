// Pteron API クライアント

import {
	Project,
	Transaction,
	CreateTransactionRequest,
	CreateBillRequest,
	CreateBillResponse,
	Bill,
	PteronError,
} from "@/types/pteron";

const PTERON_API_URL = process.env.PTERON_API_URL || "https://pteron.trap.show/api/v1";
const PTERON_ACCESS_TOKEN = process.env.PTERON_ACCESS_TOKEN;

class PteronApiError extends Error {
	constructor(
		public statusCode: number,
		message: string
	) {
		super(message);
		this.name = "PteronApiError";
	}
}

async function pteronFetch<T>(
	endpoint: string,
	options: RequestInit = {}
): Promise<T> {
	if (!PTERON_ACCESS_TOKEN) {
		throw new Error("PTERON_ACCESS_TOKEN is not configured");
	}

	const url = `${PTERON_API_URL}${endpoint}`;
	console.log(`[pteronFetch] Calling ${url}`);
	
	const response = await fetch(url, {
		...options,
		headers: {
			"Content-Type": "application/json",
			Authorization: `Bearer ${PTERON_ACCESS_TOKEN}`,
			...options.headers,
		},
		cache: "no-store",
	});

	if (!response.ok) {
		const errorText = await response.text();
		console.error(`[pteronFetch] Error ${response.status}: ${errorText}`);
		
		let error: PteronError;
		try {
			error = JSON.parse(errorText);
		} catch {
			error = { message: errorText || "Unknown error" };
		}
		throw new PteronApiError(response.status, error.message);
	}

	// 204 No Content の場合は空オブジェクトを返す
	if (response.status === 204) {
		return {} as T;
	}

	return response.json();
}

/**
 * 自プロジェクトの情報を取得
 */
export async function getProjectInfo(): Promise<Project> {
	return pteronFetch<Project>("/me");
}

/**
 * ユーザーの情報を取得（traQ IDでヘッダーを上書き）
 */
export async function getUserInfo(userId: string): Promise<Project> {
	if (!PTERON_ACCESS_TOKEN) {
		throw new Error("PTERON_ACCESS_TOKEN is not configured");
	}

	const url = `${PTERON_API_URL}/me`;
	console.log(`[getUserInfo] Calling ${url} with userId: ${userId}`);
	
	const response = await fetch(url, {
		method: "GET",
		headers: {
			"Content-Type": "application/json",
			"Authorization": `Bearer ${PTERON_ACCESS_TOKEN}`,
			"X-Forwarded-User": userId,
		},
		cache: "no-store",
	});

	if (!response.ok) {
		const errorText = await response.text();
		console.error(`[getUserInfo] Error ${response.status}: ${errorText}`);
		
		let error: PteronError;
		try {
			error = JSON.parse(errorText);
		} catch {
			error = { message: errorText || "Unknown error" };
		}
		throw new PteronApiError(response.status, error.message);
	}

	return response.json();
}

/**
 * プロジェクトの情報を取得（プロジェクト IDでヘッダーを上書き）
 */
export async function getProjectInfoById(projectId: string): Promise<Project> {
	if (!PTERON_ACCESS_TOKEN) {
		throw new Error("PTERON_ACCESS_TOKEN is not configured");
	}

	const url = `${PTERON_API_URL}/me`;
	console.log(`[getProjectInfoById] Calling ${url} with projectId: ${projectId}`);
	
	const response = await fetch(url, {
		method: "GET",
		headers: {
			"Content-Type": "application/json",
			"Authorization": `Bearer ${PTERON_ACCESS_TOKEN}`,
			"X-Forwarded-User": projectId,
		},
		cache: "no-store",
	});

	if (!response.ok) {
		const errorText = await response.text();
		console.error(`[getProjectInfoById] Error ${response.status}: ${errorText}`);
		
		let error: PteronError;
		try {
			error = JSON.parse(errorText);
		} catch {
			error = { message: errorText || "Unknown error" };
		}
		throw new PteronApiError(response.status, error.message);
	}

	return response.json();
}

/**
 * ユーザーへポイントを送金する
 */
export async function sendPoints(
	toUser: string,
	amount: number,
	description?: string,
	requestId?: string,
	fromUser?: string
): Promise<Transaction> {
	const body: CreateTransactionRequest = {
		to_user: toUser,
		amount,
		description,
		request_id: requestId,
	};

	const headers = fromUser ? { "X-Forwarded-User": fromUser } : undefined;

	return pteronFetch<Transaction>("/transactions", {
		method: "POST",
		body: JSON.stringify(body),
		headers,
	});
}

/**
 * ユーザーへの請求を作成する（ユーザーがプロジェクトに送金）
 */
export async function createBill(
	targetUser: string,
	amount: number,
	successUrl: string,
	cancelUrl: string,
	description?: string
): Promise<CreateBillResponse> {
	if (!PTERON_ACCESS_TOKEN) {
		throw new Error("PTERON_ACCESS_TOKEN is not configured");
	}

	const body: CreateBillRequest = {
		target_user: targetUser,
		amount,
		success_url: successUrl,
		cancel_url: cancelUrl,
		description,
	};

	const url = `${PTERON_API_URL}/bills`;
	console.log(`[createBill] POST ${url}`, {
		targetUser,
		amount,
		successUrl,
		cancelUrl,
		description,
	});

	const response = await fetch(url, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"Authorization": `Bearer ${PTERON_ACCESS_TOKEN}`,
		},
		body: JSON.stringify(body),
		cache: "no-store",
	});

	if (!response.ok) {
		const errorText = await response.text();
		console.error(`[createBill] Error ${response.status}: ${errorText}`);
		let error: PteronError;
		try {
			error = JSON.parse(errorText);
		} catch {
			error = { message: errorText || "Unknown error" };
		}
		throw new PteronApiError(response.status, error.message);
	}

	const responseData = await response.json();
	console.log(`[createBill] Success:`, responseData);
	return responseData;
}

/**
 * 請求情報を取得
 */
export async function getBillById(billId: string): Promise<Bill> {
	if (!PTERON_ACCESS_TOKEN) {
		throw new Error("PTERON_ACCESS_TOKEN is not configured");
	}

	const url = `${PTERON_API_URL}/bills/${billId}`;
	console.log(`[getBillById] Calling ${url}`);

	const response = await fetch(url, {
		method: "GET",
		headers: {
			"Content-Type": "application/json",
			"Authorization": `Bearer ${PTERON_ACCESS_TOKEN}`,
		},
		cache: "no-store",
	});

	if (!response.ok) {
		const errorText = await response.text();
		console.error(`[getBillById] Error ${response.status}: ${errorText}`);
		let error: PteronError;
		try {
			error = JSON.parse(errorText);
		} catch {
			error = { message: errorText || "Unknown error" };
		}
		throw new PteronApiError(response.status, error.message);
	}

	return response.json();
}

export { PteronApiError };
