import { prisma } from '../lib/prisma';

/**
 * The MRC identifies the RRA/VSDC device (CIS spec Art. 3.2.1). This deployment uses one device
 * per organization — the main branch's — so there is exactly one MRC for the whole organization.
 *
 * Persist it on the organization and mirror it onto every branch so every read path, every branch
 * row and every report sees the same value. Change it only through the EBM configuration page.
 */
export async function saveOrganizationMrc(
  organizationId: number,
  mrcNo: string | null,
): Promise<void> {
  await prisma.$transaction([
    prisma.organization.update({
      where: { id: organizationId },
      data: { mrcNo },
    }),
    prisma.branch.updateMany({
      where: { organizationId },
      data: { mrcNo },
    }),
  ]);
}
