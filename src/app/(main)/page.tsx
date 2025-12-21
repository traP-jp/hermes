import { fetchProjectBalance, fetchUserBalance } from "@/actions/pteron";
import { SlotMachine } from "@/components/SlotMachine";
import { Card, CardBody } from "@heroui/card";

export default async function Home() {
	const [projectResult, userResult] = await Promise.all([
		fetchProjectBalance(),
		fetchUserBalance(),
	]);

	if (!projectResult.success || !projectResult.data) {
		return (
			<div className="flex flex-col items-center justify-center min-h-[60vh] gap-6">
				<Card className="max-w-md w-full">
					<CardBody className="text-center">
						<p className="text-danger">
							{projectResult.error || "プロジェクト情報の取得に失敗しました"}
						</p>
					</CardBody>
				</Card>
			</div>
		);
	}

	const userBalance = userResult.success && userResult.data ? userResult.data.balance : null;

	return (
		<div className="min-h-screen bg-linear-to-b from-slate-900 to-slate-800 py-8 px-4">
			<div className="flex flex-col items-center gap-8">
				{/* スロットマシン */}
				{userBalance !== null && <SlotMachine userBalance={userBalance} projectBalance={projectResult.data.balance} />}
			</div>
		</div>
	);
}
