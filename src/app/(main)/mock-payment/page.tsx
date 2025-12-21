"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@heroui/button";
import { Card, CardBody, CardHeader, CardFooter } from "@heroui/card";
import { Divider } from "@heroui/divider";

export default function MockPaymentPage() {
	return (
		<Suspense fallback={<div>Loading...</div>}>
			<MockPaymentContent />
		</Suspense>
	);
}

function MockPaymentContent() {
	const searchParams = useSearchParams();
	const successUrl = searchParams.get("success_url");
	const cancelUrl = searchParams.get("cancel_url");
	const billId = searchParams.get("bill_id");

	if (!successUrl || !cancelUrl) {
		return (
			<div className="flex items-center justify-center min-h-screen bg-gray-100">
				<p className="text-danger">Invalid parameters: success_url or cancel_url missing</p>
			</div>
		);
	}

	// Pteronと同様に、リダイレクト時にbillIdとstatusをクエリパラメータとして追加
	const handlePay = () => {
		const url = new URL(successUrl, window.location.origin);
		if (billId) url.searchParams.set("billId", billId);
		url.searchParams.set("status", "success");
		window.location.href = url.toString();
	};

	const handleCancel = () => {
		const url = new URL(cancelUrl, window.location.origin);
		if (billId) url.searchParams.set("billId", billId);
		url.searchParams.set("status", "declined");
		window.location.href = url.toString();
	};

	return (
		<div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-indigo-500 to-purple-600 p-4">
			<Card className="w-full max-w-md shadow-2xl">
				<CardHeader className="flex flex-col gap-2 items-center text-center p-6 bg-content1/50 backdrop-blur">
					<div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center mb-2 shadow-lg">
						<span className="text-2xl text-white font-bold">P</span>
					</div>
					<h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary">
						Plutus Payment
					</h1>
					<p className="text-default-500">Secure Payment Gateway (Mock)</p>
				</CardHeader>
				<Divider />
				<CardBody className="py-8 px-6 gap-6">
					<div className="flex justify-between items-center text-lg">
						<span className="text-default-600">Merchant</span>
						<span className="font-semibold">Demo Project</span>
					</div>
					<div className="flex justify-between items-center text-lg">
						<span className="text-default-600">Amount</span>
						<span className="font-bold text-2xl">10.00 pt</span>
					</div>
					<div className="bg-default-100 p-4 rounded-lg text-sm text-default-500">
						This is a mock payment screen. No actual points will be deducted.
					</div>
				</CardBody>
				<Divider />
				<CardFooter className="p-6 flex flex-col gap-3">
					<Button
						color="primary"
						size="lg"
						className="w-full shadow-lg font-bold"
						onPress={handlePay}
					>
						Confirm Payment
					</Button>
					<Button
						color="danger"
						variant="light"
						size="lg"
						className="w-full"
						onPress={handleCancel}
					>
						Cancel
					</Button>
				</CardFooter>
			</Card>
			<div className="mt-8 text-white/60 text-sm">Powered by Pteron & Plutus</div>
		</div>
	);
}
