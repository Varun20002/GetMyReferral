import { getCompaniesByStage } from "@/app/actions/companies";
import { KanbanClient } from "./kanban-client";
import type { Company } from "@gmr/shared";

export async function KanbanBoard() {
  const companiesByStage = await getCompaniesByStage();
  return (
    <KanbanClient
      initialData={companiesByStage as Record<string, Company[]>}
    />
  );
}
