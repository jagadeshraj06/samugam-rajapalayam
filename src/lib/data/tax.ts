import "server-only";

import { prisma } from "@/lib/prisma";

export async function getActiveTaxCampaign() {
  return prisma.taxCampaign.findFirst({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getTaxOverview() {
  const campaign = await getActiveTaxCampaign();
  if (!campaign) return null;

  const [payments, members, assessments] = await Promise.all([
    prisma.taxPayment.findMany({
      where: { campaignId: campaign.id },
      include: { member: true },
      orderBy: { paidOn: "desc" },
    }),
    prisma.member.findMany({
      where: { deletedAt: null, isNonMemberPayer: false, status: "ACTIVE" },
      orderBy: { memberNo: "asc" },
    }),
    prisma.taxAssessment.findMany({
      where: { campaignId: campaign.id },
    }),
  ]);

  const paidIds = new Set(
    payments.map((p) => p.memberId).filter((id): id is string => Boolean(id))
  );
  const assessmentByMember = new Map(
    assessments.map((a) => [a.memberId, Number(a.dueAmount)])
  );

  const collected = payments.reduce((s, p) => s + Number(p.amount), 0);
  const pendingMembers = members.filter((m) => !paidIds.has(m.id));
  const pendingAmount = pendingMembers.reduce(
    (s, m) => s + (assessmentByMember.get(m.id) ?? Number(campaign.standardAmount)),
    0
  );

  return {
    campaign,
    payments,
    members,
    pendingMembers,
    collected,
    pendingAmount,
    paidCount: paidIds.size,
    memberCount: members.length,
  };
}
