import { http, HttpResponse } from "msw";

const PTERON_API_URL = process.env.PTERON_API_URL || "https://pteron.trap.show/api/v1";

// In-memory store for mocks
const mockUser = {
    id: "test-user-id",
    name: "test_user",
    balance: 1000,
};

const mockProject = {
    id: "mock-project-id",
    name: "mock-project",
    balance: 50000,
};

const mockTransactions = [
    {
        id: "tx-1",
        type: "TRANSFER",
        amount: 100,
        project_id: mockProject.id,
        user_id: mockUser.id,
        user_name: mockUser.name,
        description: "Login Bonus",
        created_at: new Date().toISOString(),
    },
    {
        id: "tx-2",
        type: "BILL_PAYMENT",
        amount: 500,
        project_id: mockProject.id,
        user_id: mockUser.id,
        user_name: mockUser.name,
        description: "Item Purchase",
        created_at: new Date().toISOString(),
    },
];

const mockBills = [
    {
        id: "bill-1",
        amount: 1000,
        user_id: mockUser.id,
        user_name: mockUser.name,
        description: "Premium Plan",
        status: "PENDING",
        created_at: new Date().toISOString(),
    },
    {
        id: "bill-2",
        amount: 300,
        user_id: mockUser.id,
        user_name: mockUser.name,
        description: "Potion",
        status: "COMPLETED",
        created_at: new Date().toISOString(),
    },
];

export const handlers = [
    // GET /me
    http.get(`${PTERON_API_URL}/me`, ({ request }) => {
        const forwardedUser = request.headers.get("X-Forwarded-User");
        if (forwardedUser) {
            return HttpResponse.json({
                id: mockUser.id,
                name: forwardedUser, // Reflect the header user
                balance: mockUser.balance,
            });
        }
        return HttpResponse.json(mockProject);
    }),

    // GET /me/transactions
    http.get(`${PTERON_API_URL}/me/transactions`, () => {
        return HttpResponse.json({
            items: mockTransactions,
            next_cursor: null,
        });
    }),

    // GET /me/bills
    http.get(`${PTERON_API_URL}/me/bills`, () => {
        return HttpResponse.json({
            items: mockBills,
            next_cursor: null,
        });
    }),

    // POST /transactions
    http.post(`${PTERON_API_URL}/transactions`, async ({ request }) => {
        const body = (await request.json()) as { amount: number; to_user: string; description: string };
        const newTx = {
            id: crypto.randomUUID(),
            type: "TRANSFER",
            amount: body.amount,
            project_id: mockProject.id,
            user_id: "target-user-id", // simplified
            user_name: body.to_user,
            description: body.description,
            created_at: new Date().toISOString(),
        };
        // In a real mock, we might append to mockTransactions, but for now just return success
        return HttpResponse.json(newTx);
    }),

    // POST /bills
    http.post(`${PTERON_API_URL}/bills`, async ({ request }) => {
        const body = (await request.json()) as { success_url: string; cancel_url: string };
        const params = new URLSearchParams({
            success_url: body.success_url,
            cancel_url: body.cancel_url,
        });
        return HttpResponse.json({
            bill_id: crypto.randomUUID(),
            payment_url: `/mock-payment?${params.toString()}`,
            expires_at: new Date(Date.now() + 3600 * 1000).toISOString(),
        });
    }),

    // GET /bills/:id
    http.get(`${PTERON_API_URL}/bills/:id`, ({ params }) => {
        const bill = mockBills.find((b) => b.id === params.id);
        if (bill) return HttpResponse.json(bill);
        return HttpResponse.json(
            {
                id: params.id,
                amount: 500,
                user_id: mockUser.id,
                user_name: mockUser.name,
                description: "Mock Bill",
                status: "COMPLETED",
                created_at: new Date().toISOString(),
            },
            { status: 200 }
        );
    }),
];
