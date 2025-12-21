/* eslint-disable */
/* tslint:disable */
// @ts-nocheck
/*
 * ---------------------------------------------------------------
 * ## THIS FILE WAS GENERATED VIA SWAGGER-TYPESCRIPT-API        ##
 * ##                                                           ##
 * ## AUTHOR: acacode                                           ##
 * ## SOURCE: https://github.com/acacode/swagger-typescript-api ##
 * ---------------------------------------------------------------
 */

export interface Bill {
  /** @format int64 */
  amount: number;
  /** @format date-time */
  createdAt: string;
  description?: string;
  /** @format uuid */
  id: string;
  /**
   * 請求のステータス
   * - PENDING: 未払い（ユーザーの承認待ち）
   * - COMPLETED: 支払い完了
   * - REJECTED: ユーザーが拒否
   * - FAILED: 支払い失敗（残高不足など）
   */
  status: "PENDING" | "COMPLETED" | "REJECTED" | "FAILED";
  /**
   * 請求対象のユーザーID (UUID)
   * @format uuid
   */
  userId: string;
  /** 請求対象のユーザー名 (traP ID) */
  userName?: string;
}

export interface CreateBillRequest {
  /**
   * @format int64
   * @min 1
   */
  amount: number;
  /**
   * 決済キャンセル/拒否時のリダイレクト先URL
   * @format uri
   */
  cancelUrl: string;
  description?: string;
  /**
   * 決済成功時のリダイレクト先URL
   * @format uri
   */
  successUrl: string;
  /** 請求先のユーザー名 (traP ID) */
  targetUser: string;
}

export interface CreateBillResponse {
  /** @format uuid */
  billId: string;
  /** @format date-time */
  expiresAt: string;
  /**
   * ユーザーをリダイレクトさせる決済確認ページのURL
   * @format uri
   */
  paymentUrl: string;
}

export interface CreateTransactionRequest {
  /**
   * @format int64
   * @min 1
   */
  amount: number;
  description?: string;
  /**
   * 冪等性キー (必須推奨)
   * @format uuid
   */
  requestId?: string;
  /** 送金先のユーザー名 (traP ID) */
  toUser: string;
}

export interface Error {
  message: string;
}

export interface Project {
  /** @format int64 */
  balance: number;
  /** @format uuid */
  id: string;
  name: string;
}

export interface Transaction {
  /** @format int64 */
  amount: number;
  /** @format date-time */
  createdAt: string;
  description?: string;
  /** @format uuid */
  id: string;
  /** @format uuid */
  projectId?: string;
  /**
   * 取引の種類
   * - TRANSFER: プロジェクトからユーザーへの送金 (Project -> User)
   * - BILL_PAYMENT: プロジェクトへの請求の支払い (User -> Project)
   * - SYSTEM: システムからプロジェクトorユーザーへの支払い
   */
  type: "TRANSFER" | "BILL_PAYMENT" | "SYSTEM";
  /**
   * 取引相手のユーザーID (UUID)
   * @format uuid
   */
  userId?: string;
  /** 取引相手のユーザー名 (traP ID) */
  userName?: string;
}

export namespace Me {
  /**
   * No description
   * @tags Me
   * @name GetMe
   * @summary 自プロジェクトの情報を取得
   * @request GET:/me
   * @secure
   */
  export namespace GetMe {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = Project;
  }

  /**
   * No description
   * @tags Me
   * @name GetMyBills
   * @summary 自プロジェクトが作成した請求一覧を取得
   * @request GET:/me/bills
   * @secure
   */
  export namespace GetMyBills {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * 続きを取得するためのカーソル
       * 前回のレスポンスの nextCursor に含まれる値を指定します。
       * 初回リクエスト時は未指定とします。
       */
      cursor?: string;
      /**
       * @max 100
       * @default 20
       */
      limit?: number;
      /** ステータスでフィルタリング */
      status?: "PENDING" | "COMPLETED" | "REJECTED" | "FAILED";
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      items: Bill[];
      /** 次のページを取得するためのカーソル (存在しない場合は未設定) */
      nextCursor?: string;
    };
  }

  /**
   * No description
   * @tags Me
   * @name GetMyTransactions
   * @summary 自プロジェクトの取引履歴を取得
   * @request GET:/me/transactions
   * @secure
   */
  export namespace GetMyTransactions {
    export type RequestParams = {};
    export type RequestQuery = {
      /**
       * 続きを取得するためのカーソル
       * 前回のレスポンスの nextCursor に含まれる値を指定します。
       * 初回リクエスト時は未指定とします。
       */
      cursor?: string;
      /**
       * @max 100
       * @default 20
       */
      limit?: number;
    };
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = {
      items: Transaction[];
      /** 次のページを取得するためのカーソル (存在しない場合は未設定) */
      nextCursor?: string;
    };
  }
}

export namespace Transactions {
  /**
   * No description
   * @tags Transactions
   * @name CreateTransaction
   * @summary ユーザーへ送金する (配布・賞与など)
   * @request POST:/transactions
   * @secure
   */
  export namespace CreateTransaction {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateTransactionRequest;
    export type RequestHeaders = {};
    export type ResponseBody = Transaction;
  }
}

export namespace Bills {
  /**
   * @description PENDING状態の請求のみキャンセル可能
   * @tags Bills
   * @name CancelBill
   * @summary 未処理の請求をキャンセルする
   * @request POST:/bills/{billId}/cancel
   * @secure
   */
  export namespace CancelBill {
    export type RequestParams = {
      /** @format uuid */
      billId: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = void;
  }

  /**
   * @description レスポンスに含まれる paymentUrl へユーザーを誘導してください
   * @tags Bills
   * @name CreateBill
   * @summary ユーザーへの請求を作成する
   * @request POST:/bills
   * @secure
   */
  export namespace CreateBill {
    export type RequestParams = {};
    export type RequestQuery = {};
    export type RequestBody = CreateBillRequest;
    export type RequestHeaders = {};
    export type ResponseBody = CreateBillResponse;
  }

  /**
   * No description
   * @tags Bills
   * @name GetBill
   * @summary 請求のステータスを確認する
   * @request GET:/bills/{billId}
   * @secure
   */
  export namespace GetBill {
    export type RequestParams = {
      /** @format uuid */
      billId: string;
    };
    export type RequestQuery = {};
    export type RequestBody = never;
    export type RequestHeaders = {};
    export type ResponseBody = Bill;
  }
}

import type {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  HeadersDefaults,
  ResponseType,
} from "axios";
import axios from "axios";

export type QueryParamsType = Record<string | number, any>;

export interface FullRequestParams
  extends Omit<AxiosRequestConfig, "data" | "params" | "url" | "responseType"> {
  /** set parameter to `true` for call `securityWorker` for this request */
  secure?: boolean;
  /** request path */
  path: string;
  /** content type of request body */
  type?: ContentType;
  /** query params */
  query?: QueryParamsType;
  /** format of response (i.e. response.json() -> format: "json") */
  format?: ResponseType;
  /** request body */
  body?: unknown;
}

export type RequestParams = Omit<
  FullRequestParams,
  "body" | "method" | "query" | "path"
>;

export interface ApiConfig<SecurityDataType = unknown>
  extends Omit<AxiosRequestConfig, "data" | "cancelToken"> {
  securityWorker?: (
    securityData: SecurityDataType | null,
  ) => Promise<AxiosRequestConfig | void> | AxiosRequestConfig | void;
  secure?: boolean;
  format?: ResponseType;
}

export enum ContentType {
  Json = "application/json",
  JsonApi = "application/vnd.api+json",
  FormData = "multipart/form-data",
  UrlEncoded = "application/x-www-form-urlencoded",
  Text = "text/plain",
}

export class HttpClient<SecurityDataType = unknown> {
  public instance: AxiosInstance;
  private securityData: SecurityDataType | null = null;
  private securityWorker?: ApiConfig<SecurityDataType>["securityWorker"];
  private secure?: boolean;
  private format?: ResponseType;

  constructor({
    securityWorker,
    secure,
    format,
    ...axiosConfig
  }: ApiConfig<SecurityDataType> = {}) {
    this.instance = axios.create({
      ...axiosConfig,
      baseURL: axiosConfig.baseURL || "/api/v1",
    });
    this.secure = secure;
    this.format = format;
    this.securityWorker = securityWorker;
  }

  public setSecurityData = (data: SecurityDataType | null) => {
    this.securityData = data;
  };

  protected mergeRequestParams(
    params1: AxiosRequestConfig,
    params2?: AxiosRequestConfig,
  ): AxiosRequestConfig {
    const method = params1.method || (params2 && params2.method);

    return {
      ...this.instance.defaults,
      ...params1,
      ...(params2 || {}),
      headers: {
        ...((method &&
          this.instance.defaults.headers[
            method.toLowerCase() as keyof HeadersDefaults
          ]) ||
          {}),
        ...(params1.headers || {}),
        ...((params2 && params2.headers) || {}),
      },
    };
  }

  protected stringifyFormItem(formItem: unknown) {
    if (typeof formItem === "object" && formItem !== null) {
      return JSON.stringify(formItem);
    } else {
      return `${formItem}`;
    }
  }

  protected createFormData(input: Record<string, unknown>): FormData {
    if (input instanceof FormData) {
      return input;
    }
    return Object.keys(input || {}).reduce((formData, key) => {
      const property = input[key];
      const propertyContent: any[] =
        property instanceof Array ? property : [property];

      for (const formItem of propertyContent) {
        const isFileType = formItem instanceof Blob || formItem instanceof File;
        formData.append(
          key,
          isFileType ? formItem : this.stringifyFormItem(formItem),
        );
      }

      return formData;
    }, new FormData());
  }

  public request = async <T = any, _E = any>({
    secure,
    path,
    type,
    query,
    format,
    body,
    ...params
  }: FullRequestParams): Promise<AxiosResponse<T>> => {
    const secureParams =
      ((typeof secure === "boolean" ? secure : this.secure) &&
        this.securityWorker &&
        (await this.securityWorker(this.securityData))) ||
      {};
    const requestParams = this.mergeRequestParams(params, secureParams);
    const responseFormat = format || this.format || undefined;

    if (
      type === ContentType.FormData &&
      body &&
      body !== null &&
      typeof body === "object"
    ) {
      body = this.createFormData(body as Record<string, unknown>);
    }

    if (
      type === ContentType.Text &&
      body &&
      body !== null &&
      typeof body !== "string"
    ) {
      body = JSON.stringify(body);
    }

    return this.instance.request({
      ...requestParams,
      headers: {
        ...(requestParams.headers || {}),
        ...(type ? { "Content-Type": type } : {}),
      },
      params: query,
      responseType: responseFormat,
      data: body,
      url: path,
    });
  };
}

/**
 * @title Pteron Public API
 * @version 1.0.0
 * @baseUrl /api/v1
 *
 * プロジェクト開発者向けの外部公開API。
 * アクセストークンによるBearer認証が必要。
 */
export class Api<
  SecurityDataType extends unknown,
> extends HttpClient<SecurityDataType> {
  me = {
    /**
     * No description
     *
     * @tags Me
     * @name GetMe
     * @summary 自プロジェクトの情報を取得
     * @request GET:/me
     * @secure
     */
    getMe: (params: RequestParams = {}) =>
      this.request<Project, Error>({
        path: `/me`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Me
     * @name GetMyBills
     * @summary 自プロジェクトが作成した請求一覧を取得
     * @request GET:/me/bills
     * @secure
     */
    getMyBills: (
      query?: {
        /**
         * 続きを取得するためのカーソル
         * 前回のレスポンスの nextCursor に含まれる値を指定します。
         * 初回リクエスト時は未指定とします。
         */
        cursor?: string;
        /**
         * @max 100
         * @default 20
         */
        limit?: number;
        /** ステータスでフィルタリング */
        status?: "PENDING" | "COMPLETED" | "REJECTED" | "FAILED";
      },
      params: RequestParams = {},
    ) =>
      this.request<
        {
          items: Bill[];
          /** 次のページを取得するためのカーソル (存在しない場合は未設定) */
          nextCursor?: string;
        },
        Error
      >({
        path: `/me/bills`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Me
     * @name GetMyTransactions
     * @summary 自プロジェクトの取引履歴を取得
     * @request GET:/me/transactions
     * @secure
     */
    getMyTransactions: (
      query?: {
        /**
         * 続きを取得するためのカーソル
         * 前回のレスポンスの nextCursor に含まれる値を指定します。
         * 初回リクエスト時は未指定とします。
         */
        cursor?: string;
        /**
         * @max 100
         * @default 20
         */
        limit?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<
        {
          items: Transaction[];
          /** 次のページを取得するためのカーソル (存在しない場合は未設定) */
          nextCursor?: string;
        },
        Error
      >({
        path: `/me/transactions`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),
  };
  transactions = {
    /**
     * No description
     *
     * @tags Transactions
     * @name CreateTransaction
     * @summary ユーザーへ送金する (配布・賞与など)
     * @request POST:/transactions
     * @secure
     */
    createTransaction: (
      data: CreateTransactionRequest,
      params: RequestParams = {},
    ) =>
      this.request<Transaction, Error>({
        path: `/transactions`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  bills = {
    /**
     * @description PENDING状態の請求のみキャンセル可能
     *
     * @tags Bills
     * @name CancelBill
     * @summary 未処理の請求をキャンセルする
     * @request POST:/bills/{billId}/cancel
     * @secure
     */
    cancelBill: (billId: string, params: RequestParams = {}) =>
      this.request<void, Error>({
        path: `/bills/${billId}/cancel`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * @description レスポンスに含まれる paymentUrl へユーザーを誘導してください
     *
     * @tags Bills
     * @name CreateBill
     * @summary ユーザーへの請求を作成する
     * @request POST:/bills
     * @secure
     */
    createBill: (data: CreateBillRequest, params: RequestParams = {}) =>
      this.request<CreateBillResponse, Error>({
        path: `/bills`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Bills
     * @name GetBill
     * @summary 請求のステータスを確認する
     * @request GET:/bills/{billId}
     * @secure
     */
    getBill: (billId: string, params: RequestParams = {}) =>
      this.request<Bill, Error>({
        path: `/bills/${billId}`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),
  };
}
