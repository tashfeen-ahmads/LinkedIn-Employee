import Link from "next/link";
import { Section } from "@/components/page";
import { loadCampaign } from "../../data";
import { sectionHref } from "../../sections";
import { importLeads } from "./actions";
import { LeadImport } from "./lead-import";

/** Somebody's own people, from a file or one at a time (rule 82). */
export default async function ImportPeoplePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { campaign } = await loadCampaign(id);
  return (
    <Section
      title="Add your own people"
      description="Upload a list, or add one person by their LinkedIn link. You see what happens to every row before anything is saved, and adding people never sends anything by itself."
      action={
        <Link className="btn ghost small" href={sectionHref(campaign.id, "people")}>
          Back to People
        </Link>
      }
    >
      <LeadImport campaignId={campaign.id} peopleHref={sectionHref(campaign.id, "people")} submit={importLeads} />
    </Section>
  );
}
