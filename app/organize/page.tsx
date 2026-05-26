import { redirect } from "next/navigation";
import { getNextInboxItem } from "@/lib/items";

export const dynamic = "force-dynamic";

export default async function OrganizePage() {
  const nextItem = await getNextInboxItem();

  if (nextItem) {
    redirect(`/organize/${nextItem.id}`);
  }

  redirect("/pool");
}
