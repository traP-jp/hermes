import { fetchProjectInfo } from "@/actions/pteron";
import { SlotMachine } from "@/components/SlotMachine";
import { Card, CardBody } from "@heroui/card";

// このページはキャッシュせずに毎回新しいデータを取得
export const revalidate = 0;

export default async function Home() {
	const projectResult = await fetchProjectInfo();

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

	const balance = projectResult.data.balance;

	return (
		<div className="min-h-screen bg-linear-to-b from-slate-900 to-slate-800 py-8 px-4">
			<div className="flex flex-col items-center gap-8">
				{/* スロットマシン */}
				{balance !== null && <SlotMachine projectBalance={balance} />}
			</div>
		</div>
	);
}
