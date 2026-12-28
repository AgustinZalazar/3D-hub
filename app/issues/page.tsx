import { prisma } from "@/lib/db/client";
import { IssueList } from "@/components/issues/issue-list";
import { AddIssueForm } from "@/components/issues/add-issue-form";

export default async function IssuesPage() {
  const issues = await prisma.issue.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: {
      printJob: { select: { fileName: true } },
    },
  });

  const open = issues.filter((i) => i.status === "open").length;
  const tracking = issues.filter((i) => i.status === "tracking").length;
  const resolved = issues.filter((i) => i.status === "resolved").length;

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <h1
          className="font-semibold tracking-tight"
          style={{ fontSize: "24px", letterSpacing: "-0.02em", color: "var(--t1)" }}
        >
          Issues
        </h1>
        <div className="flex gap-4" style={{ fontSize: "12px", color: "var(--t3)", paddingTop: "5px" }}>
          <span><span style={{ color: "var(--danger)", fontWeight: 600 }}>{open}</span> abiertos</span>
          <span><span style={{ color: "var(--warning)", fontWeight: 600 }}>{tracking}</span> en seguimiento</span>
          <span><span style={{ color: "var(--t2)", fontWeight: 600 }}>{resolved}</span> resueltos</span>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <IssueList issues={issues} />
        </div>
        <div>
          <AddIssueForm />
        </div>
      </div>
    </div>
  );
}
