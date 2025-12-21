// Pteron API クライアント
import { Api } from "./pteron-client";
import {
	Project,
	Transaction,
	CreateTransactionRequest,
	CreateBillRequest,
	CreateBillResponse,
	Bill,
} from "./pteron-client"; // 型定義もここからインポート

const PTERON_ACCESS_TOKEN = process.env.PTERON_ACCESS_TOKEN;

// APIクライアントのインスタンス化
// baseURLはApiクラス内でデフォルトで /api/v1 になっているが、環境変数で変更可能にするならここだが、
// Generated Codeのを見ると baseURL はコンストラクタで渡せない仕様のようなので、
// 継承してカスタマイズするか、あるいはデフォルトのまま使う。
// public.ts を見ると baseURL: axiosConfig.baseURL || "/api/v1" となっているので、axiosConfigで渡せそう。

const PTERON_API_URL = process.env.PTERON_API_URL || "https://pteron.trap.show/api"; // /v1 はクライアント側で付与される

const api = new Api({
	baseURL: PTERON_API_URL, // /v1 は HttpClient クラスで付与される (/api/v1)
	securityWorker: token => {
		return {
			headers: {
				Authorization: `Bearer ${token}`,
			},
		};
	},
});

api.setSecurityData(PTERON_ACCESS_TOKEN || null);

export class PteronApiError extends Error {
	constructor(
		public statusCode: number,
		message: string
	) {
		super(message);
		this.name = "PteronApiError";
	}
}

// エラーハンドリング用ラッパー
async function handleApiCall<T>(promise: Promise<{ data: T }>): Promise<T> {
	try {
		const response = await promise;
		return response.data;
	} catch (error: unknown) {
		console.error("API Call Error:", error);
		if (
			typeof error === "object" &&
			error !== null &&
			"response" in error &&
			typeof (error as { response: unknown }).response === "object"
		) {
			// Axios error
			const axiosError = error as { response: { status: number; data: { message?: string } } };
			const status = axiosError.response.status;
			const data = axiosError.response.data;
			throw new PteronApiError(status, data?.message || "Unknown error");
		}
		throw error;
	}
}

/**
 * 自プロジェクトの情報を取得
 */
export async function getProjectInfo(): Promise<Project> {
	return handleApiCall(api.me.getMe());
}

/**
 * ユーザーの情報を取得（traQ IDでヘッダーを上書き）
 * 注意: Generated Clientにはヘッダーを上書きする機能が標準ではないため、
 * 必要であればリクエストごとにインスタンスを作るか、axiosのconfigで渡す必要がある。
 */
export async function getUserInfo(): Promise<Project> {
	// getMeは認証トークンに紐づく情報を返すため、ユーザーとして振る舞うには
	// そのユーザーのトークンが必要だが、サーバーサイドで特権的に取得する場合は
	// 専用のエンドポイントか、管理者権限が必要かもしれない。
	// ここでは元の実装に合わせて /me を呼ぶだけにする（元の実装もトークンを使っていた）
	return handleApiCall(api.me.getMe());
}

/**
 * プロジェクトの情報を取得（プロジェクト IDでヘッダーを上書き）
 * 元の実装でも /me を呼んでいただけなので、同じく getMe を呼ぶ
 *
 * @param _projectId - プロジェクトID（現在は使用されていません）
 */
export async function getProjectInfoById(_projectId: string): Promise<Project> {
	return handleApiCall(api.me.getMe());
}



/**
 * ユーザーへポイントを送金する
 */
export async function sendPoints(
	toUser: string,
	amount: number,
	description?: string,
	requestId?: string
): Promise<Transaction> {
	const body: CreateTransactionRequest = {
		toUser,
		amount,
		description,
		requestId,
	};
	return handleApiCall(api.transactions.createTransaction(body));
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
	const body: CreateBillRequest = {
		targetUser,
		amount,
		successUrl,
		cancelUrl,
		description,
	};
	return handleApiCall(api.bills.createBill(body));
}

/**
 * 請求情報を取得
 */
export async function getBillById(billId: string): Promise<Bill> {
	return handleApiCall(api.bills.getBill(billId));
}

export {
	type Project,
	type Transaction,
	type CreateTransactionRequest,
	type CreateBillRequest,
	type CreateBillResponse,
	type Bill,
};
